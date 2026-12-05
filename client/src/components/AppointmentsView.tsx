import {useMemo, useState} from 'react';
import {Calendar, MapPin, Plus, Video} from 'lucide-react';
import {Appointment, Provider} from '../types/harmonia';

interface AppointmentsViewProps {
  appointments: Appointment[];
  providers: Provider[];
  onOpenBookModal: () => void;
  onStartVideoCall: (provider: Provider) => void;
  onCancelAppointment: (appointmentId: string) => void;
}

export function AppointmentsView({
  appointments,
  providers,
  onOpenBookModal,
  onStartVideoCall,
  onCancelAppointment,
}: AppointmentsViewProps) {
  const [activeSegment, setActiveSegment] = useState<'upcoming' | 'today' | 'past'>('upcoming');
  const [formatFilter, setFormatFilter] = useState<'All' | 'Telehealth' | 'In-Person'>('All');

  const counts = useMemo(() => {
    return {
      total: appointments.length,
      upcoming: appointments.filter((a) => a.status === 'Upcoming' || a.status === 'Today').length,
      completed: appointments.filter((a) => a.status === 'Completed').length,
      today: appointments.filter((a) => a.status === 'Today').length,
    };
  }, [appointments]);

  const visibleAppointments = useMemo(() => {
    return appointments.filter((a) => {
      if (formatFilter !== 'All' && a.format !== formatFilter) return false;
      if (activeSegment === 'today') return a.status === 'Today';
      if (activeSegment === 'upcoming')
        return a.status === 'Upcoming' || a.status === 'Today';
      return a.status === 'Completed' || a.status === 'Cancelled';
    });
  }, [appointments, activeSegment, formatFilter]);

  return (
    <div className="space-y-6">
      {/* 4-Column Summary Strip */}
      <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4D9CF]">
        <div className="p-5">
          <p className="text-xs font-medium text-[#5C5053]">Total Appointments</p>
          <p className="font-mono-data text-2xl font-semibold text-[#1F181A] mt-1 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#5C5053]">Upcoming &amp; Active</p>
          <p className="font-mono-data text-2xl font-semibold text-[#6E2B42] mt-1 tabular-nums">
            {counts.upcoming}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#5C5053]">Today</p>
          <p className="font-mono-data text-2xl font-semibold text-[#1F181A] mt-1 tabular-nums">
            {counts.today}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#5C5053]">Completed Visits</p>
          <p className="font-mono-data text-2xl font-semibold text-[#1F181A] mt-1 tabular-nums">
            {counts.completed}
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-[#ECE2D7] border border-[#E4D9CF] rounded-lg">
          {(
            [
              {id: 'upcoming', label: `Upcoming (${counts.upcoming})`},
              {id: 'today', label: `Today (${counts.today})`},
              {id: 'past', label: `Past (${counts.completed})`},
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSegment(tab.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeSegment === tab.id
                  ? 'bg-[#FFFCF9] text-[#1F181A] shadow-xs'
                  : 'text-[#5C5053] hover:text-[#1F181A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Filter by visit format"
            value={formatFilter}
            onChange={(e) =>
              setFormatFilter(e.target.value as 'All' | 'Telehealth' | 'In-Person')
            }
            className="px-3 py-2 text-xs sm:text-sm bg-[#FFFCF9] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
          >
            <option value="All">All Visit Types</option>
            <option value="Telehealth">Telehealth Video</option>
            <option value="In-Person">In-Person Clinic</option>
          </select>

          <button
            type="button"
            onClick={onOpenBookModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Book Appointment
          </button>
        </div>
      </div>

      {/* Appointments List */}
      {visibleAppointments.length === 0 ? (
        <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-10 text-center">
          <Calendar className="w-8 h-8 text-[#6E2B42] mx-auto mb-3" aria-hidden="true" />
          <p className="text-base font-semibold text-[#1F181A]">No visits in this view</p>
          <p className="text-sm text-[#5C5053] mt-1 mb-5">
            Schedule a telehealth or in-person appointment with a culturally competent clinician.
          </p>
          <button
            type="button"
            onClick={onOpenBookModal}
            className="px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg cursor-pointer"
          >
            Book Appointment
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleAppointments.map((appt) => {
            const matchedProvider = providers.find((p) => p.id === appt.providerId);
            return (
              <article
                key={appt.id}
                className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={appt.providerAvatar}
                    alt={appt.providerName}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-xl object-cover border border-[#E4D9CF] shrink-0 bg-[#ECE2D7]"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#562033] tabular-nums">
                      {appt.status === 'Today' ? 'Today' : appt.date} · {appt.time} · {appt.status}
                    </p>
                    <h3 className="text-base font-semibold text-[#1F181A] mt-0.5">
                      {appt.providerName}{' '}
                      <span className="text-sm font-normal text-[#5C5053]">
                        · {appt.providerSpecialty}
                      </span>
                    </h3>
                    <p className="text-sm text-[#1F181A] mt-1">{appt.reason}</p>
                    <p className="text-xs text-[#5C5053] mt-1 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        {appt.format === 'Telehealth' ? (
                          <Video className="w-3.5 h-3.5 text-[#6E2B42]" aria-hidden="true" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5 text-[#6E2B42]" aria-hidden="true" />
                        )}
                        {appt.format}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Language: {appt.languagePreference}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {appt.format === 'Telehealth' &&
                    (appt.status === 'Today' || appt.status === 'Upcoming') &&
                    matchedProvider && (
                      <button
                        type="button"
                        onClick={() => onStartVideoCall(matchedProvider)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Video className="w-3.5 h-3.5" aria-hidden="true" />
                        Join Video Visit
                      </button>
                    )}

                  {(appt.status === 'Today' || appt.status === 'Upcoming') && (
                    <button
                      type="button"
                      onClick={() => onCancelAppointment(appt.id)}
                      className="px-3.5 py-2 min-h-[40px] text-xs font-medium text-[#5C5053] hover:text-[#B91C1C] bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Cancel Visit
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Calm Preparation Guidance */}
      <section className="bg-[#ECE2D7] border border-[#E4D9CF] rounded-xl p-6">
        <h3 className="text-sm font-semibold text-[#1F181A]">Preparing for your visit</h3>
        <p className="text-sm text-[#5C5053] mt-1 leading-relaxed">
          Your shared blood glucose and blood pressure readings from the Health Journal are
          automatically visible to your clinician before the appointment. Feel free to note any
          traditional remedies, fasting schedules, or family food customs so your care plan fits
          seamlessly into daily life.
        </p>
      </section>
    </div>
  );
}
