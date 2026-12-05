import {useMemo, useState} from 'react';
import {
  Calendar,
  Check,
  MapPin,
  MessageSquare,
  Search,
  Star,
  Video,
  X,
} from 'lucide-react';
import {Provider} from '../types/harmonia';

interface ProvidersViewProps {
  providers: Provider[];
  onToggleConnect: (providerId: string) => void;
  onBookAppointment: (provider: Provider) => void;
  onMessageProvider: (provider: Provider) => void;
  onVideoCallProvider: (provider: Provider) => void;
}

export function ProvidersView({
  providers,
  onToggleConnect,
  onBookAppointment,
  onMessageProvider,
  onVideoCallProvider,
}: ProvidersViewProps) {
  const [specialtyFilter, setSpecialtyFilter] = useState('All');
  const [backgroundFilter, setBackgroundFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [locationQuery, setLocationQuery] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<Provider | null>(null);

  const specialties = useMemo(
    () => ['All', ...Array.from(new Set(providers.map((p) => p.specialty)))],
    [providers]
  );

  const backgrounds = useMemo(
    () => ['All', ...Array.from(new Set(providers.flatMap((p) => p.culturalBackgrounds)))],
    [providers]
  );

  const languages = useMemo(
    () => ['All', ...Array.from(new Set(providers.flatMap((p) => p.languages)))],
    [providers]
  );

  const filteredProviders = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    return providers.filter((p) => {
      if (specialtyFilter !== 'All' && p.specialty !== specialtyFilter) return false;
      if (backgroundFilter !== 'All' && !p.culturalBackgrounds.includes(backgroundFilter))
        return false;
      if (languageFilter !== 'All' && !p.languages.includes(languageFilter)) return false;
      if (
        q &&
        !p.location.toLowerCase().includes(q) &&
        !p.name.toLowerCase().includes(q) &&
        !p.specialty.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [providers, specialtyFilter, backgroundFilter, languageFilter, locationQuery]);

  const resetFilters = () => {
    setSpecialtyFilter('All');
    setBackgroundFilter('All');
    setLanguageFilter('All');
    setLocationQuery('');
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <section
        aria-label="Provider search filters"
        className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="filter-specialty"
              className="block text-xs font-semibold text-[#1F181A] mb-1.5"
            >
              Specialty
            </label>
            <select
              id="filter-specialty"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
            >
              {specialties.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Specialties' : s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-background"
              className="block text-xs font-semibold text-[#1F181A] mb-1.5"
            >
              Cultural Background
            </label>
            <select
              id="filter-background"
              value={backgroundFilter}
              onChange={(e) => setBackgroundFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
            >
              {backgrounds.map((b) => (
                <option key={b} value={b}>
                  {b === 'All' ? 'All Backgrounds' : b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-language"
              className="block text-xs font-semibold text-[#1F181A] mb-1.5"
            >
              Spoken Language
            </label>
            <select
              id="filter-language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
            >
              {languages.map((l) => (
                <option key={l} value={l}>
                  {l === 'All' ? 'All Languages' : l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-location"
              className="block text-xs font-semibold text-[#1F181A] mb-1.5"
            >
              City or Clinician Name
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#5C5053] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="filter-location"
                type="search"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="e.g. San Francisco, Dr. Chen"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[#EFE7DF] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5053]">
          <p>
            Showing{' '}
            <strong className="text-[#1F181A] font-semibold tabular-nums">
              {filteredProviders.length}
            </strong>{' '}
            culturally competent provider{filteredProviders.length === 1 ? '' : 's'}
          </p>
          {(specialtyFilter !== 'All' ||
            backgroundFilter !== 'All' ||
            languageFilter !== 'All' ||
            locationQuery) && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[#6E2B42] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Provider Results List */}
      {filteredProviders.length === 0 ? (
        <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-10 text-center">
          <p className="text-base font-semibold text-[#1F181A]">
            No clinicians match those exact filters
          </p>
          <p className="text-sm text-[#5C5053] mt-1 mb-5">
            Try broadening your cultural background or language selection to view all verified
            providers.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg cursor-pointer"
          >
            Show All Providers
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredProviders.map((provider) => (
            <article
              key={provider.id}
              className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
            >
              <div className="flex flex-col sm:flex-row items-start gap-5 flex-1 min-w-0">
                <img
                  src={provider.avatarUrl}
                  alt={`Portrait of ${provider.name}`}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-xl object-cover border border-[#E4D9CF] shrink-0 bg-[#ECE2D7]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[#1F181A]">
                      {provider.name}{' '}
                      <span className="text-sm font-normal text-[#5C5053]">
                        {provider.credentials}
                      </span>
                    </h3>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-[#1F181A] tabular-nums">
                      <Star
                        className="w-4 h-4 text-[#C4634D] fill-[#C4634D]"
                        aria-hidden="true"
                      />
                      {provider.rating.toFixed(1)}{' '}
                      <span className="text-xs text-[#5C5053]">({provider.reviewCount})</span>
                    </span>
                  </div>

                  {/* Clean Unboxed Typographic Metadata */}
                  <p className="text-sm text-[#5C5053] mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-medium text-[#1F181A]">{provider.specialty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#6E2B42]" aria-hidden="true" />
                      {provider.location}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{provider.visitFormats.join(' & ')}</span>
                  </p>

                  <p className="text-xs font-medium text-[#562033] mt-2">
                    {provider.culturalBackgrounds.join(' · ')} · Languages:{' '}
                    {provider.languages.join(', ')}
                  </p>

                  <p className="text-sm text-[#5C5053] mt-3 leading-relaxed max-w-2xl">
                    {provider.bio}
                  </p>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap lg:flex-col items-stretch lg:items-end justify-between gap-2.5 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-[#EFE7DF]">
                <span className="text-xs text-[#5C5053] lg:mb-1">
                  Next available:{' '}
                  <strong className="text-[#1F181A] font-medium">{provider.nextAvailable}</strong>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleConnect(provider.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      provider.connected
                        ? 'bg-[#F4E7EB] text-[#562033] border-[#6E2B42]/30 hover:bg-[#EAD5DC]'
                        : 'bg-[#F4EDE6] text-[#1F181A] border-[#E4D9CF] hover:border-[#6E2B42]'
                    }`}
                  >
                    {provider.connected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    {provider.connected ? 'In Care Team' : 'Add to Care Team'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedProfile(provider)}
                    className="px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#1F181A] bg-[#FFFCF9] border border-[#E4D9CF] hover:border-[#6E2B42] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => onBookAppointment(provider)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    Book Visit
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Accessible Provider Detail Slide-Over Drawer */}
      {selectedProfile && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1F181A]/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-provider-name"
        >
          <div
            className="flex-1"
            onClick={() => setSelectedProfile(null)}
            aria-hidden="true"
          />
          <div className="w-full max-w-lg bg-[#FFFCF9] h-full border-l border-[#E4D9CF] shadow-2xl flex flex-col overflow-y-auto">
            <div className="px-6 py-4 border-b border-[#E4D9CF] flex items-center justify-between sticky top-0 bg-[#FFFCF9] z-10">
              <h2 id="drawer-provider-name" className="text-lg font-semibold text-[#1F181A]">
                {selectedProfile.name}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                aria-label="Close provider profile"
                className="p-2 text-[#5C5053] hover:text-[#1F181A] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              <div className="flex items-start gap-4">
                <img
                  src={selectedProfile.avatarUrl}
                  alt={selectedProfile.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-xl object-cover border border-[#E4D9CF] bg-[#ECE2D7]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#562033]">
                    {selectedProfile.specialty} · {selectedProfile.credentials}
                  </p>
                  <p className="text-sm text-[#5C5053] mt-1">{selectedProfile.location}</p>
                  <p className="text-xs text-[#5C5053] mt-1 tabular-nums">
                    {selectedProfile.rating.toFixed(1)} rating ({selectedProfile.reviewCount}{' '}
                    patient reviews)
                  </p>
                </div>
              </div>

              <div className="space-y-4 border-t border-[#EFE7DF] pt-5">
                <div>
                  <h3 className="text-xs font-semibold text-[#5C5053] mb-1">
                    Cultural &amp; Linguistic Competency
                  </h3>
                  <p className="text-sm text-[#1F181A] leading-relaxed">
                    {selectedProfile.culturalApproach}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#5C5053] mb-1">
                    Languages &amp; Cultural Focus
                  </h3>
                  <p className="text-sm text-[#1F181A]">
                    {selectedProfile.languages.join(', ')} ·{' '}
                    {selectedProfile.culturalBackgrounds.join(', ')}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#5C5053] mb-1">
                    Education &amp; Training
                  </h3>
                  <p className="text-sm text-[#1F181A]">{selectedProfile.education}</p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#5C5053] mb-1">
                    Accepted Insurance Plans
                  </h3>
                  <p className="text-sm text-[#1F181A]">
                    {selectedProfile.acceptsInsurance.join(', ')}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-[#E4D9CF] bg-[#F4EDE6] flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const p = selectedProfile;
                  setSelectedProfile(null);
                  onMessageProvider(p);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-[#1F181A] bg-[#FFFCF9] border border-[#E4D9CF] hover:border-[#6E2B42] rounded-lg cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-[#6E2B42]" aria-hidden="true" />
                Message
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = selectedProfile;
                  setSelectedProfile(null);
                  onVideoCallProvider(p);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-[#1F181A] bg-[#FFFCF9] border border-[#E4D9CF] hover:border-[#6E2B42] rounded-lg cursor-pointer"
              >
                <Video className="w-4 h-4 text-[#6E2B42]" aria-hidden="true" />
                Video Consult
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = selectedProfile;
                  setSelectedProfile(null);
                  onBookAppointment(p);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg cursor-pointer"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                Schedule Appointment ({selectedProfile.nextAvailable})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
