import type { Settings } from '@acme/types';

export type { Settings };

export type Player = {
  id: string;
  name: string;
  socketId: string;
  connected: boolean;
  ready: boolean;
};

export type Room = {
  code: string;
  hostId: string;
  players: Map<string, Player>;
  phase: string;
  settings: Settings;
  selectedGameId: string | null;
  game: Record<string, unknown> | null;
};
