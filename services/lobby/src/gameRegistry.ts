import type { GameInfo } from '@acme/types';

type GameServerEntry = GameInfo & {
  socket: import('socket.io').Socket;
};

const gameServers = new Map<string, GameServerEntry>();

export function registerGameServer(id: string, name: string, minPlayers: number, maxPlayers: number, socket: import('socket.io').Socket): void {
  gameServers.set(id, { id, name, minPlayers, maxPlayers, socket });
}

export function unregisterGameServer(id: string): void {
  gameServers.delete(id);
}

export function getAvailableGames(): GameInfo[] {
  return Array.from(gameServers.values()).map(({ id, name, minPlayers, maxPlayers }) => ({
    id, name, minPlayers, maxPlayers,
  }));
}

export function getGameServer(id: string): GameServerEntry | undefined {
  return gameServers.get(id);
}
