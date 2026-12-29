import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import Home from "@/pages/Home";
import Platform from "@/pages/Platform";
import { Redirect, Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import ProfileDataVerification from "@/pages/ProfileDataVerification";
import AppLoginHub from "@/components/AppLoginHub";
import GoogleAppAuth from "@/pages/GoogleAppAuth";
import { parseGoogleCredential, storeGoogleSession } from "@/lib/googleAuth";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/google-app-auth" component={GoogleAppAuth} />
      <Route path="/login" component={AppLoginHub} />
      <Route path="/login/:rest*" component={AppLoginHub} />
      <Route path="/register">{() => <Redirect to="/" />}</Route>
      <Route path="/register/:rest*">{() => <Redirect to="/" />}</Route>
      <Route path="/auth/:rest*">{() => <Redirect to="/" />}</Route>
      <Route path="/student/profile-data" component={ProfileDataVerification} />
      <Route path="/student" component={() => <Platform role="student" />} />
      <Route path="/college" component={() => <Platform role="college" />} />
      <Route path="/recruiter" component={() => <Platform role="recruiter" />} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function GoogleCredentialListener() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const consumeHash = () => {
      if (typeof window === "undefined") return;
      const hash = window.location.hash || "";
      if (!hash.startsWith("#google_credential=")) return;
      try {
        const raw = decodeURIComponent(hash.slice("#google_credential=".length));
        const user = parseGoogleCredential(raw);
        storeGoogleSession(user, raw);
        toast.success(`Signed in as ${user.fullName}`);
        window.history.replaceState(null, "", "/student");
        setLocation("/student");
      } catch {
        toast.error("Google sign-in token could not be verified.");
        window.history.replaceState(null, "", window.location.pathname);
      }
    };

    consumeHash();
    window.addEventListener("hashchange", consumeHash);
    return () => window.removeEventListener("hashchange", consumeHash);
  }, [setLocation]);

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <GoogleCredentialListener />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
