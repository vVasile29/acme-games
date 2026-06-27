import { useState, useEffect, useCallback, useRef } from 'react';
import { connectSocket, getSocket } from './socket.js';
import { getGamePlugin } from './gameRegistry.js';
import type { PlayerInfo, Settings, GameInfo } from './types.js';
import Home from './screens/Home.js';
import Lobby from './screens/Lobby.js';

type Screen = { name: 'HOME' } | { name: 'LOBBY' };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'HOME' });
  const [error, setError] = useState<string | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [hostId, setHostId] = useState<string>('');
  const [roomCode, setRoomCode] = useState<string>('');
  const [players, setPlayers] = useState<PlayerInfo[]>([]);
  const [settings, setSettings] = useState<Settings>({
    turnTimerEnabled: false,
    turnTimerSeconds: 45,
    voteTimerSeconds: 60,
  });
  const [availableGames, setAvailableGames] = useState<GameInfo[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [gamePhase, setGamePhase] = useState<string | null>(null);
  const [gameState, setGameState] = useState<Record<string, unknown>>({});

  const hasRejoined = useRef(false);
  const selectedGameIdRef = useRef<string | null>(null);

  useEffect(() => {
    selectedGameIdRef.current = selectedGameId;
  }, [selectedGameId]);

  useEffect(() => {
    const socket = connectSocket();

    socket.on('room_update', (payload: any) => {
      setRoomCode(payload.roomCode);
      setHostId(payload.hostId);
      setPlayers(payload.players);
      setSettings(payload.settings);
      setSelectedGameId(payload.selectedGameId || null);
      setGamePhase(payload.gamePhase || null);

      if (payload.gameState) {
        setGameState((prev) => {
          const activePlugin = getGamePlugin(payload.selectedGameId || selectedGameIdRef.current || '');
          const merged = activePlugin
            ? activePlugin.handleEvent(prev, 'room_update', payload.gameState)
            : { ...prev, ...payload.gameState };
          return merged;
        });
      }

      if (!payload.gamePhase && payload.phase === 'LOBBY') {
        setScreen({ name: 'LOBBY' });
        setGameState({});
      }

      if (hasRejoined.current && payload.selectedGameId && payload.gamePhase) {
        socket.emit('game:get_role', {});
        hasRejoined.current = false;
      }
    });

    socket.on('error', (payload: { message: string }) => {
      setError(payload.message);
    });

    socket.on('game_list', (payload: { games: GameInfo[] }) => {
      setAvailableGames(payload.games);
    });

    socket.on('returned_to_lobby', () => {
      setSelectedGameId(null);
      setGamePhase(null);
      setGameState({});
    });

    socket.on('left_room', () => goHome());
    socket.on('room_closed', () => goHome());

    const handleGameEvent = (event: string, data: unknown) => {
      if (!event.startsWith('game:')) return;
      setGameState((prev) => {
        const plugin = getGamePlugin(selectedGameIdRef.current || '');
        if (!plugin) return prev;
        return plugin.handleEvent(prev, event.slice(5), data);
      });
    };

    socket.onAny(handleGameEvent);

    socket.on('connect', () => {
      const stored = localStorage.getItem('hochstapler_session');
      if (stored && !hasRejoined.current) {
        try {
          const { playerId, roomCode: storedCode } = JSON.parse(stored);
          if (playerId && storedCode) {
            hasRejoined.current = true;
            socket.emit('rejoin_room', { roomCode: storedCode, playerId });
          }
        } catch { /* ignore */ }
      }
    });

    return () => {
      socket.off('room_update');
      socket.off('error');
      socket.off('game_list');
      socket.off('returned_to_lobby');
      socket.off('left_room');
      socket.off('room_closed');
      socket.offAny(handleGameEvent);
    };
  }, []);

  useEffect(() => {
    if (selectedGameId && gamePhase) {
      const plugin = getGamePlugin(selectedGameId);
      if (plugin) {
        setGameState((prev) => {
          if (Object.keys(prev).length === 0) {
            return plugin.getInitialState();
          }
          return prev;
        });
      }
    }
  }, [selectedGameId, gamePhase]);

  function goHome() {
    setScreen({ name: 'HOME' });
    setMyId(null);
    setHostId('');
    setRoomCode('');
    setPlayers([]);
    setError(null);
    setSelectedGameId(null);
    setGamePhase(null);
    setGameState({});
    localStorage.removeItem('hochstapler_session');
  }

  const handleEmit = useCallback((event: string, data?: unknown) => {
    const socket = getSocket();
    if (socket.connected) {
      socket.emit(event, data);
    }
  }, []);

  const gameEmit = useCallback((event: string, data?: unknown) => {
    handleEmit(`game:${event}`, data);
  }, [handleEmit]);

  const handleLeaveRoom = useCallback(() => {
    handleEmit('leave_room');
    goHome();
  }, [handleEmit]);

  const handleCreate = useCallback((playerName: string) => {
    setError(null);
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.emit('create_room', { playerName });
    socket.once('room_update', (payload: any) => {
      setMyId(payload.hostId);
      localStorage.setItem('hochstapler_session', JSON.stringify({ playerId: payload.hostId, roomCode: payload.roomCode }));
    });
  }, []);

  const handleJoin = useCallback((roomCode: string, playerName: string) => {
    setError(null);
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.emit('join_room', { roomCode, playerName });
    socket.once('room_update', (payload: any) => {
      const joinedPlayer = payload.players.find((p: PlayerInfo) => p.name === playerName);
      if (joinedPlayer) {
        setMyId(joinedPlayer.id);
        localStorage.setItem('hochstapler_session', JSON.stringify({ playerId: joinedPlayer.id, roomCode: payload.roomCode }));
      }
    });
    socket.once('error', (payload: any) => {
      setError(payload.message);
    });
  }, []);

  // Render game screen if a game is active
  if (selectedGameId && gamePhase) {
    const plugin = getGamePlugin(selectedGameId);
    if (plugin && plugin.screens[gamePhase]) {
      const Screen = plugin.screens[gamePhase];
      return (
        <div className="app">
          <Screen
            myId={myId || ''}
            players={players}
            roomCode={roomCode}
            hostId={hostId}
            emit={gameEmit}
            gameState={gameState}
          />
        </div>
      );
    }
    return (
      <div className="app">
        <div className="screen">
          <p className="center-text">Loading...</p>
        </div>
      </div>
    );
  }

  // Lobby screens
  if (screen.name === 'LOBBY') {
    return (
      <div className="app">
        <Lobby
          roomCode={roomCode}
          hostId={hostId}
          myId={myId || ''}
          players={players}
          settings={settings}
          availableGames={availableGames}
          selectedGameId={selectedGameId}
          onSelectGame={(gid) => handleEmit('select_game', { gameId: gid })}
          onToggleReady={() => handleEmit('toggle_ready')}
          onStartGame={() => handleEmit('start_game')}
          onKickPlayer={(pid) => handleEmit('kick_player', { playerId: pid })}
          onUpdateSettings={(s) => handleEmit('update_settings', s)}
          onLeaveRoom={handleLeaveRoom}
        />
      </div>
    );
  }

  return (
    <div className="app">
      <Home onJoin={handleJoin} onCreate={handleCreate} error={error} />
    </div>
  );
}
