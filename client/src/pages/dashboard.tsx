import { useQuery } from "@tanstack/react-query";
import {
  Container,
  Image,
  HardDrive,
  Network,
  Play,
  Square,
  Pause,
  Cpu,
  MemoryStick,
  Database,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { HostStats, DockerContainer } from "@shared/schema";

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  testId,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: any;
  testId: string;
}) {
  return (
    <Card data-testid={testId}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {title}
            </span>
            <span className="text-2xl font-bold tabular-nums" data-testid={`${testId}-value`}>
              {value}
            </span>
            {subtitle && (
              <span className="text-xs text-muted-foreground">{subtitle}</span>
            )}
          </div>
          <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10">
            <Icon className="w-5 h-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ContainerStateBadge({ state }: { state: string }) {
  const variants: Record<string, string> = {
    running: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    exited: "bg-red-500/15 text-red-600 dark:text-red-400",
    paused: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    restarting: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    created: "bg-slate-500/15 text-slate-600 dark:text-slate-400",
  };

  return (
    <Badge variant="outline" className={`${variants[state] || variants.created} border-0`}>
      {state}
    </Badge>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<HostStats>({
    queryKey: ["/api/stats"],
    refetchInterval: 10000,
  });

  const { data: containers, isLoading: containersLoading } = useQuery<DockerContainer[]>({
    queryKey: ["/api/containers"],
    refetchInterval: 10000,
  });

  const recentContainers = containers?.slice(0, 8);

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-dashboard-title">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Overview of your Docker environment
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))
        ) : stats ? (
          <>
            <StatCard
              title="Containers"
              value={stats.containersTotal}
              subtitle={`${stats.containersRunning} running`}
              icon={Container}
              testId="stat-containers"
            />
            <StatCard
              title="Images"
              value={stats.imagesTotal}
              icon={Image}
              testId="stat-images"
            />
            <StatCard
              title="Volumes"
              value={stats.volumesTotal}
              icon={HardDrive}
              testId="stat-volumes"
            />
            <StatCard
              title="Networks"
              value={stats.networksTotal}
              icon={Network}
              testId="stat-networks"
            />
          </>
        ) : (
          <Card className="col-span-full">
            <CardContent className="p-8 text-center">
              <Activity className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                No host connected. Add an SSH host to get started.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-md bg-blue-500/10">
                  <Cpu className="w-4 h-4 text-blue-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">CPU Usage</p>
                  <p className="text-lg font-semibold tabular-nums" data-testid="text-cpu-usage">
                    {stats.cpuUsage || "N/A"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-md bg-purple-500/10">
                  <MemoryStick className="w-4 h-4 text-purple-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Memory Usage</p>
                  <p className="text-lg font-semibold tabular-nums" data-testid="text-memory-usage">
                    {stats.memoryUsage || "N/A"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-md bg-amber-500/10">
                  <Database className="w-4 h-4 text-amber-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Disk Usage</p>
                  <p className="text-lg font-semibold tabular-nums" data-testid="text-disk-usage">
                    {stats.diskUsage || "N/A"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="text-sm font-medium">Container Status</CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            {statsLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : stats ? (
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Play className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm text-muted-foreground">Running</span>
                  <span className="text-sm font-semibold">{stats.containersRunning}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Square className="w-4 h-4 text-red-500" />
                  <span className="text-sm text-muted-foreground">Stopped</span>
                  <span className="text-sm font-semibold">{stats.containersStopped}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Pause className="w-4 h-4 text-amber-500" />
                  <span className="text-sm text-muted-foreground">Paused</span>
                  <span className="text-sm font-semibold">{stats.containersPaused}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No data available</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="text-sm font-medium">Docker Version</CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            {statsLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : stats?.dockerVersion ? (
              <div className="flex items-center gap-2">
                <Badge variant="outline">{stats.dockerVersion}</Badge>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Not connected</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <CardTitle className="text-sm font-medium">Recent Containers</CardTitle>
          <Badge variant="secondary" className="text-xs">
            {containers?.length || 0} total
          </Badge>
        </CardHeader>
        <CardContent className="pb-4">
          {containersLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : recentContainers && recentContainers.length > 0 ? (
            <div className="space-y-1">
              {recentContainers.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-4 p-2 rounded-md hover-elevate"
                  data-testid={`container-row-${c.id}`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Container className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{c.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{c.image}</p>
                    </div>
                  </div>
                  <ContainerStateBadge state={c.state} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <Container className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No containers found</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
