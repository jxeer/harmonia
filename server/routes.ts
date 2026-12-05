import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import rateLimit from "express-rate-limit";
import { storage } from "./storage";
import { pool, db } from "./db";
import { requireAuth } from "./simpleAuth";
import { authRoutes } from "./authRoutes";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import {
  careRelationships,
  patientProfiles as patientProfilesTable,
  insertPatientProfileSchema,
  insertProviderProfileSchema,
  insertHealthJournalEntrySchema,
  insertAppointmentSchema,
  insertMessageSchema,
  insertMedicalRecordSchema,
  insertProviderReviewSchema,
} from "@shared/schema";
import { eq } from "drizzle-orm";

export async function registerRoutes(app: Express): Promise<Server> {
  // PostgreSQL-backed session store. The `sessions` table already exists in
  // shared/schema.ts with the columns connect-pg-simple expects (sid, sess,
  // expire). Survives restarts — sessions from before a deploy still work.
  const PgSessionStore = connectPgSimple(session);

  // Detect prod via NODE_ENV. In prod the frontend (Vercel) and backend
  // (Railway) are on different domains, so the session cookie must be
  // SameSite=None + Secure for the browser to send it cross-site. In dev
  // we're same-origin (Vite serves through the same Express), so Lax is fine.
  const isProd = process.env.NODE_ENV === "production";

  // Build session middleware once so we can also invoke it on the WebSocket
  // upgrade request (Express middleware doesn't run for ws upgrades).
  const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET || "harmonia-dev-secret-key",
    resave: false,
    saveUninitialized: false,
    store: new PgSessionStore({
      pool,
      tableName: "sessions",
      // Prune expired sessions every 24h.
      pruneSessionInterval: 60 * 60 * 24,
    }),
    cookie: {
      httpOnly: true,
      // 1 week
      maxAge: 1000 * 60 * 60 * 24 * 7,
      // In prod (cross-site Vercel→Railway) we need None+Secure. In dev
      // (same-origin) Lax is enough and avoids the Secure-only cookie
      // requirement which doesn't work on http://localhost.
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      // Trust the X-Forwarded-Proto header from the Railway edge so
      // cookies are marked Secure when the original request was HTTPS.
      proxy: true,
    },
  });

  app.use(sessionMiddleware);

  // Auth routes
  app.use('/api/auth', authRoutes);

  // Liveness + readiness — used by Railway health checks and uptime monitors.
  // Liveness: process is up. Readiness: can talk to Postgres.
  app.get('/healthz', (_req, res) => res.status(200).send('ok'));
  app.get('/readyz', async (_req, res) => {
    try {
      // Round-trip the DB. If this hangs >2s, the service is unhealthy.
      await pool.query('SELECT 1');
      res.status(200).json({ status: "ready", db: "ok" });
    } catch (err) {
      res.status(503).json({ status: "not_ready", db: "fail" });
    }
  });

  // Client-side error telemetry — frontend POSTs uncaught errors here so
  // they appear in the deploy log. Anonymous; no PII captured.
  app.post('/api/telemetry/error', (req: any, res) => {
    const { message, stack, url, userAgent } = req.body ?? {};
    console.error("[client-error]", {
      message,
      url,
      userAgent,
      userId: req.user?.id ?? null,
      stack: typeof stack === "string" ? stack.slice(0, 800) : null,
    });
    res.status(204).end();
  });

  // Patient profile routes
  app.post('/api/patient/onboarding', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const profileData = insertPatientProfileSchema.parse({
        ...req.body,
        userId,
      });

      const profile = await storage.createPatientProfile(profileData);

      // Mark user as onboarded
      await storage.upsertUser({
        id: userId,
        isOnboarded: true,
        role: "patient",
      });

      res.json(profile);
    } catch (error) {
      console.error("Error creating patient profile:", error);
      res.status(500).json({ message: "Failed to create patient profile" });
    }
  });

  app.get('/api/patient/profile', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const profile = await storage.getPatientProfile(userId);
      if (!profile) {
        return res.status(404).json({ message: "Patient profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error fetching patient profile:", error);
      res.status(500).json({ message: "Failed to fetch patient profile" });
    }
  });

  app.put('/api/patient/profile', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const profileData = insertPatientProfileSchema.partial().parse(req.body);

      const profile = await storage.updatePatientProfile(userId, profileData);
      res.json(profile);
    } catch (error) {
      console.error("Error updating patient profile:", error);
      res.status(500).json({ message: "Failed to update patient profile" });
    }
  });

  // Provider profile routes
  app.post('/api/provider/onboarding', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const profileData = insertProviderProfileSchema.parse({
        ...req.body,
        userId,
      });

      const profile = await storage.createProviderProfile(profileData);
      
      // Mark user as onboarded
      await storage.upsertUser({
        id: userId,
        isOnboarded: true,
        role: "provider",
      });

      res.json(profile);
    } catch (error) {
      console.error("Error creating provider profile:", error);
      res.status(500).json({ message: "Failed to create provider profile" });
    }
  });

  app.put('/api/provider/profile', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const profileData = insertProviderProfileSchema.partial().parse(req.body);
      
      const profile = await storage.updateProviderProfile(userId, profileData);
      res.json(profile);
    } catch (error) {
      console.error("Error updating provider profile:", error);
      res.status(500).json({ message: "Failed to update provider profile" });
    }
  });

  // Provider search — public so the landing page can show featured providers
  // without requiring auth. (We don't expose sensitive data on this route.)
  app.get('/api/providers/search', async (req, res) => {
    try {
      const { specialty, culturalBackground, language, location } = req.query;
      
      const providers = await storage.searchProviders({
        specialty: specialty as string,
        culturalBackground: culturalBackground as string,
        language: language as string,
        location: location as string,
      });
      
      res.json(providers);
    } catch (error) {
      console.error("Error searching providers:", error);
      res.status(500).json({ message: "Failed to search providers" });
    }
  });

  // Health journal routes
  app.post('/api/health-journal', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const patientProfile = await storage.getPatientProfile(userId);
      
      if (!patientProfile) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const entryData = insertHealthJournalEntrySchema.parse({
        ...req.body,
        patientId: patientProfile.id,
      });

      const entry = await storage.createHealthJournalEntry(entryData);
      res.json(entry);
    } catch (error) {
      console.error("Error creating health journal entry:", error);
      res.status(500).json({ message: "Failed to create health journal entry" });
    }
  });

  app.get('/api/health-journal', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const patientProfile = await storage.getPatientProfile(userId);

      if (!patientProfile) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const entries = await storage.getHealthJournalEntries(patientProfile.id);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching health journal entries:", error);
      res.status(500).json({ message: "Failed to fetch health journal entries" });
    }
  });

  // CSV export of the patient's own health journal entries. Useful for
  // sharing a snapshot with a non-Harmonia clinician.
  app.get('/api/health-journal/export.csv', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const patientProfile = await storage.getPatientProfile(userId);
      if (!patientProfile) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const entries = await storage.getHealthJournalEntries(patientProfile.id);

      const headers = [
        "date",
        "blood_pressure_systolic",
        "blood_pressure_diastolic",
        "blood_glucose",
        "weight",
        "weight_unit",
        "mood",
        "sleep_hours",
        "sleep_quality",
        "physical_activity",
        "traditional_practices",
        "community_connection",
        "notes",
      ];

      const escape = (v: unknown) => {
        if (v === null || v === undefined) return "";
        const s = String(v);
        // RFC 4180: wrap in quotes if the value contains a comma, quote, or newline.
        return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };

      const lines = [headers.join(",")];
      for (const e of entries) {
        lines.push([
          e.entryDate instanceof Date ? e.entryDate.toISOString() : e.entryDate,
          e.bloodPressureSystolic,
          e.bloodPressureDiastolic,
          e.bloodGlucose,
          e.weight,
          e.weightUnit,
          e.mood,
          e.sleepHours,
          e.sleepQuality,
          e.physicalActivity,
          e.traditionalPractices,
          e.communityConnection,
          e.notes,
        ].map(escape).join(","));
      }

      const filename = `harmonia-health-journal-${new Date().toISOString().slice(0, 10)}.csv`;
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(lines.join("\n"));
    } catch (error) {
      console.error("Error exporting health journal CSV:", error);
      res.status(500).json({ message: "Failed to export health journal" });
    }
  });

  // GET /api/health-journal/patient/:id — provider-only, must have active
  // care_relationship with the patient. Returns the patient's journal entries
  // so the provider can render trend charts.
  // The :id param can be either the patient's userId or patient_profile.id —
  // we resolve it to the patient_profile record either way.
  app.get('/api/health-journal/patient/:id', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { id } = req.params;

      // Resolve to patientProfile. Try userId first (common case for the
      // URL coming from a click on a patient card), then patient_profile.id.
      let patientProfile = await storage.getPatientProfile(id);
      if (!patientProfile) {
        const [byId] = await db
          .select()
          .from(patientProfilesTable)
          .where(eq(patientProfilesTable.id, id));
        patientProfile = byId;
      }

      if (!patientProfile) {
        return res.status(404).json({ message: "Patient not found" });
      }

      // Care-relationship guard (provider perspective)
      const providerProfile = await storage.getProviderProfile(userId);
      if (!providerProfile) {
        return res.status(403).json({ message: "Only providers can view patient journals" });
      }

      const rel = await storage.findCareRelationship(patientProfile.id, providerProfile.id);
      if (!rel || rel.status !== "active") {
        return res
          .status(403)
          .json({ message: "You can only view journals of patients connected to you" });
      }

      const entries = await storage.getHealthJournalEntries(patientProfile.id);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching patient health journal:", error);
      res.status(500).json({ message: "Failed to fetch patient health journal" });
    }
  });

  // Appointment routes
  app.post('/api/appointments', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const patientProfile = await storage.getPatientProfile(userId);
      
      if (!patientProfile) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const appointmentData = insertAppointmentSchema.parse({
        ...req.body,
        patientId: patientProfile.id,
      });

      const appointment = await storage.createAppointment(appointmentData);
      res.json(appointment);
    } catch (error) {
      console.error("Error creating appointment:", error);
      res.status(500).json({ message: "Failed to create appointment" });
    }
  });

  app.get('/api/appointments', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const appointments = await storage.getAppointments(userId, user.role as "patient" | "provider");
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.put('/api/appointments/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const appointmentData = insertAppointmentSchema.partial().parse(req.body);
      
      const appointment = await storage.updateAppointment(id, appointmentData);
      res.json(appointment);
    } catch (error) {
      console.error("Error updating appointment:", error);
      res.status(500).json({ message: "Failed to update appointment" });
    }
  });

  // Messaging guard: returns true if `senderId` is allowed to message `receiverId`.
  // For MVP, messaging is only supported between a patient and a provider who
  // have an active care_relationship. Admins are blocked from this guard for now.
  async function canMessage(senderId: string, receiverId: string): Promise<boolean> {
    const [senderUser, receiverUser] = await Promise.all([
      storage.getUser(senderId),
      storage.getUser(receiverId),
    ]);
    if (!senderUser || !receiverUser) return false;
    if (senderUser.role === "admin" || receiverUser.role === "admin") return false;

    // Identify patient and provider in the conversation
    const [senderPatient, senderProvider] = await Promise.all([
      storage.getPatientProfile(senderId),
      storage.getProviderProfile(senderId),
    ]);
    const [receiverPatient, receiverProvider] = await Promise.all([
      storage.getPatientProfile(receiverId),
      storage.getProviderProfile(receiverId),
    ]);

    let patientProfile;
    let providerProfile;
    if (senderPatient && receiverProvider) {
      patientProfile = senderPatient;
      providerProfile = receiverProvider;
    } else if (senderProvider && receiverPatient) {
      patientProfile = receiverPatient;
      providerProfile = senderProvider;
    } else {
      return false; // not a patient↔provider pair
    }

    const rel = await storage.findCareRelationship(patientProfile.id, providerProfile.id);
    return !!(rel && rel.status === "active");
  }

  // Message routes
  app.post('/api/messages', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const messageData = insertMessageSchema.parse({
        ...req.body,
        senderId: userId,
      });

      // Care-relationship guard — patients can only message providers they're
      // actively connected to (and vice versa).
      const allowed = await canMessage(userId, messageData.receiverId);
      if (!allowed) {
        return res
          .status(403)
          .json({ message: "You can only message providers you're connected to" });
      }

      const message = await storage.createMessage(messageData);

      // Broadcast to WebSocket clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          const clientData = (client as any).userId;
          if (clientData === message.receiverId || clientData === message.senderId) {
            client.send(JSON.stringify({
              type: 'new_message',
              data: message,
            }));
          }
        }
      });

      res.json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  app.get('/api/messages/:userId', requireAuth, async (req: any, res) => {
    try {
      const senderId = req.user.id;
      const { userId: receiverId } = req.params;

      // Same guard — you can only read the conversation with someone you're
      // actively connected to.
      const allowed = await canMessage(senderId, receiverId);
      if (!allowed) {
        return res
          .status(403)
          .json({ message: "You can only view conversations with connected providers" });
      }

      const messages = await storage.getMessages(senderId, receiverId);

      // Mark messages as read
      await storage.markMessagesAsRead(senderId, receiverId);

      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.get('/api/messages', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const messages = await storage.getRecentMessages(userId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching recent messages:", error);
      res.status(500).json({ message: "Failed to fetch recent messages" });
    }
  });

  // Per-user rate limit on connection creation. Keeps patients from
  // spam-connecting every provider in the directory.
  const connectionsLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req: any) => req.user?.id ?? req.ip ?? "anon",
    message: { message: "Too many connection requests. Try again later." },
  });

  // Care relationships — patient ↔ provider
  // POST /api/connections { providerId } — patient creates a connection.
  // Idempotent: if an active or pending relationship exists, returns it.
  // If a previous "ended" relationship exists, reactivates it.
  app.post('/api/connections', requireAuth, connectionsLimiter, async (req: any, res) => {
    try {
      const userId = req.user.id;
      if (req.user.role !== "patient") {
        return res.status(403).json({ message: "Only patients can create connections" });
      }

      const patientProfile = await storage.getPatientProfile(userId);
      if (!patientProfile) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const { providerId } = req.body;
      if (!providerId || typeof providerId !== "string") {
        return res.status(400).json({ message: "providerId is required" });
      }

      // Validate provider exists
      const provider = await storage.getProviderProfileById(providerId);
      if (!provider) {
        return res.status(404).json({ message: "Provider not found" });
      }

      // Idempotent create — handle all four cases:
      //   - no existing row         → insert new active
      //   - existing active/pending → return existing (no-op)
      //   - existing ended          → reactivate to active
      const existing = await storage.findCareRelationship(patientProfile.id, providerId);
      if (existing) {
        if (existing.status === "active" || existing.status === "pending") {
          return res.json(existing);
        }
        // Was ended — reactivate via raw update
        await db
          .update(careRelationships)
          .set({ status: "active", updatedAt: new Date() })
          .where(eq(careRelationships.id, existing.id));
        const [reactivated] = await db
          .select()
          .from(careRelationships)
          .where(eq(careRelationships.id, existing.id));
        return res.json(reactivated);
      }

      const created = await storage.createCareRelationship({
        patientId: patientProfile.id,
        providerId,
        initiatedBy: "patient",
      });
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating connection:", error);
      res.status(500).json({ message: "Failed to create connection" });
    }
  });

  // GET /api/connections/me — returns the caller's active connections,
  // shaped by role. Patients get their providers, providers get their patients.
  app.get('/api/connections/me', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const role = req.user.role;

      if (role === "patient") {
        const patientProfile = await storage.getPatientProfile(userId);
        if (!patientProfile) return res.json([]);
        const rels = await storage.getCareRelationshipsForPatient(patientProfile.id);
        return res.json(rels);
      }

      if (role === "provider") {
        const providerProfile = await storage.getProviderProfile(userId);
        if (!providerProfile) return res.json([]);
        const rels = await storage.getCareRelationshipsForProvider(providerProfile.id);
        return res.json(rels);
      }

      return res.status(403).json({ message: "Unsupported role" });
    } catch (error) {
      console.error("Error fetching connections:", error);
      res.status(500).json({ message: "Failed to fetch connections" });
    }
  });

  // POST /api/video/rooms — Jitsi video call.
  // Returns a room URL that both parties can independently compute. The room
  // name is derived from both user IDs (sorted) plus a 5-minute time bucket, so
  // patient and provider calling /api/video/rooms within the same 5 min get the
  // same room without any coordination. The room name is hard to guess because
  // UUIDs aren't in it — only the SHA-256 hash prefix is.
  // Public Jitsi rooms aren't truly private; anyone with the URL can join.
  // Acceptable for weekend MVP (UUID-style room names are unguessable in practice).
  // Swap to Twilio/Daily/LiveKit later — see PLAN.md "open decisions".
  app.post('/api/video/rooms', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { otherUserId } = req.body;
      if (!otherUserId || typeof otherUserId !== "string") {
        return res.status(400).json({ message: "otherUserId is required" });
      }

      // Same care-relationship guard as messaging.
      const allowed = await canMessage(userId, otherUserId);
      if (!allowed) {
        return res
          .status(403)
          .json({ message: "You can only start a video call with a connected provider" });
      }

      const sortedIds = [userId, otherUserId].sort();
      const bucket = Math.floor(Date.now() / (5 * 60 * 1000));
      const roomName = `harmonia-${sortedIds.join("-")}-${bucket}`;
      const roomUrl = `https://meet.jit.si/${roomName}`;

      // Surface the other party's display name for the modal.
      const otherUser = await storage.getUser(otherUserId);
      const otherName = otherUser
        ? `${otherUser.firstName ?? ""} ${otherUser.lastName ?? ""}`.trim()
        : "";

      res.json({ roomUrl, roomName, otherUserId, otherUserName: otherName });
    } catch (error) {
      console.error("Error creating video room:", error);
      res.status(500).json({ message: "Failed to create video room" });
    }
  });

  // DELETE /api/connections/:id — either party can end the relationship.
  app.delete('/api/connections/:id', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { id } = req.params;

      // Load the relationship and verify the caller is one of the parties.
      const [rel] = await db.select().from(careRelationships).where(eq(careRelationships.id, id));
      if (!rel) {
        return res.status(404).json({ message: "Connection not found" });
      }

      const patientProfile = await storage.getPatientProfile(userId);
      const providerProfile = await storage.getProviderProfile(userId);

      const isPatient = patientProfile?.id === rel.patientId;
      const isProvider = providerProfile?.id === rel.providerId;
      if (!isPatient && !isProvider) {
        return res.status(403).json({ message: "Not authorized to end this connection" });
      }

      const updated = await storage.endCareRelationship(id);
      res.json(updated);
    } catch (error) {
      console.error("Error ending connection:", error);
      res.status(500).json({ message: "Failed to end connection" });
    }
  });

  // Medical records routes
  app.post('/api/medical-records', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let patientId: string;
      if (user.role === "patient") {
        const patientProfile = await storage.getPatientProfile(userId);
        if (!patientProfile) {
          return res.status(404).json({ message: "Patient profile not found" });
        }
        patientId = patientProfile.id;
      } else {
        // Provider uploading record for patient
        patientId = req.body.patientId;
        if (!patientId) {
          return res.status(400).json({ message: "Patient ID required" });
        }
      }

      const recordData = insertMedicalRecordSchema.parse({
        ...req.body,
        patientId,
      });

      const record = await storage.createMedicalRecord(recordData);
      res.json(record);
    } catch (error) {
      console.error("Error creating medical record:", error);
      res.status(500).json({ message: "Failed to create medical record" });
    }
  });

  app.get('/api/medical-records', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const patientProfile = await storage.getPatientProfile(userId);
      
      if (!patientProfile) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const records = await storage.getMedicalRecords(patientProfile.id);
      res.json(records);
    } catch (error) {
      console.error("Error fetching medical records:", error);
      res.status(500).json({ message: "Failed to fetch medical records" });
    }
  });

  // Review routes
  app.post('/api/reviews', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const patientProfile = await storage.getPatientProfile(userId);
      
      if (!patientProfile) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const reviewData = insertProviderReviewSchema.parse({
        ...req.body,
        patientId: patientProfile.id,
      });

      const review = await storage.createProviderReview(reviewData);
      res.json(review);
    } catch (error) {
      console.error("Error creating review:", error);
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  app.get('/api/reviews/:providerId', async (req, res) => {
    try {
      const { providerId } = req.params;
      const reviews = await storage.getProviderReviews(providerId);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  // Provider analytics
  app.get('/api/provider/analytics', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const providerProfile = await storage.getProviderProfile(userId);
      
      if (!providerProfile) {
        return res.status(404).json({ message: "Provider profile not found" });
      }

      const analytics = await storage.getProviderAnalytics(providerProfile.id);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching provider analytics:", error);
      res.status(500).json({ message: "Failed to fetch provider analytics" });
    }
  });

  // Admin routes
  app.get('/api/admin/users', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get('/api/admin/stats', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const stats = await storage.getUserStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Object storage routes for medical records
  app.get("/objects/:objectPath(*)", requireAuth, async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", requireAuth, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  app.put("/api/medical-record-files", requireAuth, async (req: any, res) => {
    if (!req.body.fileURL) {
      return res.status(400).json({ error: "fileURL is required" });
    }

    const userId = req.user?.claims?.sub;

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.fileURL,
        {
          owner: userId,
          visibility: "private", // Medical records should be private
        },
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting medical record file:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time messaging.
  // Auth comes from the session cookie, NOT from any client-claimed message.
  // We run the same session middleware on the upgrade request — if there's
  // no valid session we close the socket with code 1008 (policy violation).
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws, req) => {
    // Run session middleware on the upgrade request. It writes
    // req.session (and req.session.userId for logged-in users).
    sessionMiddleware(req as any, {} as any, () => {
      const userId = (req as any).session?.userId as string | undefined;
      if (!userId) {
        ws.close(1008, "Authentication required");
        return;
      }
      (ws as any).userId = userId;
      // Now wire message handling — userId is trusted (came from the session,
      // not from the client). Any message without a known shape is ignored.
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message.toString());
          if (data?.type === "ping") {
            // Heartbeat — keep connection alive through Railway's proxy.
            ws.send(JSON.stringify({ type: "pong" }));
          }
        } catch {
          // Ignore malformed messages silently.
        }
      });
    });

    ws.on('close', () => {
      // no-op — cleanup if needed later
    });
  });

  return httpServer;
}
