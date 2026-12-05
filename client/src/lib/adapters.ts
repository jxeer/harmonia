// Adapters between our API response shapes and the AI Studio UI types.
// Lets us drop the new components in without rewriting the UI's data expectations.

import type {
  Appointment as UiAppointment,
  BiometricReading as UiBiometricReading,
  Conversation as UiConversation,
  MedicalRecord as UiMedicalRecord,
  Provider as UiProvider,
} from "@/types/harmonia";

// Our provider profile shape comes back from /api/providers/search joined with user
interface OurProviderWithUser {
  id: string;
  userId: string;
  specialty: string;
  culturalBackgrounds: string[] | null;
  languagesSpoken: string[] | null;
  bio: string | null;
  culturalCompetencyStatement: string | null;
  telehealth: boolean | null;
  inPerson: boolean | null;
  location: string | null;
  rating: string | null;
  reviewCount: number | null;
  user: {
    firstName: string | null;
    lastName: string | null;
    profileImageUrl: string | null;
  };
}

export function adaptProvider(
  p: OurProviderWithUser,
  connected: boolean = false
): UiProvider {
  const first = p.user?.firstName ?? "";
  const last = p.user?.lastName ?? "";
  const visitFormats: ("Telehealth" | "In-Person")[] = [];
  if (p.telehealth) visitFormats.push("Telehealth");
  if (p.inPerson) visitFormats.push("In-Person");

  return {
    id: p.id,
    name: `${first} ${last}`.trim() || "Provider",
    credentials: "MD",
    specialty: p.specialty,
    location: p.location ?? "",
    avatarUrl: p.user?.profileImageUrl || fallbackAvatarFor(first, last),
    rating: parseFloat(p.rating ?? "0"),
    reviewCount: p.reviewCount ?? 0,
    culturalBackgrounds: p.culturalBackgrounds ?? [],
    languages: p.languagesSpoken ?? [],
    visitFormats,
    bio: p.bio ?? "",
    culturalApproach: p.culturalCompetencyStatement ?? "",
    education: "",
    nextAvailable: "This week",
    acceptsInsurance: [],
    connected,
  };
}

// Pick a stock provider photo from the AI Studio assets as a fallback.
// Real photos will come from profileImageUrl once providers upload them.
function fallbackAvatarFor(first: string, last: string): string {
  const name = `${first} ${last}`.toLowerCase();
  if (name.includes("priya")) return "/src/assets/images/provider_priya_sharma_1796451618021.jpg";
  if (name.includes("marcus")) return "/src/assets/images/provider_marcus_johnson_1796451618580.jpg";
  if (name.includes("carlos")) return "/src/assets/images/provider_carlos_mendoza_1796451618555.jpg";
  if (name.includes("meiling")) return "/src/assets/images/provider_meiling_chen_1796451618218.jpg";
  if (name.includes("amara") || name.includes("amelia"))
    return "/src/assets/images/provider_amara_okafor_1796451617888.jpg";
  // Stable default per name hash so the same provider always gets the same fallback
  const pool = [
    "/src/assets/images/provider_amara_okafor_1796451617888.jpg",
    "/src/assets/images/provider_priya_sharma_1796451618021.jpg",
    "/src/assets/images/provider_meiling_chen_1796451618218.jpg",
    "/src/assets/images/provider_carlos_mendoza_1796451618555.jpg",
    "/src/assets/images/provider_marcus_johnson_1796451618580.jpg",
  ];
  const idx = simpleHash(name) % pool.length;
  return pool[idx];
}

function simpleHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// Map our care_relationships row → "is this provider connected?"
export function isConnectedTo(
  providerId: string,
  connections: Array<{ providerId: string; status: string }>
): boolean {
  return connections.some(
    (c) => c.providerId === providerId && c.status === "active"
  );
}

// Our health journal entries use multiple separate columns
interface OurHealthEntry {
  id: string;
  entryDate: string;
  bloodPressureSystolic?: number | null;
  bloodPressureDiastolic?: number | null;
  bloodGlucose?: number | null;
  weight?: string | null;
  weightUnit?: string | null;
  mood?: string | null;
  sleepHours?: string | null;
  notes?: string | null;
}

export function adaptHealthEntry(e: OurHealthEntry): UiBiometricReading | null {
  // The UI expects one category per reading. Our entries may have multiple.
  // For MVP we surface whichever value is present and pick the primary.
  if (e.bloodPressureSystolic != null && e.bloodPressureDiastolic != null) {
    return {
      id: `${e.id}-bp`,
      category: "blood_pressure",
      timestamp: e.entryDate,
      dateLabel: new Date(e.entryDate).toLocaleDateString(),
      timeLabel: new Date(e.entryDate).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      systolic: e.bloodPressureSystolic,
      diastolic: e.bloodPressureDiastolic,
      note: e.notes ?? "",
      source: "Manual Entry",
      sharedWithTeam: true,
      status: bpStatus(e.bloodPressureSystolic, e.bloodPressureDiastolic),
    };
  }
  if (e.bloodGlucose != null) {
    return {
      id: `${e.id}-glu`,
      category: "glucose",
      timestamp: e.entryDate,
      dateLabel: new Date(e.entryDate).toLocaleDateString(),
      timeLabel: new Date(e.entryDate).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      glucoseMgDl: e.bloodGlucose,
      glucoseTiming: "Fasting",
      note: e.notes ?? "",
      source: "Manual Entry",
      sharedWithTeam: true,
      status: glucoseStatus(e.bloodGlucose),
    };
  }
  if (e.weight != null) {
    return {
      id: `${e.id}-wt`,
      category: "weight",
      timestamp: e.entryDate,
      dateLabel: new Date(e.entryDate).toLocaleDateString(),
      timeLabel: new Date(e.entryDate).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      weightLbs: parseFloat(e.weight),
      note: e.notes ?? "",
      source: "Manual Entry",
      sharedWithTeam: true,
      status: "In Target",
    };
  }
  return null;
}

