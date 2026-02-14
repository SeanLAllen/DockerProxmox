import { useState } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeProvider } from "@/lib/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import Dashboard from "@/pages/dashboard";
import Containers from "@/pages/containers";
import Images from "@/pages/images";
import Volumes from "@/pages/volumes";
import Networks from "@/pages/networks";
import Hosts from "@/pages/hosts";
import NotFound from "@/pages/not-found";

function Router({ onAddHost }: { onAddHost: () => void }) {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/containers" component={Containers} />
      <Route path="/images" component={Images} />
      <Route path="/volumes" component={Volumes} />
      <Route path="/networks" component={Networks} />
      <Route path="/hosts">
        {() => <Hosts />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [addHostOpen, setAddHostOpen] = useState(false);

  const style = {
    "--sidebar-width": "17rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <SidebarProvider style={style as React.CSSProperties}>
            <div className="flex h-screen w-full">
              <AppSidebar onAddHost={() => setAddHostOpen(true)} />
              <div className="flex flex-col flex-1 min-w-0">
                <header className="flex items-center justify-between gap-2 p-2 border-b sticky top-0 z-50 bg-background">
                  <SidebarTrigger data-testid="button-sidebar-toggle" />
                  <ThemeToggle />
                </header>
                <main className="flex-1 overflow-hidden">
                  <Router onAddHost={() => setAddHostOpen(true)} />
                </main>
              </div>
            </div>
          </SidebarProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
