import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import Home from "@/pages/Home";
import Platform from "@/pages/Platform";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import ProfileDataVerification from "@/pages/ProfileDataVerification";
import AppLoginHub from "@/components/AppLoginHub";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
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

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
