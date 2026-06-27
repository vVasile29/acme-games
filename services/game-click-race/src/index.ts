import { io as connectIO } from 'socket.io-client';
import { INTERNAL_NAMESPACE } from '@acme/types';

const LOBBY_URL = process.env.LOBBY_URL || 'http://localhost:9999';
const AUTH_TOKEN = process.env.INTERNAL_AUTH_TOKEN || 'dev-token';
const TARGET_SCORE = 10;

type Player = { id: string; name: string };

type GameSession = {
  players: Player[];
  scores: Record<string, number>;
  winnerId: string | null;
};

const sessions = new Map<string, GameSession>();

const socket = connectIO(`${LOBBY_URL}${INTERNAL_NAMESPACE}`, {
  auth: { token: AUTH_TOKEN },
  autoConnect: true,
});

socket.on('connect', () => {
  socket.emit('register', {
    id: 'click-race',
    name: 'Click Race',
    minPlayers: 1,
    maxPlayers: 10,
  });
});

socket.on('start_game', ({ roomCode, players }: { roomCode: string; players: Player[] }) => {
  const scores = Object.fromEntries(players.map((player) => [player.id, 0]));
  sessions.set(roomCode, { players, scores, winnerId: null });
  sendUpdate(roomCode);
});

socket.on('player_event', ({ roomCode, playerId, event }) => {
  const session = sessions.get(roomCode);
  if (!session) {
    if (event === 'play_again') {
      socket.emit('return_to_lobby', { roomCode });
    }
    return;
  }

  if (event === 'click' && !session.winnerId && playerId in session.scores) {
    session.scores[playerId] += 1;
    if (session.scores[playerId] >= TARGET_SCORE) {
      session.winnerId = playerId;
    }
    sendUpdate(roomCode);
    return;
  }

  if (event === 'play_again') {
    sessions.delete(roomCode);
    socket.emit('return_to_lobby', { roomCode });
  }
});

socket.on('game_aborted', ({ roomCode }) => {
  sessions.delete(roomCode);
});

function sendUpdate(roomCode: string): void {
  const session = sessions.get(roomCode);
  if (!session) return;

  socket.emit('game_update', {
    roomCode,
    event: 'room_update',
    data: {
      gamePhase: 'PLAYING',
      players: session.players,
      scores: session.scores,
      targetScore: TARGET_SCORE,
      winnerId: session.winnerId,
    },
  });
}
