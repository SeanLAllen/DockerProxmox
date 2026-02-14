import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Container,
  Play,
  Square,
  RotateCcw,
  Trash2,
  Pause,
  FileText,
  Search,
  RefreshCw,
  MoreHorizontal,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { DockerContainer } from "@shared/schema";

function ContainerStateBadge({ state }: { state: string }) {
  const variants: Record<string, string> = {
    running: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    exited: "bg-red-500/15 text-red-600 dark:text-red-400",
    paused: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    restarting: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    created: "bg-slate-500/15 text-slate-600 dark:text-slate-400",
    dead: "bg-red-500/15 text-red-600 dark:text-red-400",
  };

  return (
    <Badge variant="outline" className={`${variants[state] || variants.created} border-0`}>
      {state}
    </Badge>
  );
}

export default function Containers() {
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [logsContainerId, setLogsContainerId] = useState<string | null>(null);
  const [logsContainerName, setLogsContainerName] = useState("");
  const { toast } = useToast();

  const { data: containers, isLoading, refetch } = useQuery<DockerContainer[]>({
    queryKey: ["/api/containers"],
    refetchInterval: 10000,
  });

  const { data: logs, isLoading: logsLoading } = useQuery<{ logs: string }>({
    queryKey: ["/api/containers", logsContainerId, "logs"],
    enabled: !!logsContainerId,
  });

  const actionMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: string }) => {
      await apiRequest("POST", `/api/containers/${id}/${action}`);
    },
    onSuccess: (_, { action }) => {
      toast({
        title: "Success",
        description: `Container ${action} successful`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/containers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filtered = containers?.filter((c) => {
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.image.toLowerCase().includes(search.toLowerCase());
    const matchState = stateFilter === "all" || c.state === stateFilter;
    return matchSearch && matchState;
  });

  const runningCount = containers?.filter((c) => c.state === "running").length || 0;
  const stoppedCount = containers?.filter((c) => c.state === "exited").length || 0;

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-containers-title">
            Containers
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your Docker containers
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary">{runningCount} running</Badge>
          <Badge variant="outline">{stoppedCount} stopped</Badge>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => refetch()}
            data-testid="button-refresh-containers"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search containers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-containers"
          />
        </div>
        <Select value={stateFilter} onValueChange={setStateFilter}>
          <SelectTrigger className="w-[140px]" data-testid="select-state-filter">
            <SelectValue placeholder="Filter by state" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All States</SelectItem>
            <SelectItem value="running">Running</SelectItem>
            <SelectItem value="exited">Exited</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="created">Created</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filtered && filtered.length > 0 ? (
            <div className="divide-y divide-border">
              {filtered.map((container) => (
                <div
                  key={container.id}
                  className="flex items-center justify-between gap-4 p-4 hover-elevate"
                  data-testid={`container-item-${container.id}`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${
                      container.state === "running" ? "bg-emerald-500" :
                      container.state === "paused" ? "bg-amber-500" : "bg-red-500"
                    }`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium truncate">{container.name}</p>
                        <ContainerStateBadge state={container.state} />
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        <span className="text-xs text-muted-foreground truncate">{container.image}</span>
                        {container.ports && (
                          <span className="text-xs text-muted-foreground truncate">{container.ports}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {container.state === "running" ? (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => actionMutation.mutate({ id: container.id, action: "stop" })}
                          disabled={actionMutation.isPending}
                          data-testid={`button-stop-${container.id}`}
                        >
                          <Square className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => actionMutation.mutate({ id: container.id, action: "restart" })}
                          disabled={actionMutation.isPending}
                          data-testid={`button-restart-${container.id}`}
                        >
                          <RotateCcw className="w-4 h-4" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => actionMutation.mutate({ id: container.id, action: "start" })}
                        disabled={actionMutation.isPending}
                        data-testid={`button-start-${container.id}`}
                      >
                        <Play className="w-4 h-4" />
                      </Button>
                    )}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" data-testid={`button-more-${container.id}`}>
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setLogsContainerName(container.name);
                            setLogsContainerId(container.id);
                          }}
                          data-testid={`menu-logs-${container.id}`}
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          View Logs
                        </DropdownMenuItem>
                        {container.state === "running" && (
                          <DropdownMenuItem
                            onClick={() => actionMutation.mutate({ id: container.id, action: "pause" })}
                            data-testid={`menu-pause-${container.id}`}
                          >
                            <Pause className="w-4 h-4 mr-2" />
                            Pause
                          </DropdownMenuItem>
                        )}
                        {container.state === "paused" && (
                          <DropdownMenuItem
                            onClick={() => actionMutation.mutate({ id: container.id, action: "unpause" })}
                            data-testid={`menu-unpause-${container.id}`}
                          >
                            <Play className="w-4 h-4 mr-2" />
                            Unpause
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => actionMutation.mutate({ id: container.id, action: "remove" })}
                          data-testid={`menu-remove-${container.id}`}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center">
              <Container className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium">No containers found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {search || stateFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Connect to an SSH host with Docker installed"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!logsContainerId} onOpenChange={() => setLogsContainerId(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Logs: {logsContainerName}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[500px] rounded-md border p-4">
            {logsLoading ? (
              <div className="space-y-1">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </div>
            ) : (
              <pre
                className="text-xs font-mono whitespace-pre-wrap break-all text-muted-foreground"
                data-testid="text-container-logs"
              >
                {logs?.logs || "No logs available"}
              </pre>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
