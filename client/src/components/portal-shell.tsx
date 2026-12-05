import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { PortalLayout } from "@/components/PortalLayout";
import { DashboardView } from "@/components/DashboardView";
import { BiometricsView } from "@/components/BiometricsView";
import { ProvidersView } from "@/components/ProvidersView";
import { AppointmentsView } from "@/components/AppointmentsView";
import { MessagesView } from "@/components/MessagesView";
import { RecordsView } from "@/components/RecordsView";
import { LogBiometricModal } from "@/components/LogBiometricModal";
import { BookAppointmentModal } from "@/components/BookAppointmentModal";
import VideoCall from "@/components/video-call";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { AccessibilitySettings, PortalTab } from "@/types/harmonia";
import {
  adaptProvider,
  isConnectedTo,
  adaptHealthEntry,
  adaptAppointment,
  adaptMedicalRecord,
  buildConversation,
} from "@/lib/adapters";

const TAB_TO_PATH: Record<PortalTab, string> = {
  overview: "/",
  biometrics: "/biometrics",
  providers: "/providers",
  appointments: "/appointments",
  messages: "/messages",
  records: "/records",
};
const PATH_TO_TAB: Record<string, PortalTab> = Object.fromEntries(
  Object.entries(TAB_TO_PATH).map(([tab, path]) => [path, tab as PortalTab])
);

