import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Link } from "wouter";
import { HarmoniaMark } from "./HarmoniaMark";
import { LogOut } from "lucide-react";

// Minimal top bar used by role-specific pages (provider-dashboard,
// admin-dashboard, patient-readings) that don't share the main PortalLayout
// sidebar. Logo on the left, user chip + logout on the right.
export default function Navigation() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    window.location.href = "/api/auth/logout";
  };

  if (!user) return null;

  return (
    <nav className="glass sticky top-0 z-50 border-b border-black/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-[68px]">
          <Link href="/">
            <a className="flex items-center gap-2.5 group">
              <HarmoniaMark className="w-9 h-9" />
              <span className="text-[17px] font-bold text-golden-dark tracking-tight">
                Harmonia
              </span>
            </a>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5">
              <div className="w-9 h-9 bg-golden-gradient rounded-full flex items-center justify-center shadow-warm text-white">
                <span className="text-sm font-semibold tracking-tight">
                  {user.firstName?.[0] || "U"}
                </span>
              </div>
              <div className="hidden md:block">
                <div className="text-[13px] font-semibold text-warm-brown leading-tight">
                  {user.firstName} {user.lastName}
                </div>
                <div className="text-[11px] text-warm-brown/60 capitalize leading-tight">
                  {user.role}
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
      </div>
    </nav>
  );
}
