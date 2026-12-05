import {ReactNode, useState} from 'react';
import {
  Activity,
  Calendar,
  Eye,
  FileText,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Plus,
  Users,
  X,
} from 'lucide-react';
import {AccessibilitySettings, PortalTab} from '../types/harmonia';
import {HarmoniaMark} from './HarmoniaMark';
import {LogOut} from 'lucide-react';

interface PortalLayoutProps {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  onBackToLanding: () => void;
  onOpenLogBiometric: () => void;
  onOpenBookAppointment: () => void;
  unreadMessageCount: number;
  accessibility: AccessibilitySettings;
  onUpdateAccessibility: (next: Partial<AccessibilitySettings>) => void;
  user?: {
    firstName?: string | null;
    lastName?: string | null;
    role?: string;
    email?: string;
  } | null;
  onOpenSettings?: () => void;
  children: ReactNode;
}

const NAV_ITEMS: {id: PortalTab; label: string; icon: typeof LayoutDashboard}[] = [
  {id: 'overview', label: 'Care Overview', icon: LayoutDashboard},
  {id: 'biometrics', label: 'Health Journal', icon: Activity},
  {id: 'providers', label: 'Find Providers', icon: Users},
  {id: 'appointments', label: 'Appointments', icon: Calendar},
  {id: 'messages', label: 'Messages', icon: MessageSquare},
  {id: 'records', label: 'Medical Records', icon: FileText},
];

const TAB_TITLES: Record<PortalTab, {title: string; subtitle: string}> = {
  overview: {
    title: 'Care Overview',
    subtitle: 'Your care team, recent readings, and upcoming visits in one calm view.',
  },
  biometrics: {
    title: 'Health Journal & Biometrics',
    subtitle: 'Log daily blood sugar, blood pressure, and wellness readings or upload CSV exports.',
  },
  providers: {
    title: 'Find Your Provider',
    subtitle: 'Search clinicians by specialty, cultural background, and spoken language.',
  },
  appointments: {
    title: 'Appointments',
    subtitle: 'Manage telehealth video consultations and in-person clinic visits.',
  },
  messages: {
    title: 'Messages & Video Care',
    subtitle: 'Encrypted between-visit communication with your care team.',
  },
  records: {
    title: 'Medical Records',
    subtitle: 'Lab results, culturally adapted care plans, and active prescriptions.',
  },
};

