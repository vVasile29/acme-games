export type PlayerId = string;

export type PlayerInfo = {
  id: string;
  name: string;
  ready: boolean;
  connected: boolean;
};

export type Settings = {
  turnTimerEnabled: boolean;
  turnTimerSeconds: number;
  voteTimerSeconds: number;
};

export type GameInfo = {
  id: string;
  name: string;
  minPlayers: number;
  maxPlayers: number;
};

export type RoomUpdatePayload = {
  roomCode: string;
  hostId: string;
  players: PlayerInfo[];
  settings: Settings;
  phase: string;
  selectedGameId: string | null;
  gamePhase: string | null;
  gameState?: Record<string, unknown>;
  acknowledgedCount?: number;
  totalConnected?: number;
};

export const INTERNAL_NAMESPACE = '/internal';

export type InternalGameServerToLobby = {
  register: (game: GameInfo) => void;
  game_update: (payload: { roomCode: string; event: string; data: unknown }) => void;
  game_over: (payload: { roomCode: string; result: unknown }) => void;
};

export type InternalLobbyToGameServer = {
  start_game: (payload: { roomCode: string; players: PlayerInfo[]; settings: Settings }) => void;
  player_event: (payload: { roomCode: string; playerId: string; event: string; data: unknown }) => void;
  game_aborted: (payload: { roomCode: string; reason: string }) => void;
};
