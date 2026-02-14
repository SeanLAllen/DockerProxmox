import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Image,
  Trash2,
  Search,
  RefreshCw,
  Download,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { DockerImage } from "@shared/schema";

export default function Images() {
  const [search, setSearch] = useState("");
  const [pullDialogOpen, setPullDialogOpen] = useState(false);
  const [pullImage, setPullImage] = useState("");
  const { toast } = useToast();

  const { data: images, isLoading, refetch } = useQuery<DockerImage[]>({
    queryKey: ["/api/images"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/images/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Image removed" });
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const pullMutation = useMutation({
    mutationFn: async (imageName: string) => {
      await apiRequest("POST", "/api/images/pull", { image: imageName });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Image pulled successfully" });
      setPullDialogOpen(false);
      setPullImage("");
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const filtered = images?.filter((img) =>
    img.repository.toLowerCase().includes(search.toLowerCase()) ||
    img.tag.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-images-title">
            Images
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your Docker images
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="default"
            onClick={() => setPullDialogOpen(true)}
            data-testid="button-pull-image"
          >
            <Download className="w-4 h-4 mr-2" />
            Pull Image
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => refetch()}
            data-testid="button-refresh-images"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search images..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-images"
        />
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
              {filtered.map((image) => (
                <div
                  key={image.id}
                  className="flex items-center justify-between gap-4 p-4 hover-elevate"
                  data-testid={`image-item-${image.id}`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Image className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium truncate">
                          {image.repository}
                        </p>
                        <Badge variant="secondary" className="text-xs">
                          {image.tag}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        <span className="text-xs text-muted-foreground">
                          {image.size}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {image.created}
                        </span>
                        <span className="text-xs text-muted-foreground font-mono">
                          {image.id.substring(0, 12)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(image.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-image-${image.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center">
              <Image className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium">No images found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {search ? "Try adjusting your search" : "Pull an image to get started"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={pullDialogOpen} onOpenChange={setPullDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pull Docker Image</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="pull-image-name">Image Name</Label>
              <Input
                id="pull-image-name"
                placeholder="e.g. nginx:latest, ubuntu:22.04"
                value={pullImage}
                onChange={(e) => setPullImage(e.target.value)}
                data-testid="input-pull-image-name"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPullDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => pullMutation.mutate(pullImage)}
              disabled={!pullImage || pullMutation.isPending}
              data-testid="button-confirm-pull"
            >
              {pullMutation.isPending ? "Pulling..." : "Pull"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
