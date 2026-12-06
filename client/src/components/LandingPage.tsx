import {useState} from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Eye,
  HeartPulse,
  Lock,
  MessageSquare,
  ShieldCheck,
  Video,
} from 'lucide-react';
import {HERO_IMAGE_URL} from '../data/mockClinicalData';
import {AccessibilitySettings, PortalTab, Provider} from '../types/harmonia';
import {HarmoniaMark} from './HarmoniaMark';

interface LandingPageProps {
  providers: Provider[];
  accessibility: AccessibilitySettings;
  onUpdateAccessibility: (next: Partial<AccessibilitySettings>) => void;
  onEnterPortal: (tab?: PortalTab, providerId?: string) => void;
  onBookWithProvider: (provider: Provider) => void;
}

export function LandingPage({
  providers,
  accessibility,
  onUpdateAccessibility,
  onEnterPortal,
  onBookWithProvider,
}: LandingPageProps) {
  const [previewMetric, setPreviewMetric] = useState<'glucose' | 'bp'>('glucose');
  const [showA11yBar, setShowA11yBar] = useState(false);

  const featuredProviders = providers.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#F4EDE6] text-[#1F181A]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#6E2B42] focus:text-white focus:rounded-lg focus:outline-none"
      >
        Skip to main content
      </a>

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#F4EDE6]/92 backdrop-blur-md border-b border-[#E4D9CF]">
        <div className="max-w-[1320px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] rounded-lg"
          >
            <HarmoniaMark className="w-7 h-7" />
            <span className="font-display text-xl font-semibold tracking-tight text-[#1F181A]">
              Harmonia
            </span>
          </a>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5053]"
          >
            <a
              href="#care-model"
              className="hover:text-[#1F181A] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#6E2B42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] rounded-sm"
            >
              Care Model
            </a>
            <a
              href="#biometrics"
              className="hover:text-[#1F181A] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#6E2B42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] rounded-sm"
            >
              Daily Biometrics
            </a>
            <a
              href="#providers"
              className="hover:text-[#1F181A] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#6E2B42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] rounded-sm"
            >
              Providers
            </a>
            <a
              href="#stories"
              className="hover:text-[#1F181A] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#6E2B42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] rounded-sm"
            >
              Patient Stories
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onEnterPortal('overview')}
              className="px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] focus-visible:ring-offset-2"
            >
              Enter Care Portal
            </button>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* Hero Split Section on Warm Cashmere Linen */}
        <section
          id="top"
          className="pt-12 pb-12 lg:pt-16 lg:pb-16"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 70% 55% at 80% 15%, rgba(196, 99, 77, 0.12), rgba(212, 136, 50, 0.08) 45%, transparent 78%)',
          }}
        >
          <div className="max-w-[1320px] mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Mobile flow: eyebrow (hidden) → title → image → description → buttons → trust.
                  Desktop flow: eyebrow + title + description + buttons + trust (left col) |
                  image (right col). Achieved by giving each grid item its own mobile
                  `order-N` and using grid placement on lg to put the body back in col 1. */}
              <p className="hidden lg:block lg:col-span-6 lg:order-1 text-sm font-semibold text-[#9E4535] tracking-normal mb-4">
                Culturally competent healthcare &amp; continuous monitoring
              </p>

              <h1 className="order-1 lg:order-2 lg:col-span-6 font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight text-[#1F181A] leading-[1.1] balance-text mb-6">
                Care that honors your language, culture, and daily life.
              </h1>

              <div className="order-2 lg:order-5 lg:col-start-7 lg:col-span-6 flex">
                <div className="relative w-full rounded-2xl overflow-hidden border border-[#DFD2C6] bg-[#ECE2D7] min-h-[340px] lg:min-h-[460px]">
                  <img
                    src={HERO_IMAGE_URL}
                    alt="A culturally diverse clinician listening attentively to a smiling patient in a warm, sunlit consultation room"
                    referrerPolicy="no-referrer"
                    className="w-full h-full lg:h-full object-cover object-center"
                  />
                  {/* Quote overlay — strong gradient + drop shadow + solid panel
                      at the very bottom for legibility against bright image areas. */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E1317] via-[#1E1317]/70 to-transparent p-6 sm:p-8 pt-24">
                    <p className="text-sm sm:text-base font-medium text-white max-w-md leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
                      “When my doctor understood how my family cooks and celebrates, managing my
                      blood sugar stopped feeling like a battle.”
                    </p>
                    <p className="text-xs text-[#F6C4B0] mt-2 font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                      Elena Morales · Type 2 Diabetes Care Plan · San Francisco
                    </p>
                  </div>
                </div>
              </div>

              <div className="order-3 lg:order-3 lg:col-span-6 lg:col-start-1 lg:row-start-2 flex flex-col justify-center py-2">
                <p className="text-base sm:text-lg text-[#5C5053] leading-relaxed max-w-xl mb-8">
                  Connect with verified clinicians who understand your background, upload day-to-day
                  blood sugar and blood pressure readings, and stay supported with secure messaging
                  and video check-ins between visits.
                </p>

                <div className="flex flex-wrap items-center gap-4 mb-8">
                  <button
                    type="button"
                    onClick={() => onEnterPortal('providers')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 min-h-[46px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] focus-visible:ring-offset-2"
                  >
                    Find Your Provider
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterPortal('biometrics')}
                    className="inline-flex items-center gap-2 px-5 py-3.5 min-h-[46px] text-sm font-semibold text-[#1F181A] bg-[#FFFCF9] border border-[#DFD2C6] hover:border-[#6E2B42] hover:bg-[#F4E7EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] focus-visible:ring-offset-2"
                  >
                    Open Health Journal
                  </button>
                </div>

                {/* Unboxed Clinical Trust Line */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#5C5053] pt-3 border-t border-[#DFD2C6]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#6E2B42]" aria-hidden="true" />
                    HIPAA-ready encryption
                  </span>
                  <span aria-hidden="true" className="text-[#C7B7AB]">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-[#6E2B42]" aria-hidden="true" />
                    Private video visits
                  </span>
                  <span aria-hidden="true" className="text-[#C7B7AB]">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-[#6E2B42]" aria-hidden="true" />
                    WCAG AA accessible
                  </span>
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Quantitative Proof Strip */}
            <div className="mt-10 bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4D9CF]">
              <div className="p-6">
                <p className="font-mono-data text-2xl sm:text-3xl font-semibold text-[#1F181A] tabular-nums">
                  1,240+
                </p>
                <p className="text-sm text-[#5C5053] mt-1">
                  Board-certified culturally vetted clinicians
                </p>
              </div>
              <div className="p-6">
                <p className="font-mono-data text-2xl sm:text-3xl font-semibold text-[#1F181A] tabular-nums">
                  18
                </p>
                <p className="text-sm text-[#5C5053] mt-1">
                  Languages spoken directly without interpreters
                </p>
              </div>
              <div className="p-6">
                <p className="font-mono-data text-2xl sm:text-3xl font-semibold text-[#1F181A] tabular-nums">
                  &lt; 24 hrs
                </p>
                <p className="text-sm text-[#5C5053] mt-1">
                  Median care team response between appointments
                </p>
              </div>
              <div className="p-6">
                <p className="font-mono-data text-2xl sm:text-3xl font-semibold text-[#1F181A] tabular-nums">
                  4.9 <span className="text-[#C4634D]">/ 5.0</span>
                </p>
                <p className="text-sm text-[#5C5053] mt-1">
                  Patient trust &amp; cultural understanding rating
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Care Model & Interactive Daily Biometrics Preview */}
        <section id="care-model" className="py-16 lg:py-20 bg-[#ECE2D7] border-y border-[#DFD2C6]">
          <div className="max-w-[1320px] mx-auto px-6 lg:px-10">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-semibold text-[#6E2B42] mb-2">How Harmonia works</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1F181A] balance-text">
                Continuous care built around your daily reality.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left: Editorial Numbered Pillars */}
              <div className="lg:col-span-6 space-y-6">
                <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6 sm:p-7">
                  <h3 className="text-lg font-semibold text-[#1F181A] mb-2">
                    01. Matched by language, culture, and specialty
                  </h3>
                  <p className="text-sm sm:text-base text-[#5C5053] leading-relaxed">
                    Search providers by clinical specialty alongside cultural background, faith or
                    dietary traditions, and spoken languages so you never have to translate your
                    habits during a 15-minute visit.
                  </p>
                </div>

                <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6 sm:p-7">
                  <h3 className="text-lg font-semibold text-[#1F181A] mb-2">
                    02. Effortless day-to-day biometric uploading
                  </h3>
                  <p className="text-sm sm:text-base text-[#5C5053] leading-relaxed">
                    Log fasting or post-meal blood glucose, blood pressure, A1C, and daily energy in
                    seconds—or upload CSV exports directly from your home glucometer so your doctor
                    sees real context, not isolated numbers.
                  </p>
                </div>

                <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6 sm:p-7">
                  <h3 className="text-lg font-semibold text-[#1F181A] mb-2">
                    03. Direct messaging &amp; video visits between check-ups
                  </h3>
                  <p className="text-sm sm:text-base text-[#5C5053] leading-relaxed">
                    Attach any blood sugar or blood pressure reading to a secure message or join an
                    encrypted video consultation with optional live captions and family participation.
                  </p>
                </div>
              </div>

              {/* Right: Interactive Biometric Journal Preview */}
              <div
                id="biometrics"
                className="lg:col-span-6 bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E4D9CF]">
                  <div>
                    <p className="text-sm font-semibold text-[#1F181A]">
                      Live Health Journal Preview
                    </p>
                    <p className="text-xs text-[#5C5053] mt-0.5">
                      Shared automatically with Dr. Priya Sharma · Family Medicine
                    </p>
                  </div>

                  {/* Interactive Segmented Control */}
                  <div
                    role="tablist"
                    aria-label="Preview biometric type"
                    className="inline-flex p-1 bg-[#ECE2D7] rounded-lg border border-[#DFD2C6]"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewMetric === 'glucose'}
                      onClick={() => setPreviewMetric('glucose')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        previewMetric === 'glucose'
                          ? 'bg-[#FFFCF9] text-[#1F181A] shadow-xs'
                          : 'text-[#5C5053] hover:text-[#1F181A]'
                      }`}
                    >
                      Blood Sugar
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewMetric === 'bp'}
                      onClick={() => setPreviewMetric('bp')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        previewMetric === 'bp'
                          ? 'bg-[#FFFCF9] text-[#1F181A] shadow-xs'
                          : 'text-[#5C5053] hover:text-[#1F181A]'
                      }`}
                    >
                      Blood Pressure
                    </button>
                  </div>
                </div>

                {previewMetric === 'glucose' ? (
                  <div className="pt-6 space-y-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[#5C5053]">Latest Fasting Glucose</p>
                        <div className="flex items-baseline gap-2 mt-1">
                          <span className="font-mono-data text-3xl font-semibold text-[#1F181A] tabular-nums">
                            106
                          </span>
                          <span className="text-sm text-[#5C5053]">mg/dL</span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D]">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Within target (80–130 mg/dL)
                      </span>
                    </div>

                    <div className="divide-y divide-[#EFE7DF] border-t border-b border-[#EFE7DF]">
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#1F181A]">Dec 4 · 7:45 AM · Fasting</p>
                          <p className="text-xs text-[#5C5053]">
                            Slept 7.5 hours, morning walk scheduled
                          </p>
                        </div>
                        <span className="font-mono-data font-semibold text-[#1F181A] tabular-nums whitespace-nowrap">
                          106 mg/dL
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#1F181A]">
                            Dec 3 · 7:50 PM · 2 hrs Post-Meal
                          </p>
                          <p className="text-xs text-[#5C5053]">
                            Lentil soup, brown rice, roasted vegetables
                          </p>
                        </div>
                        <span className="font-mono-data font-semibold text-[#B45309] tabular-nums whitespace-nowrap">
                          146 mg/dL · Monitor
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#1F181A]">Dec 3 · 7:30 AM · Fasting</p>
                          <p className="text-xs text-[#5C5053]">Imported via Glucometer CSV</p>
                        </div>
                        <span className="font-mono-data font-semibold text-[#1F181A] tabular-nums whitespace-nowrap">
                          112 mg/dL
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="pt-6 space-y-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[#5C5053]">Latest Resting Reading</p>
                        <div className="flex items-baseline gap-2 mt-1">
                          <span className="font-mono-data text-3xl font-semibold text-[#1F181A] tabular-nums">
                            118/76
                          </span>
                          <span className="text-sm text-[#5C5053]">mmHg · 68 bpm</span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D]">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Nominal range (&lt;120/80)
                      </span>
                    </div>

                    <div className="divide-y divide-[#EFE7DF] border-t border-b border-[#EFE7DF]">
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#1F181A]">Dec 4 · 8:00 AM · Resting</p>
                          <p className="text-xs text-[#5C5053]">Seated reading after morning walk</p>
                        </div>
                        <span className="font-mono-data font-semibold text-[#1F181A] tabular-nums whitespace-nowrap">
                          118/76 mmHg
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#1F181A]">Dec 2 · 8:10 AM · Wearable</p>
                          <p className="text-xs text-[#5C5053]">Home cuff morning check</p>
                        </div>
                        <span className="font-mono-data font-semibold text-[#1F181A] tabular-nums whitespace-nowrap">
                          124/80 mmHg
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#1F181A]">Nov 29 · 8:15 AM · Resting</p>
                          <p className="text-xs text-[#5C5053]">Slightly elevated after poor sleep</p>
                        </div>
                        <span className="font-mono-data font-semibold text-[#B45309] tabular-nums whitespace-nowrap">
                          128/82 mmHg · Monitor
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-[#5C5053]">
                    <Lock className="w-3.5 h-3.5 text-[#6E2B42]" aria-hidden="true" />
                    End-to-end encrypted · You control sharing per reading
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnterPortal('biometrics')}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6E2B42] hover:text-[#562033] cursor-pointer whitespace-nowrap"
                  >
                    Try logging or uploading CSV
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Featured Culturally Competent Providers */}
        <section id="providers" className="py-16 lg:py-20 bg-[#F4EDE6]">
          <div className="max-w-[1320px] mx-auto px-6 lg:px-10">
            <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold text-[#9E4535] mb-2">Verified clinicians</p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1F181A] balance-text">
                  Meet providers who understand your lived context.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onEnterPortal('providers')}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-[#1F181A] bg-[#FFFCF9] border border-[#DFD2C6] hover:border-[#6E2B42] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Browse all providers
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredProviders.map((provider) => (
                <article
                  key={provider.id}
                  className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start gap-4 mb-4">
                      <img
                        src={provider.avatarUrl}
                        alt={`Portrait of ${provider.name}, ${provider.specialty}`}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-xl object-cover border border-[#E4D9CF] shrink-0 bg-[#ECE2D7]"
                      />
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-[#1F181A] truncate">
                          {provider.name}
                        </h3>
                        <p className="text-sm text-[#5C5053]">
                          {provider.specialty} · {provider.credentials}
                        </p>
                        <p className="text-xs text-[#5C5053] mt-1 tabular-nums">
                          {provider.rating.toFixed(1)} rating ({provider.reviewCount} reviews) ·{' '}
                          {provider.location}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs font-medium text-[#6E2B42] mb-3">
                      {provider.culturalBackgrounds.join(', ')} · Speaks{' '}
                      {provider.languages.join(', ')}
                    </p>

                    <p className="text-sm text-[#5C5053] leading-relaxed mb-5">
                      “{provider.bio}”
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#EFE7DF] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#5C5053]">
                      Next:{' '}
                      <strong className="text-[#1F181A] font-medium">
                        {provider.nextAvailable}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onBookWithProvider(provider)}
                      className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Book Visit
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Attributable Patient Stories + Warm Espresso-Plum Conversion Band */}
        <section id="stories" className="py-16 lg:py-20 bg-[#FFFCF9] border-t border-[#E4D9CF]">
          <div className="max-w-[1320px] mx-auto px-6 lg:px-10">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-semibold text-[#9E4535] mb-2">Patient outcomes</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1F181A] balance-text">
                Real care, measured in daily peace of mind.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
              <blockquote className="bg-[#F4EDE6] border border-[#E4D9CF] rounded-xl p-6 flex flex-col justify-between">
                <p className="text-sm sm:text-base text-[#1F181A] leading-relaxed mb-6">
                  “Previous clinics handed me generic diet sheets that ignored how my family eats.
                  With Dr. Sharma reviewing my post-meal glucose logs weekly, my A1C dropped from
                  7.4% to 6.4% in four months while keeping traditional dinners on the table.”
                </p>
                <footer className="text-xs text-[#5C5053]">
                  <strong className="text-sm font-semibold text-[#1F181A] block">
                    Meera Krishnan
                  </strong>
                  Type 2 Diabetes Care · Patient since 2025
                </footer>
              </blockquote>

              <blockquote className="bg-[#F4EDE6] border border-[#E4D9CF] rounded-xl p-6 flex flex-col justify-between">
                <p className="text-sm sm:text-base text-[#1F181A] leading-relaxed mb-6">
                  “Being able to message Dr. Ramirez in Spanish with my father’s morning blood
                  pressure cuff readings saved us three urgent-care trips. When a reading spiked, we
                  hopped on a 15-minute video check-in the very next morning.”
                </p>
                <footer className="text-xs text-[#5C5053]">
                  <strong className="text-sm font-semibold text-[#1F181A] block">
                    Carlos &amp; Mateo Delgado
                  </strong>
                  Family Caregiver &amp; Cardiology Patient · Austin, TX
                </footer>
              </blockquote>

              <blockquote className="bg-[#F4EDE6] border border-[#E4D9CF] rounded-xl p-6 flex flex-col justify-between">
                <p className="text-sm sm:text-base text-[#1F181A] leading-relaxed mb-6">
                  “For the first time, I did not have to spend half my mental health session
                  explaining cultural family dynamics. Having live captions and large-text mode made
                  every check-in effortless for my mother too.”
                </p>
                <footer className="text-xs text-[#5C5053]">
                  <strong className="text-sm font-semibold text-[#1F181A] block">
                    Folake Adeyemi
                  </strong>
                  Preventive &amp; Behavioral Care · Atlanta, GA
                </footer>
              </blockquote>
            </div>

            {/* Deep Warm Fig-Plum Closing Conversion Panel */}
            <div
              className="bg-[#2B151E] text-white rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 88% 20%, rgba(196, 99, 77, 0.28), rgba(110, 43, 66, 0.35) 45%, transparent 75%)',
              }}
            >
              <div className="max-w-xl">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white balance-text">
                  Ready for healthcare that truly listens?
                </h2>
                <p className="text-base text-[#E6D6DC] mt-3 leading-relaxed">
                  Explore the patient portal to browse culturally competent providers, test uploading
                  daily glucose and blood pressure logs, or start a telehealth video visit.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => onEnterPortal('overview')}
                  className="px-6 py-3.5 min-h-[46px] text-sm font-semibold text-[#1F181A] bg-[#FFFCF9] hover:bg-[#F4EDE6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Patient Portal
                </button>
                <button
                  type="button"
                  onClick={() => onEnterPortal('messages')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 min-h-[46px] text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-[#F6C4B0]" aria-hidden="true" />
                  Try Messaging &amp; Video
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Accessible Footer */}
      <footer className="bg-[#F4EDE6] border-t border-[#E4D9CF] py-10">
        <div className="max-w-[1320px] mx-auto px-6 lg:px-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <HarmoniaMark className="w-6 h-6" />
            <span className="text-sm font-semibold text-[#1F181A]">Harmonia</span>
            <span className="text-sm text-[#5C5053]">
              · Culturally competent care &amp; biometric continuity
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <button
              type="button"
              onClick={() => setShowA11yBar((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[#6E2B42] font-medium hover:underline cursor-pointer"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
              Accessibility Display Options
            </button>
            <span aria-hidden="true" className="text-[#C7B7AB]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onEnterPortal('records')}
              className="inline-flex items-center gap-1.5 text-[#5C5053] hover:text-[#1F181A] cursor-pointer"
            >
              <HeartPulse className="w-4 h-4" aria-hidden="true" />
              HIPAA Privacy Standards
            </button>
            <span aria-hidden="true" className="text-[#C7B7AB]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onEnterPortal('appointments')}
              className="inline-flex items-center gap-1.5 text-[#5C5053] hover:text-[#1F181A] cursor-pointer"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              Schedule Visit
            </button>
          </div>
        </div>

        {showA11yBar && (
          <div className="max-w-[1320px] mx-auto px-6 lg:px-10 mt-6 pt-6 border-t border-[#E4D9CF] flex flex-wrap items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-medium text-[#1F181A]">Text Size:</span>
              {(['standard', 'large', 'xlarge'] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onUpdateAccessibility({textScale: size})}
                  className={`px-3 py-1 rounded-md border text-xs font-medium cursor-pointer ${
                    accessibility.textScale === size
                      ? 'bg-[#6E2B42] text-white border-[#6E2B42]'
                      : 'bg-[#FFFCF9] text-[#1F181A] border-[#E4D9CF]'
                  }`}
                >
                  {size === 'standard' ? 'Standard' : size === 'large' ? 'Large' : 'Extra Large'}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={accessibility.highContrast}
                onChange={(e) => onUpdateAccessibility({highContrast: e.target.checked})}
                className="w-4 h-4 accent-[#6E2B42]"
              />
              <span className="font-medium text-[#1F181A]">High Contrast Mode</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={accessibility.reduceMotion}
                onChange={(e) => onUpdateAccessibility({reduceMotion: e.target.checked})}
                className="w-4 h-4 accent-[#6E2B42]"
              />
              <span className="font-medium text-[#1F181A]">Reduce Motion</span>
            </label>
          </div>
        )}
      </footer>
    </div>
  );
}
