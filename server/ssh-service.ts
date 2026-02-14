import { Client } from "ssh2";
import type {
  SshHost,
  DockerContainer,
  DockerImage,
  DockerVolume,
  DockerNetwork,
  HostStats,
} from "@shared/schema";

function sanitizeId(input: string): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_\-.:\/]/g, "");
  if (!cleaned || cleaned.length > 256) {
    throw new Error("Invalid identifier");
  }
  return cleaned;
}

function execCommand(host: SshHost, command: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    const timeout = setTimeout(() => {
      conn.end();
      reject(new Error("SSH connection timed out"));
    }, 15000);

    conn.on("ready", () => {
      conn.exec(command, (err, stream) => {
        if (err) {
          clearTimeout(timeout);
          conn.end();
          return reject(err);
        }

        let stdout = "";
        let stderr = "";

        stream.on("data", (data: Buffer) => {
          stdout += data.toString();
        });
        stream.stderr.on("data", (data: Buffer) => {
          stderr += data.toString();
        });
        stream.on("close", () => {
          clearTimeout(timeout);
          conn.end();
          resolve(stdout);
        });
      });
    });

    conn.on("error", (err) => {
      clearTimeout(timeout);
      reject(err);
    });

    const config: any = {
      host: host.hostname,
      port: host.port,
      username: host.username,
      readyTimeout: 10000,
    };

    if (host.authMethod === "privateKey" && host.privateKey) {
      config.privateKey = host.privateKey;
    } else if (host.password) {
      config.password = host.password;
    }

    conn.connect(config);
  });
}

export async function testConnection(host: Partial<SshHost>): Promise<{ success: boolean; message: string }> {
  try {
    const testHost = {
      hostname: host.hostname || "",
      port: host.port || 22,
      username: host.username || "root",
      authMethod: host.authMethod || "password",
      password: host.password || null,
      privateKey: host.privateKey || null,
    } as SshHost;

    const result = await execCommand(testHost, "docker --version");
    return {
      success: true,
      message: `Connected successfully. ${result.trim()}`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || "Connection failed",
    };
  }
}

export async function getContainers(host: SshHost): Promise<DockerContainer[]> {
  try {
    const output = await execCommand(
      host,
      'docker ps -a --format "{{.ID}}\\t{{.Names}}\\t{{.Image}}\\t{{.Status}}\\t{{.State}}\\t{{.Ports}}\\t{{.CreatedAt}}\\t{{.Size}}\\t{{.Networks}}\\t{{.Mounts}}"'
    );

    if (!output.trim()) return [];

    return output.trim().split("\n").map((line) => {
      const [id, name, image, status, state, ports, created, size, networks, mounts] =
        line.split("\t");
      return {
        id: id || "",
        name: name || "",
        image: image || "",
        status: status || "",
        state: (state || "created") as DockerContainer["state"],
        ports: ports || "",
        created: created || "",
        size: size || "",
        networks: networks || "",
        mounts: mounts || "",
      };
    });
  } catch {
    return [];
  }
}

export async function containerAction(
  host: SshHost,
  containerId: string,
  action: string
): Promise<void> {
  const safeId = sanitizeId(containerId);
  const commands: Record<string, string> = {
    start: `docker start ${safeId}`,
    stop: `docker stop ${safeId}`,
    restart: `docker restart ${safeId}`,
    pause: `docker pause ${safeId}`,
    unpause: `docker unpause ${safeId}`,
    remove: `docker rm -f ${safeId}`,
  };

  const cmd = commands[action];
  if (!cmd) throw new Error(`Unknown action: ${action}`);

  await execCommand(host, cmd);
}

export async function getContainerLogs(
  host: SshHost,
  containerId: string
): Promise<string> {
  try {
    const safeId = sanitizeId(containerId);
    return await execCommand(host, `docker logs --tail 200 ${safeId}`);
  } catch {
    return "Unable to fetch logs";
  }
}

export async function getImages(host: SshHost): Promise<DockerImage[]> {
  try {
    const output = await execCommand(
      host,
      'docker images --format "{{.ID}}\\t{{.Repository}}\\t{{.Tag}}\\t{{.Size}}\\t{{.CreatedSince}}"'
    );

    if (!output.trim()) return [];

    return output.trim().split("\n").map((line) => {
      const [id, repository, tag, size, created] = line.split("\t");
      return {
        id: id || "",
        repository: repository || "",
        tag: tag || "",
        size: size || "",
        created: created || "",
      };
    });
  } catch {
    return [];
  }
}

