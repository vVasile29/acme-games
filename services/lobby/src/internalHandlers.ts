import { Server, Socket } from 'socket.io';
import { getRoom, getRoomUpdatePayload } from './rooms.js';
import { registerGameServer, unregisterGameServer } from './gameRegistry.js';
import type { GameInfo } from '@acme/types';

export function registerInternalHandlers(io: Server, socket: Socket): void {
  socket.on('register', (game: GameInfo) => {
    if (!game.id || !game.name) {
      socket.emit('error', { message: 'Invalid game registration.' });
      return;
    }
    registerGameServer(game.id, game.name, game.minPlayers, game.maxPlayers, socket);
    socket.data.gameId = game.id;
  });

  socket.on('game_update', ({ roomCode, event, data, targetPlayerId }) => {
    const room = getRoom(roomCode);
    if (!room) return;

    if (targetPlayerId) {
      const player = room.players.get(targetPlayerId);
      if (player) {
        io.to(player.socketId).emit(`game:${event}`, data);
      }
      return;
    }

    io.to(roomCode).emit(`game:${event}`, data);

    if (event === 'room_update') {
      const payload = getRoomUpdatePayload(room);
      payload.gamePhase = (data as any)?.gamePhase as string;
      payload.gameState = data as Record<string, unknown>;
      io.to(roomCode).emit('room_update', payload);
    }
  });

  socket.on('game_over', ({ roomCode, result }) => {
    const room = getRoom(roomCode);
    if (!room) return;
    room.phase = 'REVEAL';
    room.selectedGameId = null;
    room.game = null;
    const payload = getRoomUpdatePayload(room);
    payload.gamePhase = 'REVEAL';
    payload.gameState = { gameResult: result } as any;
    io.to(roomCode).emit('room_update', payload);
    io.to(roomCode).emit('game:game_result', result);
  });

  socket.on('return_to_lobby', ({ roomCode }) => {
    const room = getRoom(roomCode);
    if (!room) return;
    room.phase = 'LOBBY';
    room.selectedGameId = null;
    room.game = null;
    for (const player of room.players.values()) {
      player.ready = false;
    }
    io.to(roomCode).emit('room_update', getRoomUpdatePayload(room));
    io.to(roomCode).emit('returned_to_lobby', {});
  });

  socket.on('disconnect', () => {
    const gameId = socket.data.gameId;
    if (gameId) unregisterGameServer(gameId);
  });
}
