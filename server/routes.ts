import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSshHostSchema } from "@shared/schema";
import * as sshService from "./ssh-service";

function sanitizeHost(h: any) {
  return {
    ...h,
    password: h.password ? "***" : null,
    privateKey: h.privateKey ? "***" : null,
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // SSH Hosts CRUD
  app.get("/api/hosts", async (_req, res) => {
    try {
      const hosts = await storage.getHosts();
      const sanitized = hosts.map((h) => ({
        ...h,
        password: h.password ? "***" : null,
        privateKey: h.privateKey ? "***" : null,
      }));
      res.json(sanitized);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/hosts", async (req, res) => {
    try {
      const data = insertSshHostSchema.parse(req.body);
      const host = await storage.createHost(data);
      res.json(sanitizeHost(host));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/hosts/:id", async (req, res) => {
    try {
      const updateData = insertSshHostSchema.partial().parse(req.body);
      if (updateData.password === "***") delete updateData.password;
      if (updateData.privateKey === "***") delete updateData.privateKey;
      const host = await storage.updateHost(req.params.id, updateData);
      if (!host) return res.status(404).json({ message: "Host not found" });
      res.json(sanitizeHost(host));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/hosts/:id", async (req, res) => {
    try {
      await storage.deleteHost(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/hosts/:id/default", async (req, res) => {
    try {
      await storage.setDefaultHost(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/hosts/test", async (req, res) => {
    try {
      const result = await sshService.testConnection(req.body);
      res.json(result);
    } catch (error: any) {
      res.json({ success: false, message: error.message });
    }
  });

  // Docker Stats
  app.get("/api/stats", async (_req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.json(null);
      const stats = await sshService.getHostStats(host);
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Docker Containers
  app.get("/api/containers", async (_req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.json([]);
      const containers = await sshService.getContainers(host);
      res.json(containers);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/containers/:id/:action", async (req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.status(400).json({ message: "No host configured" });
      await sshService.containerAction(host, req.params.id, req.params.action);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/containers/:id/logs", async (req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.status(400).json({ message: "No host configured" });
      const logs = await sshService.getContainerLogs(host, req.params.id);
      res.json({ logs });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Docker Images
  app.get("/api/images", async (_req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.json([]);
      const images = await sshService.getImages(host);
      res.json(images);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/images/pull", async (req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.status(400).json({ message: "No host configured" });
      await sshService.pullImage(host, req.body.image);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/images/:id", async (req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.status(400).json({ message: "No host configured" });
      await sshService.removeImage(host, req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Docker Volumes
  app.get("/api/volumes", async (_req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.json([]);
      const volumes = await sshService.getVolumes(host);
      res.json(volumes);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/volumes/:name", async (req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.status(400).json({ message: "No host configured" });
      await sshService.removeVolume(host, req.params.name);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Docker Networks
  app.get("/api/networks", async (_req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.json([]);
      const networks = await sshService.getNetworks(host);
      res.json(networks);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/networks/:id", async (req, res) => {
    try {
      const host = await storage.getDefaultHost();
      if (!host) return res.status(400).json({ message: "No host configured" });
      await sshService.removeNetwork(host, req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  return httpServer;
}
