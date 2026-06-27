import { io as connectIO } from 'socket.io-client';
import { INTERNAL_NAMESPACE } from '@acme/types';
import { createInitialState, advanceTurn, tallyVotes } from './gameLogic.js';
import type { GameState } from './types.js';

const LOBBY_URL = process.env.LOBBY_URL || 'http://localhost:9999';
const AUTH_TOKEN = process.env.INTERNAL_AUTH_TOKEN || 'dev-token';

interface GameSession {
  state: GameState;
  playerMap: Map<string, string>;
  phase: string;
}

const sessions = new Map<string, GameSession>();

const socket = connectIO(`${LOBBY_URL}${INTERNAL_NAMESPACE}`, {
  auth: { token: AUTH_TOKEN },
  autoConnect: true,
});

socket.on('connect', () => {
  socket.emit('register', {
    id: 'hochstapler',
    name: 'Hochstapler',
    minPlayers: 3,
    maxPlayers: 10,
  });
});

socket.on('start_game', ({ roomCode, players }: { roomCode: string; players: { id: string; name: string }[] }) => {
  const state = createInitialState(players);
  const playerMap = new Map<string, string>(players.map((p) => [p.id, p.name]));
  sessions.set(roomCode, { state, playerMap, phase: 'ROLE_REVEAL' });

  for (const player of players) {
    const isHoch = player.id === state.hochstaplerId;
    socket.emit('game_update', {
      roomCode,
      event: 'role_assigned',
      data: {
        role: isHoch ? 'HOCHSTAPLER' : 'PLAYER',
        word: isHoch ? undefined : state.secretWord,
      },
      targetPlayerId: player.id,
    });
  }

  socket.emit('game_update', {
    roomCode,
    event: 'room_update',
    data: { gamePhase: 'ROLE_REVEAL', acknowledgedCount: 0, totalConnected: players.length },
  });
});

socket.on('player_event', ({ roomCode, playerId, event, data }) => {
  const session = sessions.get(roomCode);
  if (!session) {
    if (event === 'play_again') {
      socket.emit('return_to_lobby', { roomCode });
    }
    return;
  }

  switch (event) {
    case 'acknowledge_role': {
      if (session.phase !== 'ROLE_REVEAL') return;
      if (!session.state.acknowledgedIds.includes(playerId)) {
        session.state.acknowledgedIds.push(playerId);
      }
      const total = session.state.turnOrder.length;
      const allAck = session.state.turnOrder.every((id) =>
        session.state.acknowledgedIds.includes(id)
      );
      socket.emit('game_update', {
        roomCode,
        event: 'room_update',
        data: {
          gamePhase: allAck ? 'ROUND_START' : 'ROLE_REVEAL',
          acknowledgedCount: session.state.acknowledgedIds.length,
          totalConnected: total,
        },
      });
      if (allAck) {
        session.phase = 'ROUND_START';
        const starterId = session.state.turnOrder[0];
        const starterName = session.playerMap.get(starterId) ?? '';
        socket.emit('game_update', {
          roomCode,
          event: 'round_start',
          data: { turnOrder: session.state.turnOrder, startingPlayerName: starterName },
        });
        schedulePlaying(roomCode);
      }
      break;
    }
    case 'advance_turn': {
      if (session.phase !== 'PLAYING') return;
      const gs = session.state;
      const currentId = gs.turnOrder[gs.currentTurnIndex];
      if (playerId !== currentId) return;
      const ri = gs.round - 1;
      gs.completedByRound[ri].push(playerId);
      const { roundComplete, gameOver } = advanceTurn(gs);
      if (gameOver) {
        session.phase = 'VOTING';
        socket.emit('game_update', {
          roomCode,
          event: 'room_update',
          data: { gamePhase: 'VOTING', completedThisRound: gs.completedByRound[ri] },
        });
        const playerList = Array.from(session.playerMap.entries()).map(([id, name]) => ({ id, name }));
        socket.emit('game_update', {
          roomCode, event: 'voting_start',
          data: { players: playerList, timeRemaining: undefined },
        });
      } else if (roundComplete) {
        socket.emit('game_update', {
          roomCode, event: 'round_complete',
          data: { round: gs.round, completedThisRound: gs.completedByRound[ri] },
        });
        session.phase = 'ROUND_START';
        const starterId = gs.turnOrder[0];
        const starterName = session.playerMap.get(starterId) ?? '';
        socket.emit('game_update', {
          roomCode, event: 'round_start',
          data: { turnOrder: gs.turnOrder, startingPlayerName: starterName },
        });
        schedulePlaying(roomCode);
      } else {
        sendTurnUpdate(roomCode);
      }
      break;
    }
    case 'submit_vote': {
      if (session.phase !== 'VOTING') return;
      const votedPlayerId = (data as any)?.votedPlayerId as string;
      if (!votedPlayerId || votedPlayerId === playerId) return;
      const already = session.state.votes.some(([pid]) => pid === playerId);
      if (already) return;
      session.state.votes.push([playerId, votedPlayerId]);
      const total = session.state.turnOrder.length;
      const votesIn = session.state.votes.length;
      socket.emit('game_update', {
        roomCode, event: 'vote_progress',
        data: { votesIn, totalPlayers: total },
      });
      if (votesIn >= total) finishVoting(roomCode);
      break;
    }
    case 'get_role': {
      const gs = session.state;
      const isHoch = playerId === gs.hochstaplerId;
      socket.emit('game_update', {
        roomCode,
        event: 'role_assigned',
        data: {
          role: isHoch ? 'HOCHSTAPLER' : 'PLAYER',
          word: isHoch ? undefined : gs.secretWord,
        },
        targetPlayerId: playerId,
      });
      break;
    }
    case 'play_again': {
      finishVoting(roomCode);
      break;
    }
  }
});

function sendTurnUpdate(roomCode: string): void {
  const session = sessions.get(roomCode);
  if (!session) return;
  const gs = session.state;
  socket.emit('game_update', {
    roomCode,
    event: 'room_update',
    data: {
      gamePhase: 'PLAYING',
      round: gs.round,
      currentPlayerId: gs.turnOrder[gs.currentTurnIndex],
      completedThisRound: gs.completedByRound[gs.round - 1],
    },
  });
}

function schedulePlaying(roomCode: string): void {
  setTimeout(() => {
    const session = sessions.get(roomCode);
    if (!session || session.phase !== 'ROUND_START') return;
    session.phase = 'PLAYING';
    sendTurnUpdate(roomCode);
  }, 2500);
}

function finishVoting(roomCode: string): void {
  const session = sessions.get(roomCode);
  if (!session || session.phase === 'REVEAL') return;
  session.phase = 'REVEAL';
  const result = tallyVotes(session.state, session.playerMap);
  socket.emit('game_over', { roomCode, result });
  sessions.delete(roomCode);
}

socket.on('game_aborted', ({ roomCode }) => {
  sessions.delete(roomCode);
});
