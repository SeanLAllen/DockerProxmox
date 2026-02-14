# DockerProxmox - Docker Management GUI for Homelab

## Overview
DockerProxmox is a web-based Docker management interface designed for homelab environments. It connects to remote Docker hosts via SSH to manage containers, images, volumes, and networks - similar to Docker Desktop but accessible from any browser on your local network.

## Recent Changes
- 2026-02-14: Initial MVP with SSH host management, container/image/volume/network management, dashboard with stats

## Architecture
- **Frontend**: React + Vite + TanStack Query + Wouter routing + Shadcn UI components
- **Backend**: Express.js with SSH2 library for remote Docker management
- **Database**: PostgreSQL (Drizzle ORM) for SSH host configuration storage
- **SSH**: Uses `ssh2` npm package to connect to remote hosts and execute Docker commands

## Key Files
- `shared/schema.ts` - Data models (SSH hosts table + Docker entity interfaces)
- `server/ssh-service.ts` - SSH connection and Docker command execution
- `server/storage.ts` - Database CRUD for SSH hosts
- `server/routes.ts` - API endpoints
- `client/src/pages/` - Dashboard, Containers, Images, Volumes, Networks, Hosts pages
- `client/src/components/app-sidebar.tsx` - Navigation sidebar

## API Routes
- `GET/POST /api/hosts` - List/create SSH hosts
- `PATCH/DELETE /api/hosts/:id` - Update/delete SSH host
- `POST /api/hosts/:id/default` - Set default host
- `POST /api/hosts/test` - Test SSH connection
- `GET /api/stats` - Docker host statistics
- `GET /api/containers` - List containers
- `POST /api/containers/:id/:action` - Container actions (start/stop/restart/pause/unpause/remove)
- `GET /api/containers/:id/logs` - Container logs
- `GET /api/images` - List images
- `POST /api/images/pull` - Pull image
- `DELETE /api/images/:id` - Remove image
- `GET /api/volumes` - List volumes
- `DELETE /api/volumes/:name` - Remove volume
- `GET /api/networks` - List networks
- `DELETE /api/networks/:id` - Remove network

## User Preferences
- Dark theme by default (homelab aesthetic)
- Inter font for UI, JetBrains Mono for code/terminal
- Designed for private intranet use, not public internet