export async function pullImage(host: SshHost, imageName: string): Promise<void> {
  const safeImage = sanitizeId(imageName);
  await execCommand(host, `docker pull ${safeImage}`);
}

export async function removeImage(host: SshHost, imageId: string): Promise<void> {
  const safeId = sanitizeId(imageId);
  await execCommand(host, `docker rmi ${safeId}`);
}

export async function getVolumes(host: SshHost): Promise<DockerVolume[]> {
  try {
    const output = await execCommand(
      host,
      'docker volume ls --format "{{.Name}}\\t{{.Driver}}\\t{{.Mountpoint}}\\t{{.Scope}}"'
    );

    if (!output.trim()) return [];

    return output.trim().split("\n").map((line) => {
      const [name, driver, mountpoint, scope] = line.split("\t");
      return {
        name: name || "",
        driver: driver || "",
        mountpoint: mountpoint || "",
        scope: scope || "",
      };
    });
  } catch {
    return [];
  }
}

export async function removeVolume(host: SshHost, name: string): Promise<void> {
  const safeName = sanitizeId(name);
  await execCommand(host, `docker volume rm ${safeName}`);
}

export async function getNetworks(host: SshHost): Promise<DockerNetwork[]> {
  try {
    const output = await execCommand(
      host,
      'docker network ls --format "{{.ID}}\\t{{.Name}}\\t{{.Driver}}\\t{{.Scope}}"'
    );

    if (!output.trim()) return [];

    return output.trim().split("\n").map((line) => {
      const [id, name, driver, scope] = line.split("\t");
      return {
        id: id || "",
        name: name || "",
        driver: driver || "",
        scope: scope || "",
        ipam: "",
      };
    });
  } catch {
    return [];
  }
}

export async function removeNetwork(host: SshHost, id: string): Promise<void> {
  const safeId = sanitizeId(id);
  await execCommand(host, `docker network rm ${safeId}`);
}

export async function getHostStats(host: SshHost): Promise<HostStats> {
  try {
    const infoOutput = await execCommand(host, "docker info --format '{{.Containers}} {{.ContainersRunning}} {{.ContainersStopped}} {{.ContainersPaused}} {{.Images}} {{.ServerVersion}}'");
    const parts = infoOutput.trim().split(" ");

    let volumeCount = 0;
    let networkCount = 0;
    try {
      const volOut = await execCommand(host, "docker volume ls -q | wc -l");
      volumeCount = parseInt(volOut.trim()) || 0;
      const netOut = await execCommand(host, "docker network ls -q | wc -l");
      networkCount = parseInt(netOut.trim()) || 0;
    } catch {}

    let cpuUsage = "N/A";
    let memoryUsage = "N/A";
    let diskUsage = "N/A";
    try {
      const cpu = await execCommand(host, "top -bn1 | head -3 | tail -1 | awk '{print $2\"%\"}'");
      cpuUsage = cpu.trim() || "N/A";
      const mem = await execCommand(host, "free -h | awk '/Mem:/{printf \"%s / %s\", $3, $2}'");
      memoryUsage = mem.trim() || "N/A";
      const disk = await execCommand(host, "df -h / | awk 'NR==2{printf \"%s / %s (%s)\", $3, $2, $5}'");
      diskUsage = disk.trim() || "N/A";
    } catch {}

    return {
      containersTotal: parseInt(parts[0]) || 0,
      containersRunning: parseInt(parts[1]) || 0,
      containersStopped: parseInt(parts[2]) || 0,
      containersPaused: parseInt(parts[3]) || 0,
      imagesTotal: parseInt(parts[4]) || 0,
      volumesTotal: volumeCount,
      networksTotal: networkCount,
      dockerVersion: parts[5] || "Unknown",
      cpuUsage,
      memoryUsage,
      diskUsage,
    };
  } catch {
    return {
      containersTotal: 0,
      containersRunning: 0,
      containersStopped: 0,
      containersPaused: 0,
      imagesTotal: 0,
      volumesTotal: 0,
      networksTotal: 0,
      dockerVersion: "Not connected",
      cpuUsage: "N/A",
      memoryUsage: "N/A",
      diskUsage: "N/A",
    };
  }
}
