# Acme Games — Agent Instructions

## Monorepo layout

npm workspaces at `packages/*`, `services/*`, `clients/*`. Install from root:

```
npm install
```

| Path | Package | Role |
|---|---|---|
| `packages/types/` | `@acme/types` | Shared Socket.IO event types, `INTERNAL_NAMESPACE = '/internal'` |
| `packages/game-client-interface/` | `@acme/game-client-interface` | `GameClientPlugin` interface (React + state reducer) |
| `services/lobby/` | `@acme/lobby-server` | Express + Socket.IO lobby (port 9999) |
| `services/game-hochstapler/` | `@acme/game-hochstapler-server` | Game server; connects to lobby on `/internal` |
| `clients/shell/` | `@acme/shell` | Vite + React app; proxies `/socket.io` to `localhost:9999` |
| `clients/game-hochstapler/` | `@acme/game-hochstapler-client` | Game React screens consumed by shell |

## Dev commands (run each in its own terminal)

```bash
# Lobby
cd services/lobby && npm run dev

# Game server
cd services/game-hochstapler && npm run dev

# Shell client
cd clients/shell && npm run dev
```

The shell's Vite dev server proxies WS to `localhost:9999`, so only the lobby needs running for client dev. Game server is only needed when testing gameplay.

## Docker

```bash
docker compose up --build
```

## Tooling

All tooling is configured at root level.

| Tool | Config | Run |
|---|---|---|
| Vitest | `vitest.config.ts` | `npm test` or `npm run test --workspaces --if-present` |
| ESLint (flat config) | `eslint.config.js` | `npm run lint` / `npm run lint:fix` |
| Prettier | `.prettierrc` | `npm run format` / `npm run format:fix` |

Every workspace has `test` and `typecheck` scripts. Root commands cascade:

```bash
npm test              # vitest run (root, discovers all workspaces)
npm run typecheck     # tsc in every workspace
npm run lint          # eslint across the whole tree
```

Run from a single workspace to scope:

```bash
cd clients/shell && npm run typecheck   # tsc -b (shell only)
cd services/lobby && npm run test       # vitest run (lobby only)
```

## Env variables

| Var | Default | Used by |
|---|---|---|
| `PORT` | `9999` | Lobby server |
| `INTERNAL_AUTH_TOKEN` | `dev-token` | Lobby + game servers |
| `LOBBY_URL` | `http://localhost:9999` | Game servers |

## How to add a game

1. **Server**: Create `services/game-<name>/` that connects to lobby's `/internal` namespace with `INTERNAL_AUTH_TOKEN`. Emit `register` on connect, handle `start_game` / `player_event`, emit `game_update` / `game_over` / `return_to_lobby`.
2. **Client**: Create `clients/game-<name>/` exporting a `GameClientPlugin`. Import it in `clients/shell/src/gameRegistry.ts` under `@acme/game-<name>-client`.

## TypeScript

Every workspace uses ESNext modules with `bundler` resolution (no path aliases). Services run via `tsx` (not `ts-node`). All packages extend `tsconfig.base.json` from root.
