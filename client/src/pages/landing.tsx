import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { LandingPage as UiLanding } from "@/components/LandingPage";
import type {
  AccessibilitySettings,
  PortalTab,
  Provider as UiProvider,
} from "@/types/harmonia";
import { adaptProvider } from "@/lib/adapters";

// Public marketing landing — replaces the old landing.tsx with the
// AI Studio design. Lets unauthenticated visitors see the product.
export default function Landing() {
  const [, setLocation] = useLocation();

  const [accessibility, setAccessibility] = useState<AccessibilitySettings>({
    textScale: "standard",
    highContrast: false,
    reduceMotion: false,
    preferredLanguage: "English",
  });
  const updateAccessibility = (next: Partial<AccessibilitySettings>) =>
    setAccessibility((prev) => ({ ...prev, ...next }));

  const { data: providerRows = [] } = useQuery({
    queryKey: ["/api/providers/search"],
    queryFn: async () => {
      const res = await fetch("/api/providers/search", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const uiProviders: UiProvider[] = (providerRows as any[]).map((p) =>
    adaptProvider(p, false)
  );

  const handleEnterPortal = (tab?: PortalTab, providerId?: string) => {
    // Route to login; tab can be remembered later via redirect param.
    setLocation(providerId ? `/login?return=/messages?with=${providerId}` : "/login");
    void tab;
  };

  const handleBookWithProvider = (provider: UiProvider) => {
    setLocation(`/login?return=/appointments?provider=${provider.id}`);
  };

  return (
    <UiLanding
      providers={uiProviders}
      accessibility={accessibility}
      onUpdateAccessibility={updateAccessibility}
      onEnterPortal={handleEnterPortal}
      onBookWithProvider={handleBookWithProvider}
    />
  );
}
