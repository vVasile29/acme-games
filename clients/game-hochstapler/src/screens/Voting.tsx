import { useState } from 'react';
import type { GameScreenProps } from '@acme/game-client-interface';

export default function Voting({ myId, gameState, emit }: GameScreenProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const votingPlayers = (gameState.votingPlayers as { id: string; name: string }[]) || [];
  const votesIn = (gameState.votesIn as number) || 0;
  const totalVoters = (gameState.totalVoters as number) || 0;

  const others = votingPlayers.filter((p: any) => p.id !== myId);

  function handleVote() {
    if (!selected) return;
    setConfirmed(true);
    emit('submit_vote', { votedPlayerId: selected });
  }

  if (confirmed) {
    return (
      <div className="screen">
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <h2>Vote submitted</h2>
          <p style={{ fontSize: '2rem', fontWeight: 700, margin: '16px 0' }}>
            {votesIn}/{totalVoters}
          </p>
          <p className="vote-progress">Waiting for others to vote...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <h2>Who is the Hochstapler?</h2>
      <div className="voting-grid">
        {others.map((p: any) => (
          <button
            key={p.id}
            className={`vote-btn ${selected === p.id ? 'selected' : ''}`}
            onClick={() => setSelected(p.id)}
          >
            {p.name}
          </button>
        ))}
      </div>
      <button className="btn-primary" onClick={handleVote} disabled={!selected}>
        Confirm Vote
      </button>
    </div>
  );
}
