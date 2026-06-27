import type { GameClientPlugin } from '@acme/game-client-interface';
import RoleReveal from './screens/RoleReveal.js';
import RoundStart from './screens/RoundStart.js';
import Playing from './screens/Playing.js';
import Voting from './screens/Voting.js';
import Reveal from './screens/Reveal.js';

export const plugin: GameClientPlugin = {
  id: 'hochstapler',
  name: 'Hochstapler',
  minPlayers: 3,
  maxPlayers: 10,
  screens: {
    ROLE_REVEAL: RoleReveal,
    ROUND_START: RoundStart,
    PLAYING: Playing,
    VOTING: Voting,
    REVEAL: Reveal,
  },
  handleEvent(state, event, data) {
    switch (event) {
      case 'init':
        return { ...state, ...(data as Record<string, unknown>) };
      case 'role_assigned':
        return { ...state, role: (data as any).role, secretWord: (data as any).word };
      case 'round_start':
        return { ...state, turnOrder: (data as any).turnOrder, startingPlayerName: (data as any).startingPlayerName };
      case 'room_update':
        return { ...state, ...(data as Record<string, unknown>) };
      case 'round_complete':
        return { ...state, completedThisRound: (data as any).completedThisRound };
      case 'voting_start':
        return { ...state, votingPlayers: (data as any).players, votesIn: 0, totalVoters: (data as any).players.length };
      case 'vote_progress':
        return { ...state, votesIn: (data as any).votesIn };
      case 'game_result':
        return { ...state, gameResult: data };
      default:
        return state;
    }
  },
  getInitialState() {
    return {
      role: null,
      secretWord: undefined,
      startingPlayerName: '',
      round: 1,
      currentPlayerId: '',
      turnOrder: [],
      completedThisRound: [],
      acknowledgedCount: 0,
      totalConnected: 0,
      votingPlayers: [],
      votesIn: 0,
      totalVoters: 0,
      gameResult: null,
    };
  },
};
