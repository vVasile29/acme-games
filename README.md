# Acme Games

A multi-game party game platform. Generic lobby infrastructure with pluggable game servers.

## Architecture

```
packages/types/                Shared protocol types (lobby ↔ game server)
packages/game-client-interface/  Game plugin interface (React components + state handler)
services/lobby/                Generic lobby server (Socket.IO, room/player management)
services/game-hochstapler/     Hochstapler game server (connects to lobby)
services/game-click-race/      Click Race sample game server (connects to lobby)
clients/shell/                 Main React app (lobby UI + game screen loader)
clients/game-hochstapler/      Hochstapler React screens (npm package consumed by shell)
clients/game-click-race/       Click Race React screens (npm package consumed by shell)
```

## Quick Start

Install dependencies from the repository root first:

```bash
npm install
```

Run each dev server in its own terminal:

```bash
# Terminal 1 — Lobby server
cd services/lobby && npm run dev

# Terminal 2 — Hochstapler game server
cd services/game-hochstapler && npm run dev

# Terminal 3 — Click Race game server
cd services/game-click-race && npm run dev

# Terminal 4 — Client shell
cd clients/shell && npm run dev -- --host
```

Open the shell URL printed by Vite, usually `http://localhost:5173/`. The lobby server runs on `http://localhost:9999` for Socket.IO/API traffic, so visiting that port directly may return `404` in dev.

## Docker

```bash
docker compose up --build
```

## Adding a Game

1. **Server**: Create a service that connects to the lobby's internal Socket.IO namespace (`/internal`) with `INTERNAL_AUTH_TOKEN`. Register with `{ id, name, minPlayers, maxPlayers }`. Handle `start_game` and `player_event` messages. Send `game_update`, `game_over`, and `return_to_lobby` back.

2. **Client**: Create a package exporting a `GameClientPlugin` with `screens` (React components keyed by phase name) and `handleEvent` (state reducer). Import in `clients/shell/src/gameRegistry.ts`.

## Protocol

Players connect to the lobby on the default Socket.IO namespace. Game servers connect on `/internal` with an auth token. The lobby forwards `game:*` events from players to the active game server and broadcasts `game_update` responses to the room.
