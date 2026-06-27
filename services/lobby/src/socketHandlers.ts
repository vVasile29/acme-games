import { Server, Socket } from 'socket.io';
import {
  createRoom,
  getRoom,
  getRoomBySocketId,
  addPlayer,
  removePlayer,
  transferHostIfNeeded,
  destroyRoom,
  getRoomUpdatePayload,
  updateSettings,
} from './rooms.js';
import { getAvailableGames, getGameServer } from './gameRegistry.js';

export function registerHandlers(io: Server, socket: Socket): void {
  socket.on('create_room', ({ playerName }) => {
    if (!playerName || playerName.trim().length === 0) {
      socket.emit('error', { message: 'Name is required.' });
      return;
    }
    const trimmed = playerName.trim().slice(0, 20);
    const room = createRoom(trimmed, socket.id);
    socket.join(room.code);
    socket.data.playerId = room.hostId;
    socket.data.roomCode = room.code;
    socket.emit('room_update', getRoomUpdatePayload(room));
    socket.emit('game_list', { games: getAvailableGames() });
  });

  socket.on('join_room', ({ roomCode, playerName }) => {
    if (!roomCode || !playerName || playerName.trim().length === 0) {
      socket.emit('error', { message: 'Room code and name are required.' });
      return;
    }
    const code = roomCode.toUpperCase().trim();
    const room = getRoom(code);
    if (!room) {
      socket.emit('error', { message: 'Room not found.' });
      return;
    }
    if (room.phase !== 'LOBBY') {
      socket.emit('error', { message: 'Game already in progress.' });
      return;
    }
    const trimmed = playerName.trim().slice(0, 20);
    const player = addPlayer(room, trimmed, socket.id);
    if (!player) {
      const nameTaken = Array.from(room.players.values()).some(
        (p) => p.name.toLowerCase() === trimmed.toLowerCase() && p.connected
      );
      if (nameTaken) {
        socket.emit('error', { message: 'Name already taken in this room.' });
      } else {
        socket.emit('error', { message: 'Room is full (max 10 players).' });
      }
      return;
    }
    socket.join(room.code);
    socket.data.playerId = player.id;
    socket.data.roomCode = room.code;
    socket.emit('room_update', getRoomUpdatePayload(room));
    socket.to(room.code).emit('room_update', getRoomUpdatePayload(room));
    io.to(room.code).emit('game_list', { games: getAvailableGames() });
  });

  socket.on('rejoin_room', ({ roomCode, playerId }) => {
    const room = getRoom(roomCode?.toUpperCase().trim());
    if (!room) {
      socket.emit('error', { message: 'Room not found.' });
      return;
    }
    const player = room.players.get(playerId);
    if (!player) {
      socket.emit('error', { message: 'Player not found in this room.' });
      return;
    }
    player.socketId = socket.id;
    player.connected = true;
    socket.join(room.code);
    socket.data.playerId = player.id;
    socket.data.roomCode = room.code;
    socket.emit('room_update', getRoomUpdatePayload(room));
    socket.to(room.code).emit('room_update', getRoomUpdatePayload(room));
    socket.emit('game_list', { games: getAvailableGames() });
  });

  socket.on('toggle_ready', () => {
    const ctx = getRoomBySocketId(socket.id);
    if (!ctx) return;
    const { room, player } = ctx;
    if (room.phase !== 'LOBBY') return;
    player.ready = !player.ready;
    io.to(room.code).emit('room_update', getRoomUpdatePayload(room));
  });

  socket.on('select_game', ({ gameId }) => {
    const ctx = getRoomBySocketId(socket.id);
    if (!ctx) return;
    const { room } = ctx;
    if (room.hostId !== socket.data.playerId) {
      socket.emit('error', { message: 'Only the host can select a game.' });
      return;
    }
    if (!gameId) {
      room.selectedGameId = null;
      io.to(room.code).emit('room_update', getRoomUpdatePayload(room));
      return;
    }
    const gameServer = getGameServer(gameId);
    if (!gameServer) {
      socket.emit('error', { message: 'Game not found.' });
      return;
    }
    room.selectedGameId = gameId;
    io.to(room.code).emit('room_update', getRoomUpdatePayload(room));
  });

  socket.on('start_game', () => {
    const ctx = getRoomBySocketId(socket.id);
    if (!ctx) return;
    const { room } = ctx;
    if (room.hostId !== socket.data.playerId) {
      socket.emit('error', { message: 'Only the host can start the game.' });
      return;
    }
    if (room.phase !== 'LOBBY') return;
    if (!room.selectedGameId) {
      socket.emit('error', { message: 'No game selected.' });
      return;
    }

    const gameServer = getGameServer(room.selectedGameId);
    if (!gameServer) {
      socket.emit('error', { message: 'Game server not available.' });
      return;
    }

    const connectedPlayers = Array.from(room.players.values()).filter((p) => p.connected);

    if (connectedPlayers.length < gameServer.minPlayers || connectedPlayers.length > gameServer.maxPlayers) {
      socket.emit('error', {
        message: `This game requires ${gameServer.minPlayers}-${gameServer.maxPlayers} players.`,
      });
      return;
    }
    if (!connectedPlayers.every((p) => p.ready)) {
      socket.emit('error', { message: 'All players must be ready.' });
      return;
    }

    const playerList = connectedPlayers.map((p) => ({
      id: p.id,
      name: p.name,
      ready: p.ready,
      connected: p.connected,
    }));

    room.phase = 'PLAYING';
    room.game = { startedBy: socket.data.playerId };
    io.to(room.code).emit('room_update', getRoomUpdatePayload(room));

    gameServer.socket.emit('start_game', {
      roomCode: room.code,
      players: playerList,
      settings: { ...room.settings },
    });
  });

  socket.on('kick_player', ({ playerId }) => {
    const ctx = getRoomBySocketId(socket.id);
    if (!ctx) return;
    const { room } = ctx;
    if (room.hostId !== socket.data.playerId) {
      socket.emit('error', { message: 'Only the host can kick players.' });
      return;
    }
    if (room.phase !== 'LOBBY') {
      socket.emit('error', { message: 'Can only kick players in the lobby.' });
      return;
    }
    if (playerId === room.hostId) {
      socket.emit('error', { message: 'You cannot kick yourself.' });
      return;
    }
    const kicked = room.players.get(playerId);
    if (!kicked) return;
    removePlayer(room, playerId);
    io.to(room.code).emit('room_update', getRoomUpdatePayload(room));
    const kickedSocket = io.sockets.sockets.get(kicked.socketId);
    if (kickedSocket) {
      kickedSocket.leave(room.code);
      kickedSocket.emit('error', { message: 'You have been kicked from the room.' });
    }
  });

  socket.on('update_settings', (settings) => {
    const ctx = getRoomBySocketId(socket.id);
    if (!ctx) return;
    const { room } = ctx;
    if (room.hostId !== socket.data.playerId) {
      socket.emit('error', { message: 'Only the host can update settings.' });
      return;
    }
    if (room.phase !== 'LOBBY') {
      socket.emit('error', { message: 'Can only change settings in the lobby.' });
      return;
    }
    updateSettings(room, settings);
    io.to(room.code).emit('room_update', getRoomUpdatePayload(room));
  });

  socket.on('leave_room', () => {
    const ctx = getRoomBySocketId(socket.id);
    if (!ctx) return;
    const { room, player } = ctx;
    const isHost = room.hostId === player.id;
    if (isHost) {
      io.to(room.code).emit('room_closed', {});
      destroyRoom(room.code);
    } else {
      socket.leave(room.code);
      removePlayer(room, player.id);
      io.to(room.code).emit('room_update', getRoomUpdatePayload(room));
      socket.emit('left_room', {});
    }
  });

  socket.on('disconnect', () => {
    const ctx = getRoomBySocketId(socket.id);
    if (!ctx) return;
    const { room, player } = ctx;
    player.connected = false;
    io.to(room.code).emit('room_update', getRoomUpdatePayload(room));
    transferHostIfNeeded(room);
    io.to(room.code).emit('room_update', getRoomUpdatePayload(room));
    const hasConnected = Array.from(room.players.values()).some((p) => p.connected);
    if (!hasConnected) {
      setTimeout(() => {
        const stillHasConnected = Array.from(room.players.values()).some((p) => p.connected);
        if (!stillHasConnected) {
          destroyRoom(room.code);
        }
      }, 30000);
    }
  });

  socket.onAny((event, ...args) => {
    if (event.startsWith('game:')) {
      const ctx = getRoomBySocketId(socket.id);
      if (!ctx || !ctx.room.game) return;
      const gameId = ctx.room.selectedGameId;
      if (!gameId) return;
      const gameServer = getGameServer(gameId);
      if (!gameServer) return;
      gameServer.socket.emit('player_event', {
        roomCode: ctx.room.code,
        playerId: ctx.player.id,
        event: event.slice(5),
        data: args[0],
      });
    }
  });
}
