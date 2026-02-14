import { type SshHost, type InsertSshHost, sshHosts } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getHosts(): Promise<SshHost[]>;
  getHost(id: string): Promise<SshHost | undefined>;
  getDefaultHost(): Promise<SshHost | undefined>;
  createHost(host: InsertSshHost): Promise<SshHost>;
  updateHost(id: string, host: Partial<InsertSshHost>): Promise<SshHost | undefined>;
  deleteHost(id: string): Promise<void>;
  setDefaultHost(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getHosts(): Promise<SshHost[]> {
    return db.select().from(sshHosts);
  }

  async getHost(id: string): Promise<SshHost | undefined> {
    const [host] = await db.select().from(sshHosts).where(eq(sshHosts.id, id));
    return host;
  }

  async getDefaultHost(): Promise<SshHost | undefined> {
    const [host] = await db.select().from(sshHosts).where(eq(sshHosts.isDefault, true));
    if (host) return host;
    const all = await this.getHosts();
    return all[0];
  }

  async createHost(host: InsertSshHost): Promise<SshHost> {
    const existing = await this.getHosts();
    const isFirst = existing.length === 0;
    const [created] = await db.insert(sshHosts).values({
      ...host,
      isDefault: isFirst ? true : host.isDefault,
    }).returning();
    return created;
  }

  async updateHost(id: string, data: Partial<InsertSshHost>): Promise<SshHost | undefined> {
    const [updated] = await db.update(sshHosts).set(data).where(eq(sshHosts.id, id)).returning();
    return updated;
  }

  async deleteHost(id: string): Promise<void> {
    await db.delete(sshHosts).where(eq(sshHosts.id, id));
  }

  async setDefaultHost(id: string): Promise<void> {
    await db.update(sshHosts).set({ isDefault: false }).where(eq(sshHosts.isDefault, true));
    await db.update(sshHosts).set({ isDefault: true }).where(eq(sshHosts.id, id));
  }
}

export const storage = new DatabaseStorage();
