import wordsData from './data/words.json' with { type: 'json' };
import type { GameState, GameResult } from './types.js';

export type PlayerInfo = { id: string; name: string };

function pickRandomWord(): string {
  return wordsData[Math.floor(Math.random() * wordsData.length)];
}

function pickHochstapler(players: PlayerInfo[]): string {
  return players[Math.floor(Math.random() * players.length)].id;
}

function determineTurnOrder(players: PlayerInfo[]): string[] {
  const shuffled = [...players].sort(() => Math.random() - 0.5);
  return shuffled.map((p) => p.id);
}

function createInitialState(players: PlayerInfo[]): GameState {
  const secretWord = pickRandomWord();
  const hochstaplerId = pickHochstapler(players);
  const turnOrder = determineTurnOrder(players);
  return {
    secretWord,
    hochstaplerId,
    turnOrder,
    round: 1,
    currentTurnIndex: 0,
    completedByRound: [[], [], []],
    acknowledgedIds: [],
    votes: [],
  };
}

function advanceTurn(state: GameState): { roundComplete: boolean; gameOver: boolean } {
  state.currentTurnIndex++;
  if (state.currentTurnIndex >= state.turnOrder.length) {
    state.currentTurnIndex = 0;
    if (state.round >= 3) {
      return { roundComplete: true, gameOver: true };
    }
    state.round = (state.round + 1) as 1 | 2 | 3;
    return { roundComplete: true, gameOver: false };
  }
  return { roundComplete: false, gameOver: false };
}

function tallyVotes(state: GameState, playerMap: Map<string, string>): GameResult {
  const tally: Record<string, number> = {};
  for (const pid of state.turnOrder) {
    tally[pid] = 0;
  }
  for (const [, votedId] of state.votes) {
    if (tally[votedId] !== undefined) {
      tally[votedId]++;
    }
  }
  const maxVotes = Math.max(...Object.values(tally), 0);
  const accusedIds = Object.entries(tally)
    .filter(([, count]) => count === maxVotes && count > 0)
    .map(([id]) => id);

  const genauEinerAngeklagt = accusedIds.length === 1;
  const istHochstapler = genauEinerAngeklagt && accusedIds[0] === state.hochstaplerId;
  const hochstaplerCaught = genauEinerAngeklagt && istHochstapler;

  return {
    secretWord: state.secretWord,
    hochstaplerId: state.hochstaplerId,
    hochstaplerName: playerMap.get(state.hochstaplerId) ?? 'Unknown',
    voteTally: tally,
    accusedIds,
    hochstaplerCaught,
    winner: hochstaplerCaught ? 'PLAYERS' : 'HOCHSTAPLER',
  };
}

export { createInitialState, advanceTurn, tallyVotes };
