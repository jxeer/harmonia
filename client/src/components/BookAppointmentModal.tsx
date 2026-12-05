import {FormEvent, useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {Appointment, Provider} from '../types/harmonia';

interface BookAppointmentModalProps {
  open: boolean;
  providers: Provider[];
  initialProviderId?: string;
  onClose: () => void;
  onBook: (appointment: Appointment) => void;
}

export function BookAppointmentModal({
  open,
  providers,
  initialProviderId,
  onClose,
  onBook,
}: BookAppointmentModalProps) {
  const [providerId, setProviderId] = useState(initialProviderId || providers[0]?.id || '');
  const [format, setFormat] = useState<'Telehealth' | 'In-Person'>('Telehealth');
  const [date, setDate] = useState('2026-12-08');
  const [time, setTime] = useState('10:30 AM');
  const [languagePreference, setLanguagePreference] = useState('English');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (initialProviderId) {
      setProviderId(initialProviderId);
    }
  }, [initialProviderId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedProvider =
    providers.find((p) => p.id === providerId) || providers[0];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) return;
    const isToday = date === new Date().toISOString().slice(0, 10);
    onBook({
      id: `appt-${Date.now()}`,
      providerId: selectedProvider.id,
      providerName: selectedProvider.name,
      providerSpecialty: selectedProvider.specialty,
      providerAvatar: selectedProvider.avatarUrl,
      date,
      time,
      format,
      status: isToday ? 'Today' : 'Upcoming',
      reason: reason.trim() || 'Follow-up consultation & biometric review',
      languagePreference,
    });
    setReason('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F181A]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-appt-title"
    >
      <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4D9CF] flex items-center justify-between">
          <h2 id="book-appt-title" className="text-lg font-semibold text-[#1F181A]">
            Schedule Appointment
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close appointment dialog"
            className="p-2 text-[#5C5053] hover:text-[#1F181A] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="appt-provider"
              className="block text-xs font-semibold text-[#1F181A] mb-1.5"
            >
              Clinician
            </label>
            <select
              id="appt-provider"
              value={providerId}
              onChange={(e) => setProviderId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.specialty} ({p.languages.join(', ')})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFormat('Telehealth')}
              className={`py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                format === 'Telehealth'
                  ? 'bg-[#F4E7EB] text-[#562033] border-[#6E2B42]'
                  : 'bg-[#F4EDE6] text-[#5C5053] border-[#E4D9CF]'
              }`}
            >
              Telehealth Video Visit
            </button>
            <button
              type="button"
              onClick={() => setFormat('In-Person')}
              className={`py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                format === 'In-Person'
                  ? 'bg-[#F4E7EB] text-[#562033] border-[#6E2B42]'
                  : 'bg-[#F4EDE6] text-[#5C5053] border-[#E4D9CF]'
              }`}
            >
              In-Person Clinic
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="appt-date"
                className="block text-xs font-semibold text-[#1F181A] mb-1.5"
              >
                Preferred Date
              </label>
              <input
                id="appt-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-data bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
              />
            </div>
            <div>
              <label
                htmlFor="appt-time"
                className="block text-xs font-semibold text-[#1F181A] mb-1.5"
              >
                Time Slot
              </label>
              <select
                id="appt-time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
              >
                <option value="9:15 AM">9:15 AM</option>
                <option value="10:30 AM">10:30 AM</option>
                <option value="1:45 PM">1:45 PM</option>
                <option value="3:30 PM">3:30 PM</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="appt-lang"
              className="block text-xs font-semibold text-[#1F181A] mb-1.5"
            >
              Preferred Consultation Language
            </label>
            <select
              id="appt-lang"
              value={languagePreference}
              onChange={(e) => setLanguagePreference(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
            >
              {(selectedProvider?.languages || ['English']).map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
              <option value="English + Interpreter">English + Medical Interpreter</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="appt-reason"
              className="block text-xs font-semibold text-[#1F181A] mb-1.5"
            >
              Visit Focus or Questions
            </label>
            <textarea
              id="appt-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Review weekly fasting glucose readings and dinner meal plan..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
            />
          </div>

          <div className="pt-3 border-t border-[#E4D9CF] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#5C5053] hover:text-[#1F181A] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg cursor-pointer"
            >
              Confirm Appointment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
