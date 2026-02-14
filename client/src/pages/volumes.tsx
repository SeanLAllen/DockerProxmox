import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  HardDrive,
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
import type { DockerVolume } from "@shared/schema";

export default function Volumes() {
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const { data: volumes, isLoading, refetch } = useQuery<DockerVolume[]>({
    queryKey: ["/api/volumes"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (name: string) => {
      await apiRequest("DELETE", `/api/volumes/${name}`);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Volume removed" });
      queryClient.invalidateQueries({ queryKey: ["/api/volumes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const filtered = volumes?.filter((v) =>
    v.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-volumes-title">
            Volumes
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your Docker volumes
          </p>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => refetch()}
          data-testid="button-refresh-volumes"
        >
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search volumes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-volumes"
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
              {filtered.map((volume) => (
                <div
                  key={volume.name}
                  className="flex items-center justify-between gap-4 p-4 hover-elevate"
                  data-testid={`volume-item-${volume.name}`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <HardDrive className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{volume.name}</p>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        <Badge variant="secondary" className="text-xs">{volume.driver}</Badge>
                        <span className="text-xs text-muted-foreground truncate">
                          {volume.mountpoint}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(volume.name)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-volume-${volume.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center">
              <HardDrive className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium">No volumes found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {search ? "Try adjusting your search" : "No Docker volumes on this host"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
