import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Network,
  Trash2,
  Search,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { DockerNetwork } from "@shared/schema";

export default function Networks() {
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const { data: networks, isLoading, refetch } = useQuery<DockerNetwork[]>({
    queryKey: ["/api/networks"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/networks/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Network removed" });
      queryClient.invalidateQueries({ queryKey: ["/api/networks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const filtered = networks?.filter((n) =>
    n.name.toLowerCase().includes(search.toLowerCase()) ||
    n.driver.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-networks-title">
            Networks
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your Docker networks
          </p>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => refetch()}
          data-testid="button-refresh-networks"
        >
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search networks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-networks"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filtered && filtered.length > 0 ? (
            <div className="divide-y divide-border">
              {filtered.map((network) => {
                const isSystem = ["bridge", "host", "none"].includes(network.name);
                return (
                  <div
                    key={network.id}
                    className="flex items-center justify-between gap-4 p-4 hover-elevate"
                    data-testid={`network-item-${network.id}`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Network className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium truncate">{network.name}</p>
                          {isSystem && (
                            <Badge variant="outline" className="text-xs">system</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                          <Badge variant="secondary" className="text-xs">{network.driver}</Badge>
                          <span className="text-xs text-muted-foreground">{network.scope}</span>
                          <span className="text-xs text-muted-foreground font-mono">
                            {network.id.substring(0, 12)}
                          </span>
                        </div>
                      </div>
                    </div>
                    {!isSystem && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteMutation.mutate(network.id)}
                        disabled={deleteMutation.isPending}
                        data-testid={`button-delete-network-${network.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center">
              <Network className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium">No networks found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {search ? "Try adjusting your search" : "No Docker networks on this host"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
