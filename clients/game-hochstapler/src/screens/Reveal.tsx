import type { GameScreenProps } from '@acme/game-client-interface';

export default function Reveal({ myId, hostId, players, gameState, emit }: GameScreenProps) {
  const isHost = myId === hostId;
  const result = gameState.gameResult as any;
  const playerMap = new Map(players.map((p) => [p.id, p.name]));

  if (!result) {
    return (
      <div className="screen">
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <h2>Loading results...</h2>
        </div>
      </div>
    );
  }

  const maxVotes = Math.max(0, ...Object.values(result.voteTally || {}) as number[]);

  return (
    <div className="screen">
      <div className={`winner-banner ${result.winner === 'PLAYERS' ? 'players' : 'hochstapler'}`}>
        {result.winner === 'PLAYERS'
          ? 'The Hochstapler was caught!'
          : 'The Hochstapler got away with it!'}
      </div>

      <div className="card reveal-player">
        <p style={{ color: 'var(--text-dim)' }}>The Hochstapler was</p>
        <p className="hochstapler-name">{result.hochstaplerName}</p>
        <p style={{ color: 'var(--text-dim)', marginTop: 16 }}>The secret word was</p>
        <p className="secret-word-reveal">{result.secretWord}</p>
      </div>

      <div className="card">
        <h3>Vote Tally</h3>
        <div className="vote-tally">
          {Object.entries(result.voteTally || {}).map(([pid, count]) => {
            const pct = maxVotes > 0 ? ((count as number) / maxVotes) * 100 : 0;
            return (
              <div className="tally-row" key={pid}>
                <span className="tally-name">
                  {playerMap.get(pid) || 'Unknown'}
                  {(result.accusedIds || []).includes(pid) && (
                    <span style={{ color: 'var(--red)', marginLeft: 4 }}>⬅</span>
                  )}
                </span>
                <div className="tally-bar">
                  <div className="tally-fill" style={{ width: `${Math.max(pct, 5)}%` }} />
                </div>
                <span className="tally-count">{count as number}</span>
              </div>
            );
          })}
        </div>
      </div>

      {isHost && (
        <button className="btn-primary" onClick={() => emit('play_again')}>
          Play Again
        </button>
      )}
      {!isHost && (
        <p className="center-text" style={{ color: 'var(--text-dim)' }}>
          Waiting for host to start a new game...
        </p>
      )}
    </div>
  );
}
