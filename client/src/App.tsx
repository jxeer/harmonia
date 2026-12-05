import { Switch, Route, useLocation } from "wouter";
import { useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { connectWs, disconnectWs } from "@/lib/ws";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import { PortalShell } from "@/components/portal-shell";
import Onboarding from "@/pages/onboarding";
import ProviderDashboard from "@/pages/provider-dashboard";
import AdminDashboard from "@/pages/admin-dashboard";
import PatientReadings from "@/pages/patient-readings";
import Settings from "@/pages/settings";

function AuthenticatedRoutes() {
  const { user } = useAuth();
  if (!user?.isOnboarded && user?.role !== "provider" && user?.role !== "admin") {
    return <Onboarding />;
  }
  return <PortalShell />;
}

function PublicRoutes() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route component={NotFound} />
    </Switch>
  );
}

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();

  // Open the WebSocket once we know the user is authenticated. The
  // server reads userId from the session cookie on upgrade, so no
  // client-side handshake is required.
  useEffect(() => {
    if (isAuthenticated) {
      connectWs(queryClient);
      return () => disconnectWs();
    }
    return undefined;
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4EDE6]">
        <div className="bg-[#FFFCF9] rounded-3xl p-8 shadow-[0_16px_40px_-12px_rgba(31,24,26,0.18)]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6E2B42] mx-auto" />
          <p className="text-[#5C5053] font-medium mt-4">Loading Harmonia...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <PublicRoutes />;
  }

  return (
    <Switch>
      <Route path="/provider-dashboard" component={ProviderDashboard} />
      <Route path="/provider/patient/:patientId">
        {(params) => <PatientReadings patientId={params.patientId} />}
      </Route>
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/settings" component={Settings} />
      <Route component={AuthenticatedRoutes} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <ErrorBoundary>
          <Router />
        </ErrorBoundary>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