export function PortalShell() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const path = window.location.pathname;
  const activeTab: PortalTab = PATH_TO_TAB[path] ?? "overview";

  // Accessibility state — applied to <html> via effect in PortalLayout child
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>({
    textScale: "standard",
    highContrast: false,
    reduceMotion: false,
    preferredLanguage: "English",
  });
  const updateAccessibility = (next: Partial<AccessibilitySettings>) =>
    setAccessibility((prev) => ({ ...prev, ...next }));

  // Modal state
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookingProviderId, setBookingProviderId] = useState<string | undefined>(
    undefined
  );
  const [videoCallState, setVideoCallState] = useState<{
    otherUserId: string;
    otherUserName: string;
  } | null>(null);

  // ---- Data fetching ----
  const { data: providerRows = [] } = useQuery({
    queryKey: ["/api/providers/search"],
    queryFn: async () => {
      // Always fetch the full list and let ProvidersView filter client-side
      // — the dataset is small (≤50 providers) and the UI lets users combine
      // multiple filters at once. The server endpoint also accepts the same
      // filter params if you want to push filtering server-side later.
      const res = await fetch("/api/providers/search", { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
  });

  const { data: connections = [] } = useQuery({
    queryKey: ["/api/connections/me"],
    queryFn: async () => {
      const res = await fetch("/api/connections/me", { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["/api/appointments"],
    queryFn: async () => {
      const res = await fetch("/api/appointments", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: healthEntries = [] } = useQuery({
    queryKey: ["/api/health-journal"],
    queryFn: async () => {
      const res = await fetch("/api/health-journal", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: medicalRecords = [] } = useQuery({
    queryKey: ["/api/medical-records"],
    queryFn: async () => {
      const res = await fetch("/api/medical-records", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  // Latest conversation for messages view
  const latestOtherUserId =
    connections.length > 0
      ? (connections[0].provider?.user?.id ?? (connections[0].patient?.user?.id ?? null))
      : null;

  // The UI's Provider shape doesn't carry a `user` object — we lose the userId
  // we need to start a video call. Build a lookup table while we adapt.
  const providerUserByProviderId = useMemo(() => {
    const map = new Map<
      string,
      { userId: string; firstName: string; lastName: string }
    >();
    for (const p of providerRows as any[]) {
      if (p?.id && p?.user?.id) {
        map.set(p.id, {
          userId: p.user.id,
          firstName: p.user.firstName ?? "",
          lastName: p.user.lastName ?? "",
        });
      }
    }
    return map;
  }, [providerRows]);

  const { data: messagesData = [] } = useQuery({
    queryKey: ["/api/messages"],
    queryFn: async () => {
      const res = await fetch("/api/messages", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const conversationMessages =
    latestOtherUserId
      ? (messagesData as any[]).filter(
          (m) => m.senderId === latestOtherUserId || m.receiverId === latestOtherUserId
        )
      : [];

  // ---- Adapters ----
  const uiProviders = useMemo(
    () =>
      (providerRows as any[]).map((p) =>
        adaptProvider(p, isConnectedTo(p.id, connections as any[]))
      ),
    [providerRows, connections]
  );

  const uiConversations = useMemo(() => {
    if (!latestOtherUserId) return [];
    const connection = (connections as any[]).find(
      (c) =>
        c.provider?.user?.id === latestOtherUserId ||
        c.patient?.user?.id === latestOtherUserId
    );
    if (!connection) return [];
    const otherParty =
      user?.role === "patient" ? connection.provider : connection.patient;
    if (!otherParty) return [];
    return [
      buildConversation(otherParty, conversationMessages, user?.id ?? ""),
    ];
  }, [latestOtherUserId, connections, conversationMessages, user]);

  const uiBiometrics = useMemo(
    () =>
      (healthEntries as any[])
        .map(adaptHealthEntry)
        .filter((b): b is NonNullable<typeof b> => b !== null),
    [healthEntries]
  );

  const uiAppointments = useMemo(
    () => (appointments as any[]).map(adaptAppointment),
    [appointments]
  );

  const uiRecords = useMemo(
    () => (medicalRecords as any[]).map(adaptMedicalRecord),
    [medicalRecords]
  );

  // ---- Callbacks ----
  const handleSelectTab = (tab: PortalTab) => {
    setLocation(TAB_TO_PATH[tab]);
  };

  const handleBackToLanding = () => {
    window.location.href = "/api/auth/logout";
  };

  const handleToggleProviderConnect = async (providerId: string) => {
    const existing = (connections as any[]).find(
      (c) => c.providerId === providerId
    );
    if (existing) {
      // disconnect
      const res = await fetch(`/api/connections/${existing.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        toast({ title: "Couldn't disconnect", variant: "destructive" });
        return;
      }
      toast({ title: "Disconnected" });
    } else {
      // connect
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ providerId }),
      });
      if (!res.ok) {
        toast({ title: "Couldn't connect", variant: "destructive" });
        return;
      }
      toast({ title: "Connected!" });
    }
    // Refresh the connections query
    window.dispatchEvent(new Event("focus"));
  };

  const handleBookWithProvider = (provider: { id: string }) => {
    setBookingProviderId(provider.id);
    setBookModalOpen(true);
  };

  const handleOpenBookAppointment = () => {
    setBookingProviderId(undefined);
    setBookModalOpen(true);
  };

  const handleStartMessageWithProvider = (provider: {
    id: string;
    name?: string;
  }) => {
    // For MVP, just switch to messages tab. Per-provider conversation
    // expansion can come later.
    handleSelectTab("messages");
  };

  const handleStartVideoCall = (provider: { id: string; name?: string }) => {
    const info = providerUserByProviderId.get(provider.id);
    if (!info) {
      toast({
        title: "Can't start a call with this provider",
        variant: "destructive",
      });
      return;
    }
    setVideoCallState({
      otherUserId: info.userId,
      otherUserName:
        provider.name?.trim() || `${info.firstName} ${info.lastName}`.trim() || "Provider",
    });
  };

  const handleAddAppointment = async (appt: any) => {
    // The UI's BookAppointmentModal builds an object in UI shape.
    // Map back to our API shape and POST.
    const profile = await fetch("/api/patient/profile", { credentials: "include" });
    if (!profile.ok) {
      // try provider if it's a provider role
      toast({ title: "Sign in as a patient to book", variant: "destructive" });
      return;
    }
    const providerRow = (providerRows as any[]).find((p) => p.id === appt.providerId);
    if (!providerRow) return;
    const body = {
      providerId: appt.providerId,
      appointmentDate: new Date(`${appt.date}T${appt.time}:00`).toISOString(),
      duration: 30,
      type: appt.reason,
      isVirtual: appt.format === "Telehealth",
      notes: appt.notes ?? "",
    };
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast({ title: "Booking failed", variant: "destructive" });
      return;
    }
    toast({ title: "Appointment requested" });
    setBookModalOpen(false);
    window.dispatchEvent(new Event("focus"));
  };

  const handleSaveBiometric = async (reading: any) => {
    const body: any = {
      entryDate: new Date(reading.timestamp ?? Date.now()),
      notes: reading.note ?? "",
    };
    if (reading.category === "blood_pressure") {
      body.bloodPressureSystolic = reading.systolic;
      body.bloodPressureDiastolic = reading.diastolic;
    } else if (reading.category === "glucose") {
      body.bloodGlucose = reading.glucoseMgDl;
    } else if (reading.category === "weight") {
      body.weight = String(reading.weightLbs);
      body.weightUnit = "lbs";
    }
    const res = await fetch("/api/health-journal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast({ title: "Couldn't save reading", variant: "destructive" });
      return;
    }
    toast({ title: "Reading saved" });
    setLogModalOpen(false);
    window.dispatchEvent(new Event("focus"));
  };

  const handleImportReadings = async (readings: any[]) => {
    for (const r of readings) await handleSaveBiometric(r);
  };

  const handleSendMessage = async (
    conversationId: string,
    text: string
  ) => {
    const otherUserId = conversationId.replace(/^conv-/, "");
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ receiverId: otherUserId, content: text }),
    });
    if (!res.ok) {
      toast({ title: "Couldn't send", variant: "destructive" });
      return;
    }
    window.dispatchEvent(new Event("focus"));
  };

  const handleAddRecord = async (record: any) => {
    const body = {
      title: record.title,
      recordType: "other",
      recordDate: new Date(record.date ?? Date.now()),
      description: record.summary ?? "",
      fileName: record.fileName ?? "",
      fileSize: record.fileSize ?? 0,
    };
    const res = await fetch("/api/medical-records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast({ title: "Couldn't save record", variant: "destructive" });
      return;
    }
    toast({ title: "Record added" });
    window.dispatchEvent(new Event("focus"));
  };

  const unreadMessageCount = useMemo(() => {
    // Count messages received (not sent) and not yet read across all
    // conversations. Computed from the cached `/api/messages` list
    // (which is updated in real time by the WS client when new messages
    // arrive), so the badge reflects the live state.
    const me = user?.id;
    if (!me || !Array.isArray(messagesData)) return 0;
    return (messagesData as any[]).filter(
      (m) => m.receiverId === me && !m.isRead
    ).length;
  }, [messagesData, user?.id]);

  const handleCancelAppointment = async (id: string) => {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status: "cancelled" }),
    });
    if (!res.ok) {
      toast({ title: "Couldn't cancel", variant: "destructive" });
      return;
    }
    toast({ title: "Appointment cancelled" });
    window.dispatchEvent(new Event("focus"));
  };

  return (
    <>
      <PortalLayout
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onBackToLanding={handleBackToLanding}
        onOpenLogBiometric={() => setLogModalOpen(true)}
        onOpenBookAppointment={handleOpenBookAppointment}
        unreadMessageCount={unreadMessageCount}
        accessibility={accessibility}
        onUpdateAccessibility={updateAccessibility}
        user={user}
        onOpenSettings={() => setLocation("/settings")}
      >
        {activeTab === "overview" && (
          <DashboardView
            providers={uiProviders}
            biometrics={uiBiometrics}
            appointments={uiAppointments}
            conversations={uiConversations}
            onNavigateTab={handleSelectTab}
            onOpenLogBiometric={() => setLogModalOpen(true)}
            onStartMessageWithProvider={handleStartMessageWithProvider}
            onStartVideoCall={handleStartVideoCall}
            onDisconnectProvider={handleToggleProviderConnect}
            onBookWithProvider={handleBookWithProvider}
          />
        )}

        {activeTab === "biometrics" && (
          <BiometricsView
            readings={uiBiometrics}
            onOpenLogModal={() => setLogModalOpen(true)}
            onImportReadings={handleImportReadings}
            onToggleShare={() => {
              /* toggle not wired through backend in MVP */
            }}
          />
        )}

        {activeTab === "providers" && (
          <ProvidersView
            providers={uiProviders}
            onToggleConnect={handleToggleProviderConnect}
            onBookAppointment={handleBookWithProvider}
            onMessageProvider={handleStartMessageWithProvider}
            onVideoCallProvider={handleStartVideoCall}
          />
        )}

        {activeTab === "appointments" && (
          <AppointmentsView
            appointments={uiAppointments}
            providers={uiProviders}
            onOpenBookModal={handleOpenBookAppointment}
            onStartVideoCall={handleStartVideoCall}
            onCancelAppointment={handleCancelAppointment}
          />
        )}

        {activeTab === "messages" && (
          <MessagesView
            conversations={uiConversations}
            activeConversationId={
              uiConversations[0]?.id ?? ""
            }
            onSelectConversation={() => {
              /* per-conversation selection — MVP shows latest */
            }}
            providers={uiProviders}
            latestBiometric={uiBiometrics[0]}
            onSendMessage={handleSendMessage}
            onStartVideoCall={handleStartVideoCall}
          />
        )}

        {activeTab === "records" && (
          <RecordsView
            records={uiRecords}
            onAddRecord={handleAddRecord}
          />
        )}
      </PortalLayout>

      <LogBiometricModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        onSave={handleSaveBiometric}
      />

      <BookAppointmentModal
        open={bookModalOpen}
        providers={uiProviders}
        initialProviderId={bookingProviderId}
        onClose={() => setBookModalOpen(false)}
        onBook={handleAddAppointment}
      />

      {videoCallState && (
        <VideoCall
          open={!!videoCallState}
          onOpenChange={(o) => !o && setVideoCallState(null)}
          otherUserId={videoCallState.otherUserId}
          otherUserName={videoCallState.otherUserName}
        />
      )}
    </>
  );
}
