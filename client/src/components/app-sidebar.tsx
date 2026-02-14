import { useLocation, Link } from "wouter";
import {
  LayoutDashboard,
  Container,
  Image,
  HardDrive,
  Network,
  Server,
  Plus,
  Settings,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import type { SshHost, HostStats } from "@shared/schema";

const navItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Containers", url: "/containers", icon: Container },
  { title: "Images", url: "/images", icon: Image },
  { title: "Volumes", url: "/volumes", icon: HardDrive },
  { title: "Networks", url: "/networks", icon: Network },
];

export function AppSidebar({ onAddHost }: { onAddHost: () => void }) {
  const [location] = useLocation();

  const { data: hosts } = useQuery<SshHost[]>({
    queryKey: ["/api/hosts"],
  });

  const { data: stats } = useQuery<HostStats>({
    queryKey: ["/api/stats"],
    refetchInterval: 10000,
  });

  const activeHost = hosts?.find((h) => h.isDefault) || hosts?.[0];

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary">
            <Container className="w-4 h-4 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight" data-testid="text-app-name">
              DockerProxmox
            </span>
            <span className="text-xs text-muted-foreground">Homelab Manager</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Host</SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="px-2 pb-2">
              {activeHost ? (
                <Link href="/hosts">
                  <div className="flex items-center gap-2 p-2 rounded-md hover-elevate cursor-pointer" data-testid="link-active-host">
                    <Server className="w-4 h-4 text-muted-foreground" />
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="text-sm font-medium truncate">{activeHost.name}</span>
                      <span className="text-xs text-muted-foreground truncate">
                        {activeHost.hostname}:{activeHost.port}
                      </span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {stats?.dockerVersion || "..."}
                    </Badge>
                  </div>
                </Link>
              ) : (
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={onAddHost}
                  data-testid="button-add-first-host"
                >
                  <Plus className="w-4 h-4" />
                  Add SSH Host
                </Button>
              )}
            </div>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = location === item.url ||
                  (item.url !== "/" && location.startsWith(item.url));
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                    >
                      <Link href={item.url}>
                        <item.icon className="w-4 h-4" />
                        <span>{item.title}</span>
                        {item.title === "Containers" && stats && (
                          <Badge variant="secondary" className="ml-auto text-xs">
                            {stats.containersRunning}/{stats.containersTotal}
                          </Badge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={location === "/hosts"}
                >
                  <Link href="/hosts">
                    <Settings className="w-4 h-4" />
                    <span>SSH Hosts</span>
                    {hosts && (
                      <Badge variant="secondary" className="ml-auto text-xs">
                        {hosts.length}
                      </Badge>
                    )}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>v1.0.0</span>
          <span>Homelab Edition</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
