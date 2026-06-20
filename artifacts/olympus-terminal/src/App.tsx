import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SettingsProvider } from "@/contexts/settings-context";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Boot from "@/pages/boot";
import Brief from "@/pages/brief";
import GodsList from "@/pages/gods-list";
import GodDetail from "@/pages/god-detail";
import DecreesList from "@/pages/decrees-list";
import DecreeDetail from "@/pages/decree-detail";
import AuditLog from "@/pages/audit-log";
import TerminalPage from "@/pages/terminal";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 2000, retry: 1 },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/boot" component={Boot} />
      <Route path="/brief" component={Brief} />
      <Route path="/gods" component={GodsList} />
      <Route path="/gods/:id" component={GodDetail} />
      <Route path="/decrees" component={DecreesList} />
      <Route path="/decrees/:id" component={DecreeDetail} />
      <Route path="/audit" component={AuditLog} />
      <Route path="/terminal" component={TerminalPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}

export default App;