export function PortalLayout({
  activeTab,
  onSelectTab,
  onBackToLanding,
  onOpenLogBiometric,
  onOpenBookAppointment,
  unreadMessageCount,
  accessibility,
  onUpdateAccessibility,
  user,
  onOpenSettings,
  children,
}: PortalLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);

  const currentInfo = TAB_TITLES[activeTab];

  const handleNavClick = (tab: PortalTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FFFCF9] border-r border-[#E4D9CF]">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E4D9CF] shrink-0 bg-[#FFFFFF]">
        <button
          type="button"
          onClick={onBackToLanding}
          className="flex items-center gap-2.5 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42]"
        >
          <HarmoniaMark className="w-7 h-7" />
          <span className="font-display text-lg font-semibold tracking-tight text-[#1F181A]">
            Harmonia
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-2 text-[#5C5053] hover:text-[#1F181A] rounded-lg cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Sidebar Navigation */}
      <nav aria-label="Patient portal navigation" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] ${
                isActive
                  ? 'bg-[#F4E7EB] text-[#562033] font-semibold'
                  : 'text-[#5C5053] hover:bg-[#ECE2D7] hover:text-[#1F181A]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {item.id === 'messages' && unreadMessageCount > 0 && (
                <span className="font-mono-data text-xs font-semibold px-2 py-0.5 rounded-md bg-[#6E2B42] text-white tabular-nums">
                  {unreadMessageCount}
                </span>
              )}
            </button>
          );
        })}

        {/* Accessibility Preferences Toggle */}
        <div className="pt-5 mt-5 border-t border-[#EFE7DF]">
          <button
            type="button"
            onClick={() => setA11yOpen((prev) => !prev)}
            aria-expanded={a11yOpen}
            className="w-full flex items-center justify-between px-3.5 py-2.5 min-h-[44px] rounded-lg text-sm font-medium text-[#5C5053] hover:bg-[#ECE2D7] hover:text-[#1F181A] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Accessibility</span>
            </span>
            <span className="text-xs text-[#6E2B42] font-medium">
              {accessibility.textScale === 'standard'
                ? '100%'
                : accessibility.textScale === 'large'
                  ? '110%'
                  : '120%'}
            </span>
          </button>

          {a11yOpen && (
            <div className="mt-2 mx-1 p-3.5 bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg space-y-3 text-xs">
              <div>
                <p className="font-semibold text-[#1F181A] mb-1.5">Reading Size</p>
                <div className="grid grid-cols-3 gap-1">
                  {(['standard', 'large', 'xlarge'] as const).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => onUpdateAccessibility({textScale: scale})}
                      className={`py-1.5 rounded font-medium cursor-pointer border ${
                        accessibility.textScale === scale
                          ? 'bg-[#6E2B42] text-white border-[#6E2B42]'
                          : 'bg-[#FFFCF9] text-[#5C5053] border-[#E4D9CF] hover:text-[#1F181A]'
                      }`}
                    >
                      {scale === 'standard' ? 'Std' : scale === 'large' ? 'Large' : 'XL'}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-medium text-[#1F181A]">High Contrast</span>
                <input
                  type="checkbox"
                  checked={accessibility.highContrast}
                  onChange={(e) => onUpdateAccessibility({highContrast: e.target.checked})}
                  className="w-4 h-4 accent-[#6E2B42]"
                />
              </label>

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-medium text-[#1F181A]">Reduce Motion</span>
                <input
                  type="checkbox"
                  checked={accessibility.reduceMotion}
                  onChange={(e) => onUpdateAccessibility({reduceMotion: e.target.checked})}
                  className="w-4 h-4 accent-[#6E2B42]"
                />
              </label>
            </div>
          )}
        </div>
      </nav>

      {/* Patient Profile & Sign Out */}
      <div className="p-4 border-t border-[#E4D9CF] space-y-3">
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#ECE2D7] transition-colors text-left cursor-pointer"
        >
          <div className="relative shrink-0">
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-lg bg-[#F4E7EB] text-[#562033] font-semibold text-sm flex items-center justify-center"
            >
              {(user?.firstName?.[0] ?? "U").toUpperCase()}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#3D7B5F] rounded-full ring-2 ring-[#FFFCF9]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#1F181A] truncate">
              {user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.email : "Signed in"}
            </p>
            <p className="text-xs text-[#5C5053] truncate capitalize">
              {user?.role ?? ""}{user?.role ? " · " : ""}View settings
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={onBackToLanding}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 min-h-[40px] text-sm font-semibold text-[#562033] bg-[#F4E7EB] hover:bg-[#ECD9E1] border border-[#E4D9CF] rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4EDE6] text-[#1F181A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1F181A]/45 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Workspace Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E4D9CF] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 text-[#1F181A] hover:bg-[#ECE2D7] rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#5C5053] hidden sm:flex">
                <span>Harmonia Portal</span>
                <span aria-hidden="true">/</span>
                <span className="text-[#1F181A] font-medium">{currentInfo.title}</span>
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-[#1F181A] truncate">
                {currentInfo.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenLogBiometric}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-[#1F181A] bg-[#ECE2D7] hover:bg-[#E2D5C7] border border-[#E4D9CF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42]"
            >
              <Plus className="w-4 h-4 text-[#6E2B42]" aria-hidden="true" />
              Log Reading
            </button>
            <button
              type="button"
              onClick={onOpenBookAppointment}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2B42] focus-visible:ring-offset-1"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Book Visit</span>
              <span className="sm:hidden">Book</span>
            </button>
          </div>
        </header>

        {/* Page Subtitle & Viewport Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1200px] w-full mx-auto">
          <p className="text-sm text-[#5C5053] mb-6">{currentInfo.subtitle}</p>
          {children}
        </main>
      </div>
    </div>
  );
}
