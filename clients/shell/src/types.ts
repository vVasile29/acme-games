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
