import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const sshHosts = pgTable("ssh_hosts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  hostname: text("hostname").notNull(),
  port: integer("port").notNull().default(22),
  username: text("username").notNull(),
  authMethod: text("auth_method").notNull().default("password"),
  password: text("password"),
  privateKey: text("private_key"),
  isDefault: boolean("is_default").default(false),
});

export const insertSshHostSchema = createInsertSchema(sshHosts).omit({ id: true });

export type InsertSshHost = z.infer<typeof insertSshHostSchema>;
export type SshHost = typeof sshHosts.$inferSelect;

export interface DockerContainer {
  id: string;
  name: string;
  image: string;
  status: string;
  state: "running" | "exited" | "paused" | "restarting" | "created" | "dead" | "removing";
  ports: string;
  created: string;
  size: string;
  networks: string;
  mounts: string;
}

export interface DockerImage {
  id: string;
  repository: string;
  tag: string;
  size: string;
  created: string;
}

export interface DockerVolume {
  name: string;
  driver: string;
  mountpoint: string;
  scope: string;
}

export interface DockerNetwork {
  id: string;
  name: string;
  driver: string;
  scope: string;
  ipam: string;
}

export interface HostStats {
  containersRunning: number;
  containersStopped: number;
  containersPaused: number;
  containersTotal: number;
  imagesTotal: number;
  volumesTotal: number;
  networksTotal: number;
  dockerVersion: string;
  cpuUsage: string;
  memoryUsage: string;
  diskUsage: string;
}
