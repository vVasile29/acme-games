import type { GameClientPlugin, GameScreenProps } from '@acme/game-client-interface';

type ScoreMap = Record<string, number>;

function ClickRaceScreen({ myId, players, roomCode, emit, gameState }: GameScreenProps) {
  const scores = (gameState.scores as ScoreMap | undefined) ?? {};
  const targetScore = (gameState.targetScore as number | undefined) ?? 10;
  const winnerId = gameState.winnerId as string | null | undefined;
  const winner = players.find((player) => player.id === winnerId);
  const myScore = scores[myId] ?? 0;

  return (
    <div className="screen">
      <h2>Click Race</h2>
      <div className="room-code">{roomCode}</div>
      <div className="card role-card">
        {winner ? (
          <>
            <p className="bluff-text">{winner.name} wins!</p>
            <p className="center-text">First player to {targetScore} clicks takes the round.</p>
            <button className="btn-primary" onClick={() => emit('play_again')}>
              Return to Lobby
            </button>
          </>
        ) : (
          <>
            <p className="center-text">Race to {targetScore} clicks.</p>
            <p className="secret-word">{myScore}</p>
            <button className="btn-success" onClick={() => emit('click')}>
              Click
            </button>
          </>
        )}
      </div>
      <div className="player-list">
        {players.map((player) => (
          <div className="player-row" key={player.id}>
            <span className="name">{player.name}</span>
            <span className="badge ready">{scores[player.id] ?? 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const plugin: GameClientPlugin = {
  id: 'click-race',
  name: 'Click Race',
  minPlayers: 1,
  maxPlayers: 10,
  screens: {
    PLAYING: ClickRaceScreen,
  },
  handleEvent(state, event, data) {
    if (event === 'room_update') {
      return { ...state, ...(data as Record<string, unknown>) };
    }
    return state;
  },
  getInitialState() {
    return {
      scores: {},
      targetScore: 10,
      winnerId: null,
    };
  },
};
