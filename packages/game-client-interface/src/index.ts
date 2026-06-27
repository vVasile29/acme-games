import type { ComponentType } from 'react';

export type GameScreenProps = {
  myId: string;
  players: { id: string; name: string; ready: boolean; connected: boolean }[];
  roomCode: string;
  hostId: string;
  emit: (event: string, data?: unknown) => void;
  gameState: Record<string, unknown>;
};

export interface GameClientPlugin {
  id: string;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  screens: Record<string, ComponentType<GameScreenProps>>;
  handleEvent(state: Record<string, unknown>, event: string, data: unknown): Record<string, unknown>;
  getInitialState(): Record<string, unknown>;
}