function bpStatus(s: number, d: number): "In Target" | "Monitor" | "Elevated" {
  if (s >= 140 || d >= 90) return "Elevated";
  if (s >= 130 || d >= 80) return "Monitor";
  return "In Target";
}

function glucoseStatus(g: number): "In Target" | "Monitor" | "Elevated" {
  if (g >= 180) return "Elevated";
  if (g >= 140) return "Monitor";
  return "In Target";
}

// Our appointment shape comes back from /api/appointments with patient & provider nested
interface OurAppointment {
  id: string;
  appointmentDate: string;
  duration: number;
  type: string;
  status: string;
  isVirtual: boolean;
  notes?: string | null;
  patient?: {
    user: { firstName: string | null; lastName: string | null; profileImageUrl?: string | null };
  };
  provider?: {
    user: { firstName: string | null; lastName: string | null; profileImageUrl?: string | null };
    specialty: string;
    location?: string | null;
  };
}

export function adaptAppointment(a: OurAppointment): UiAppointment {
  const date = new Date(a.appointmentDate);
  return {
    id: a.id,
    providerId: a.provider?.user ? "" : "",
    providerName: a.provider?.user
      ? `${a.provider.user.firstName ?? ""} ${a.provider.user.lastName ?? ""}`.trim()
      : "Provider",
    providerSpecialty: a.provider?.specialty ?? "",
    providerAvatar: a.provider?.user?.profileImageUrl ?? "",
    date: date.toISOString().slice(0, 10),
    time: date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    format: a.isVirtual ? "Telehealth" : "In-Person",
    status: apptStatus(a.status, date),
    reason: a.type,
    languagePreference: "English",
    notes: a.notes ?? undefined,
  };
}

function apptStatus(s: string, when: Date): UiAppointment["status"] {
  if (s === "cancelled") return "Cancelled";
  if (s === "completed") return "Completed";
  const now = new Date();
  if (when.toDateString() === now.toDateString()) return "Today";
  return "Upcoming";
}

// Our medical record shape from /api/medical-records
interface OurMedicalRecord {
  id: string;
  title: string;
  description?: string | null;
  recordType: string;
  fileName?: string | null;
  fileSize?: number | null;
  recordDate: string;
  createdAt: string;
  provider?: {
    user: { firstName: string | null; lastName: string | null };
    specialty: string;
  };
}

const recordCategoryMap: Record<string, UiMedicalRecord["category"]> = {
  lab_result: "Lab Result",
  prescription: "Prescription",
  imaging: "Lab Result",
  consultation_note: "Visit Summary",
  other: "Care Plan",
};

export function adaptMedicalRecord(r: OurMedicalRecord): UiMedicalRecord {
  return {
    id: r.id,
    title: r.title,
    category: recordCategoryMap[r.recordType] ?? "Care Plan",
    date: new Date(r.recordDate).toLocaleDateString(),
    providerName: r.provider?.user
      ? `${r.provider.user.firstName ?? ""} ${r.provider.user.lastName ?? ""}`.trim()
      : "Provider",
    facility: r.provider?.specialty ?? "",
    summary: r.description ?? "",
    fileName: r.fileName ?? "",
    fileSize: r.fileSize
      ? r.fileSize < 1024 * 1024
        ? `${Math.round(r.fileSize / 1024)}KB`
        : `${(r.fileSize / (1024 * 1024)).toFixed(1)}MB`
      : "",
  };
}

// Conversations are built locally from our messages + the other party
// The UI's Conversation bundles messages + the other party + unread count.
export function buildConversation(
  otherParty: {
    user: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      profileImageUrl?: string | null;
    };
    specialty?: string;
    languagesSpoken?: string[] | null;
  },
  messages: Array<{
    id: string;
    senderId: string;
    content: string;
    createdAt: string;
  }>,
  currentUserId: string
): UiConversation {
  const first = otherParty.user.firstName ?? "";
  const last = otherParty.user.lastName ?? "";
  const fullName = `${first} ${last}`.trim();
  return {
    id: `conv-${otherParty.user.id}`,
    providerId: otherParty.user.id,
    providerName: fullName,
    providerSpecialty: otherParty.specialty ?? "",
    providerAvatar:
      otherParty.user.profileImageUrl || fallbackAvatarFor(first, last),
    languages: otherParty.languagesSpoken ?? [],
    unreadCount: 0,
    lastUpdated: messages.length
      ? new Date(messages[messages.length - 1].createdAt).toLocaleTimeString(
          [],
          { hour: "2-digit", minute: "2-digit" }
        )
      : "",
    messages: messages.map((m) => ({
      id: m.id,
      sender: m.senderId === currentUserId ? "patient" : "provider",
      senderName:
        m.senderId === currentUserId
          ? "You"
          : fullName,
      timestamp: new Date(m.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      text: m.content,
    })),
  };
}
