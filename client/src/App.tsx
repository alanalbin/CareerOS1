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
import {
  consumeGoogleCredentialFromUrl,
  parseGoogleCredential,
  storeGoogleSession,
} from "@/lib/googleAuth";

function StudentRoute() {
  return <Platform role="student" />;
}
function CollegeRoute() {
  return <Platform role="college" />;
}
function RecruiterRoute() {
  return <Platform role="recruiter" />;
}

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
      <Route path="/student" component={StudentRoute} />
      <Route path="/college" component={CollegeRoute} />
      <Route path="/recruiter" component={RecruiterRoute} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function GoogleCredentialListener() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const handleToken = (rawToken: string): boolean => {
      try {
        const user = parseGoogleCredential(rawToken);
        storeGoogleSession(user, rawToken);
        toast.success(`Signed in as ${user.fullName}`);
        window.history.replaceState(null, "", "/student");
        setLocation("/student");
        return true;
      } catch (err: any) {
        toast.error(err?.message || "Google sign-in token could not be verified.");
        return false;
      }
    };

    const consumeHash = () => {
      const user = consumeGoogleCredentialFromUrl();
      if (user) {
        toast.success(`Signed in as ${user.fullName}`);
        setLocation("/student");
      }
    };

    // Expose direct JS bridge for Android Credential Manager (zero reload handoff)
    (window as any).__careerosNativeGoogleLogin = (idToken: string) => {
      return handleToken(String(idToken || "")) ? "ok" : "error";
    };

    consumeHash();
    window.addEventListener("hashchange", consumeHash);
    return () => {
      window.removeEventListener("hashchange", consumeHash);
      if ((window as any).__careerosNativeGoogleLogin) {
        delete (window as any).__careerosNativeGoogleLogin;
      }
    };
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
