import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Server,
  Plus,
  Trash2,
  Pencil,
  Star,
  Wifi,
  WifiOff,
  Key,
  Lock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { SshHost } from "@shared/schema";

interface HostFormData {
  name: string;
  hostname: string;
  port: number;
  username: string;
  authMethod: string;
  password: string;
  privateKey: string;
}

const defaultFormData: HostFormData = {
  name: "",
  hostname: "",
  port: 22,
  username: "root",
  authMethod: "password",
  password: "",
  privateKey: "",
};

export default function Hosts({ initialShowDialog }: { initialShowDialog?: boolean }) {
  const [dialogOpen, setDialogOpen] = useState(initialShowDialog || false);
  const [editingHost, setEditingHost] = useState<SshHost | null>(null);
  const [deleteHost, setDeleteHost] = useState<SshHost | null>(null);
  const [formData, setFormData] = useState<HostFormData>(defaultFormData);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const { toast } = useToast();

  const { data: hosts, isLoading } = useQuery<SshHost[]>({
    queryKey: ["/api/hosts"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: HostFormData) => {
      await apiRequest("POST", "/api/hosts", data);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Host added" });
      closeDialog();
      queryClient.invalidateQueries({ queryKey: ["/api/hosts"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: HostFormData }) => {
      await apiRequest("PATCH", `/api/hosts/${id}`, data);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Host updated" });
      closeDialog();
      queryClient.invalidateQueries({ queryKey: ["/api/hosts"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/hosts/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Host removed" });
      setDeleteHost(null);
      queryClient.invalidateQueries({ queryKey: ["/api/hosts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/hosts/${id}/default`);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Default host updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/hosts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/containers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      queryClient.invalidateQueries({ queryKey: ["/api/volumes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/networks"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  function openEdit(host: SshHost) {
    setEditingHost(host);
    setFormData({
      name: host.name,
      hostname: host.hostname,
      port: host.port,
      username: host.username,
      authMethod: host.authMethod,
      password: host.password || "",
      privateKey: host.privateKey || "",
    });
    setTestResult(null);
    setDialogOpen(true);
  }

  function openAdd() {
    setEditingHost(null);
    setFormData(defaultFormData);
    setTestResult(null);
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingHost(null);
    setFormData(defaultFormData);
    setTestResult(null);
  }

  async function testConnection() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await apiRequest("POST", "/api/hosts/test", formData);
      const data = await res.json();
      setTestResult(data);
    } catch (error: any) {
      setTestResult({ success: false, message: error.message });
    }
    setTesting(false);
  }

  function handleSave() {
    if (editingHost) {
      updateMutation.mutate({ id: editingHost.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-hosts-title">
            SSH Hosts
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your remote Docker hosts
          </p>
        </div>
        <Button onClick={openAdd} data-testid="button-add-host">
          <Plus className="w-4 h-4 mr-2" />
          Add Host
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : hosts && hosts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hosts.map((host) => (
            <Card key={host.id} data-testid={`host-card-${host.id}`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 shrink-0 mt-0.5">
                      <Server className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-semibold truncate">{host.name}</h3>
                        {host.isDefault && (
                          <Badge variant="default" className="text-xs">
                            <Star className="w-3 h-3 mr-1" />
                            Default
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 font-mono truncate">
                        {host.username}@{host.hostname}:{host.port}
                      </p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <Badge variant="secondary" className="text-xs">
                          {host.authMethod === "password" ? (
                            <><Lock className="w-3 h-3 mr-1" /> Password</>
                          ) : (
                            <><Key className="w-3 h-3 mr-1" /> SSH Key</>
                          )}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 mt-4 pt-3 border-t">
                  {!host.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDefaultMutation.mutate(host.id)}
                      data-testid={`button-set-default-${host.id}`}
                    >
                      <Star className="w-3.5 h-3.5 mr-1.5" />
                      Set Default
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(host)}
                    data-testid={`button-edit-${host.id}`}
                  >
                    <Pencil className="w-3.5 h-3.5 mr-1.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={() => setDeleteHost(host)}
                    data-testid={`button-delete-${host.id}`}
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <Server className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-1">No SSH Hosts</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add your first SSH host to start managing Docker containers remotely
            </p>
            <Button onClick={openAdd} data-testid="button-add-first-host-empty">
              <Plus className="w-4 h-4 mr-2" />
              Add SSH Host
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={closeDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingHost ? "Edit SSH Host" : "Add SSH Host"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="host-name">Display Name</Label>
              <Input
                id="host-name"
                placeholder="My Proxmox Server"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                data-testid="input-host-name"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-2">
                <Label htmlFor="host-hostname">Hostname / IP</Label>
                <Input
                  id="host-hostname"
                  placeholder="192.168.1.100"
                  value={formData.hostname}
                  onChange={(e) => setFormData({ ...formData, hostname: e.target.value })}
                  data-testid="input-host-hostname"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="host-port">Port</Label>
                <Input
                  id="host-port"
                  type="number"
                  value={formData.port}
                  onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) || 22 })}
                  data-testid="input-host-port"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="host-username">Username</Label>
              <Input
                id="host-username"
                placeholder="root"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                data-testid="input-host-username"
              />
            </div>
            <div className="space-y-2">
              <Label>Authentication Method</Label>
              <Select
                value={formData.authMethod}
                onValueChange={(v) => setFormData({ ...formData, authMethod: v })}
              >
                <SelectTrigger data-testid="select-auth-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="password">Password</SelectItem>
                  <SelectItem value="privateKey">SSH Private Key</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {formData.authMethod === "password" ? (
              <div className="space-y-2">
                <Label htmlFor="host-password">Password</Label>
                <Input
                  id="host-password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  data-testid="input-host-password"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="host-privatekey">Private Key (PEM)</Label>
                <Textarea
                  id="host-privatekey"
                  placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                  rows={4}
                  value={formData.privateKey}
                  onChange={(e) => setFormData({ ...formData, privateKey: e.target.value })}
                  className="font-mono text-xs"
                  data-testid="input-host-privatekey"
                />
              </div>
            )}
            {testResult && (
              <div
                className={`p-3 rounded-md text-sm ${
                  testResult.success
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-destructive/10 text-destructive"
                }`}
                data-testid="text-test-result"
              >
                <div className="flex items-center gap-2">
                  {testResult.success ? (
                    <Wifi className="w-4 h-4 shrink-0" />
                  ) : (
                    <WifiOff className="w-4 h-4 shrink-0" />
                  )}
                  {testResult.message}
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={testConnection}
              disabled={testing || !formData.hostname || !formData.username}
              data-testid="button-test-connection"
            >
              {testing ? "Testing..." : "Test Connection"}
            </Button>
            <Button
              onClick={handleSave}
              disabled={!formData.name || !formData.hostname || !formData.username || createMutation.isPending || updateMutation.isPending}
              data-testid="button-save-host"
            >
              {createMutation.isPending || updateMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteHost} onOpenChange={() => setDeleteHost(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Host</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteHost?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteHost && deleteMutation.mutate(deleteHost.id)}
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
