import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import {
  Heart,
  Users,
  Calendar,
  MessageSquare,
  FileText,
  Menu,
  X,
  BarChart3,
  Settings,
  LogOut,
  ChevronDown,
} from "lucide-react";
import harmoniaLogo from "/src/assets/harmonia-logo.svg";

export default function Navigation() {
  const { user, isAuthenticated } = useAuth();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    window.location.href = "/api/auth/logout";
  };

  // "Home" intentionally NOT included — the logo is the home affordance.
  // Removing it eliminates the overlap with the logo the user reported.
  const patientNavItems = [
    { href: "/providers", icon: Users, label: "Find Providers" },
    { href: "/health-journal", icon: Heart, label: "Health Journal" },
    { href: "/appointments", icon: Calendar, label: "Appointments" },
    { href: "/messages", icon: MessageSquare, label: "Messages" },
    { href: "/medical-records", icon: FileText, label: "Records" },
  ];

  const providerNavItems = [
    { href: "/provider-dashboard", icon: BarChart3, label: "Dashboard" },
    { href: "/appointments", icon: Calendar, label: "Appointments" },
    { href: "/messages", icon: MessageSquare, label: "Messages" },
  ];

  const adminNavItems = [
    { href: "/admin", icon: Settings, label: "Admin Panel" },
  ];

  const getNavItems = () => {
    if (user?.role === "provider") return providerNavItems;
    if (user?.role === "admin") return adminNavItems;
    return patientNavItems;
  };

  const navItems = getNavItems();

  if (!isAuthenticated) return null;

  return (
    <>
      {/* Desktop Navigation — frosted-glass bar with refined spacing */}
      <nav className="glass sticky top-0 z-50 border-b border-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-[68px]">
            {/* Logo (also the home affordance) */}
            <Link href="/">
              <a className="flex items-center gap-2.5 group">
                <div className="relative">
                  <div className="absolute inset-0 bg-golden/30 blur-md rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                  <img
                    src={harmoniaLogo}
                    alt="Harmonia Logo"
                    className="h-9 w-9 rounded-full object-cover ring-2 ring-white shadow-soft relative"
                  />
                </div>
                <span className="text-[17px] font-bold text-golden-dark tracking-tight">
                  Harmonia
                </span>
              </a>
            </Link>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link key={item.href} href={item.href}>
                    <a
                      className={`group flex items-center gap-2 px-3.5 py-2 rounded-full text-[14px] font-medium transition-all duration-200 ${
                        isActive
                          ? "bg-golden text-white shadow-warm"
                          : "text-warm-brown/80 hover:text-golden-dark hover:bg-cream/60"
                      }`}
                    >
                      <item.icon
                        className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                          isActive ? "" : ""
                        }`}
                      />
                      <span>{item.label}</span>
                    </a>
                  </Link>
                );
              })}

              {/* User chip + logout */}
              <div className="flex items-center gap-2 pl-3 ml-2 border-l border-cream/80">
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <div className="w-9 h-9 bg-golden-gradient rounded-full flex items-center justify-center shadow-warm text-white">
                      <span className="text-sm font-semibold tracking-tight">
                        {user?.firstName?.[0] || "U"}
                      </span>
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-vitality rounded-full ring-2 ring-white" />
                  </div>
                  <div className="hidden lg:block">
                    <div className="text-[13px] font-semibold text-warm-brown leading-tight">
                      {user?.firstName} {user?.lastName}
                    </div>
                    <div className="text-[11px] text-warm-brown/60 capitalize leading-tight">
                      {user?.role}
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="text-warm-brown/70 hover:text-warm-orange hover:bg-cream/60 rounded-full"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden w-10 h-10 rounded-full flex items-center justify-center text-warm-brown hover:bg-cream/60 transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu — slide-down sheet */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-warm-brown/20 backdrop-blur-sm animate-fade-in"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="absolute top-[68px] left-0 right-0 bg-white shadow-warm-lg animate-slide-up border-b border-cream">
            <div className="p-4 space-y-1">
              {navItems.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link key={item.href} href={item.href}>
                    <a
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-[15px] font-medium transition-all ${
                        isActive
                          ? "bg-golden text-white shadow-warm"
                          : "text-warm-brown hover:bg-cream/60"
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      {item.label}
                    </a>
                  </Link>
                );
              })}

              <div className="pt-4 mt-3 border-t border-cream/80">
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="w-10 h-10 bg-golden-gradient rounded-full flex items-center justify-center shadow-warm text-white">
                    <span className="text-sm font-semibold">
                      {user?.firstName?.[0] || "U"}
                    </span>
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-warm-brown">
                      {user?.firstName} {user?.lastName}
                    </div>
                    <div className="text-[12px] text-warm-brown/60 capitalize">
                      {user?.role}
                    </div>
                  </div>
                </div>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  className="w-full mt-2 border-cream text-warm-brown hover:bg-cream/60 rounded-2xl"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign out
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
