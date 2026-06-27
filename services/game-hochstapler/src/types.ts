export type PlayerId = string;

export type GameState = {
  secretWord: string;
  hochstaplerId: string;
  turnOrder: string[];
  round: 1 | 2 | 3;
  currentTurnIndex: number;
  completedByRound: string[][];
  acknowledgedIds: string[];
  votes: [string, string][];
};

export type VoteTally = Record<string, number>;

export type GameResult = {
  secretWord: string;
  hochstaplerId: string;
  hochstaplerName: string;
  voteTally: VoteTally;
  accusedIds: string[];
  hochstaplerCaught: boolean;
  winner: 'PLAYERS' | 'HOCHSTAPLER';
};
