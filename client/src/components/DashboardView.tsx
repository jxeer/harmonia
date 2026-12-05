import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  MessageSquare,
  Plus,
  Video,
} from 'lucide-react';
import {
  Appointment,
  BiometricReading,
  BiometricStatus,
  Conversation,
  PortalTab,
  Provider,
} from '../types/harmonia';

interface DashboardViewProps {
  providers: Provider[];
  biometrics: BiometricReading[];
  appointments: Appointment[];
  conversations: Conversation[];
  onNavigateTab: (tab: PortalTab) => void;
  onOpenLogBiometric: () => void;
  onStartMessageWithProvider: (provider: Provider) => void;
  onStartVideoCall: (provider: Provider) => void;
  onDisconnectProvider: (providerId: string) => void;
  onBookWithProvider: (provider: Provider) => void;
}

function StatusLabel({status}: {status: BiometricStatus}) {
  if (status === 'In Target') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D]">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        In Target
      </span>
    );
  }
  if (status === 'Monitor') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309]">
        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
        Monitor
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C]">
      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
      Elevated
    </span>
  );
}

export function DashboardView({
  providers,
  biometrics,
  appointments,
  conversations,
  onNavigateTab,
  onOpenLogBiometric,
  onStartMessageWithProvider,
  onStartVideoCall,
  onDisconnectProvider,
  onBookWithProvider,
}: DashboardViewProps) {
  const connectedProviders = providers.filter((p) => p.connected);
  const latestGlucose = biometrics.find((b) => b.category === 'glucose');
  const latestBp = biometrics.find((b) => b.category === 'blood_pressure');
  const latestA1c = biometrics.find((b) => b.category === 'a1c');
  const latestMood = biometrics.find((b) => b.category === 'mood');

  const upcomingVisits = appointments.filter(
    (a) => a.status === 'Today' || a.status === 'Upcoming'
  );

  return (
    <div className="space-y-8">
      {/* Calm Welcome & Latest Biometric Summary */}
      <section aria-labelledby="biometric-snapshot-heading">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 id="biometric-snapshot-heading" className="text-xl font-semibold text-[#1F181A]">
              Welcome back, Elena
            </h2>
            <p className="text-sm text-[#5C5053] mt-0.5">
              Your day-to-day readings are automatically shared with your connected care team.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('biometrics')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6E2B42] hover:text-[#562033] cursor-pointer whitespace-nowrap"
          >
            Open full Health Journal
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4D9CF]">
          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5C5053]">Latest Blood Glucose</span>
              {latestGlucose && <StatusLabel status={latestGlucose.status} />}
            </div>
            <div className="mt-3">
              <p className="font-mono-data text-2xl font-semibold text-[#1F181A] tabular-nums">
                {latestGlucose ? `${latestGlucose.glucoseMgDl} mg/dL` : 'No readings'}
              </p>
              <p className="text-xs text-[#5C5053] mt-1">
                {latestGlucose
                  ? `${latestGlucose.glucoseTiming} · ${latestGlucose.dateLabel}`
                  : 'Log your morning sugar check'}
              </p>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5C5053]">Blood Pressure</span>
              {latestBp && <StatusLabel status={latestBp.status} />}
            </div>
            <div className="mt-3">
              <p className="font-mono-data text-2xl font-semibold text-[#1F181A] tabular-nums">
                {latestBp ? `${latestBp.systolic}/${latestBp.diastolic}` : 'No readings'}
              </p>
              <p className="text-xs text-[#5C5053] mt-1">
                {latestBp
                  ? `mmHg · ${latestBp.heartRate ?? '--'} bpm · ${latestBp.dateLabel}`
                  : 'Log resting cuff reading'}
              </p>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5C5053]">Hemoglobin A1C</span>
              {latestA1c && <StatusLabel status={latestA1c.status} />}
            </div>
            <div className="mt-3">
              <p className="font-mono-data text-2xl font-semibold text-[#1F181A] tabular-nums">
                {latestA1c ? `${latestA1c.a1cPercent}%` : '—'}
              </p>
              <p className="text-xs text-[#5C5053] mt-1">
                {latestA1c ? `Lab confirmed · ${latestA1c.dateLabel}` : 'Add latest lab result'}
              </p>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5C5053]">Daily Check-In</span>
              <button
                type="button"
                onClick={onOpenLogBiometric}
                className="text-xs font-semibold text-[#6E2B42] hover:underline cursor-pointer"
              >
                + Log now
              </button>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-semibold text-[#1F181A]">
                {latestMood?.moodLabel ?? 'Balanced'}
              </p>
              <p className="text-xs text-[#5C5053] mt-1 tabular-nums">
                {latestMood
                  ? `Energy ${latestMood.energyScore}/10 · ${latestMood.dateLabel}`
                  : 'Share mood & symptoms'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Connected Care Team */}
      <section aria-labelledby="care-team-heading">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 id="care-team-heading" className="text-lg font-semibold text-[#1F181A]">
            Your Care Team
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('providers')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#1F181A] bg-[#FFFCF9] border border-[#E4D9CF] hover:border-[#6E2B42] rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#6E2B42]" aria-hidden="true" />
            Add provider
          </button>
        </div>

        {connectedProviders.length === 0 ? (
          <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-8 text-center">
            <p className="text-base font-semibold text-[#1F181A]">
              No providers connected to your care team yet
            </p>
            <p className="text-sm text-[#5C5053] mt-1 mb-5">
              Connect with a culturally competent clinician to message between visits and share your
              daily biometrics.
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab('providers')}
              className="px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors cursor-pointer"
            >
              Find Providers
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {connectedProviders.map((provider) => (
              <article
                key={provider.id}
                className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={provider.avatarUrl}
                    alt={`Portrait of ${provider.name}`}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-xl object-cover border border-[#E4D9CF] shrink-0 bg-[#ECE2D7]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-[#1F181A]">
                          {provider.name}
                        </h3>
                        <p className="text-sm text-[#5C5053]">
                          {provider.specialty} · {provider.credentials}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#5C5053] tabular-nums whitespace-nowrap">
                        {provider.rating.toFixed(1)} ({provider.reviewCount})
                      </span>
                    </div>

                    <p className="text-xs text-[#562033] font-medium mt-2">
                      {provider.culturalBackgrounds.join(', ')} · Speaks{' '}
                      {provider.languages.join(', ')}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#EFE7DF] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartMessageWithProvider(provider)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#1F181A] bg-[#F4EDE6] hover:bg-[#ECE2D7] border border-[#E4D9CF] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#6E2B42]" aria-hidden="true" />
                      Message
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartVideoCall(provider)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Video className="w-3.5 h-3.5" aria-hidden="true" />
                      Video Visit
                    </button>
                    <button
                      type="button"
                      onClick={() => onBookWithProvider(provider)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#5C5053] hover:text-[#1F181A] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      Schedule
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDisconnectProvider(provider.id)}
                    className="text-xs text-[#5C5053] hover:text-[#B91C1C] transition-colors cursor-pointer px-2 py-1"
                  >
                    Disconnect
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Two-Column Split: Upcoming Visits & Recent Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Appointments */}
        <section
          aria-labelledby="upcoming-visits-heading"
          className="lg:col-span-6 bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EFE7DF]">
            <h2 id="upcoming-visits-heading" className="text-base font-semibold text-[#1F181A]">
              Upcoming Appointments
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('appointments')}
              className="text-xs font-semibold text-[#6E2B42] hover:underline cursor-pointer"
            >
              View all ({appointments.length})
            </button>
          </div>

          {upcomingVisits.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[#5C5053] mb-3">No upcoming visits scheduled.</p>
              <button
                type="button"
                onClick={() => onNavigateTab('appointments')}
                className="text-xs font-semibold text-[#6E2B42] hover:underline cursor-pointer"
              >
                Schedule an appointment
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE7DF]">
              {upcomingVisits.slice(0, 3).map((visit) => {
                const matchedProvider = providers.find((p) => p.id === visit.providerId);
                return (
                  <div key={visit.id} className="py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#562033] tabular-nums">
                        {visit.status === 'Today' ? 'Today' : visit.date} · {visit.time} ·{' '}
                        {visit.format}
                      </p>
                      <p className="text-sm font-semibold text-[#1F181A] mt-0.5 truncate">
                        {visit.providerName}
                      </p>
                      <p className="text-xs text-[#5C5053] truncate">{visit.reason}</p>
                    </div>
                    {visit.format === 'Telehealth' && matchedProvider ? (
                      <button
                        type="button"
                        onClick={() => onStartVideoCall(matchedProvider)}
                        className="px-3 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Join Video
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigateTab('appointments')}
                        className="px-3 py-2 min-h-[38px] text-xs font-medium text-[#1F181A] bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg hover:bg-[#ECE2D7] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Details
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Messages */}
        <section
          aria-labelledby="recent-messages-heading"
          className="lg:col-span-6 bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EFE7DF]">
            <h2 id="recent-messages-heading" className="text-base font-semibold text-[#1F181A]">
              Recent Messages
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('messages')}
              className="text-xs font-semibold text-[#6E2B42] hover:underline cursor-pointer"
            >
              Open inbox
            </button>
          </div>

          <div className="divide-y divide-[#EFE7DF]">
            {conversations.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              const providerObj = providers.find((p) => p.id === conv.providerId);
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    if (providerObj) {
                      onStartMessageWithProvider(providerObj);
                    } else {
                      onNavigateTab('messages');
                    }
                  }}
                  className="w-full py-4 flex items-start gap-3.5 text-left hover:bg-[#F4EDE6] -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <img
                    src={conv.providerAvatar}
                    alt={conv.providerName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover border border-[#E4D9CF] shrink-0 bg-[#ECE2D7]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1F181A] truncate">
                        {conv.providerName}
                      </p>
                      <span className="text-xs text-[#5C5053] tabular-nums whitespace-nowrap">
                        {conv.lastUpdated}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C5053] mt-0.5 line-clamp-2">
                      {lastMsg ? `${lastMsg.sender === 'patient' ? 'You: ' : ''}${lastMsg.text}` : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
