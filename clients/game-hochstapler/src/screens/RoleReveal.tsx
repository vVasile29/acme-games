import { useState } from 'react';
import type { GameScreenProps } from '@acme/game-client-interface';

export default function RoleReveal({ gameState, emit }: GameScreenProps) {
  const [acknowledged, setAcknowledged] = useState(false);
  const role = gameState.role as string | null;
  const secretWord = gameState.secretWord as string | undefined;
  const acknowledgedCount = (gameState.acknowledgedCount as number) || 0;
  const totalConnected = (gameState.totalConnected as number) || 0;

  function handleAck() {
    setAcknowledged(true);
    emit('acknowledge_role');
  }

  if (acknowledged) {
    return (
      <div className="screen">
        <div className="card role-card">
          <h2>Waiting for others</h2>
          <p style={{ fontSize: '2rem', fontWeight: 700, margin: '16px 0' }}>
            {acknowledgedCount}/{totalConnected}
          </p>
          <p style={{ color: 'var(--text-dim)' }}>
            Don't let others see your screen!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="card role-card">
        <h2>{role === 'HOCHSTAPLER' ? 'You are the Hochstapler!' : 'Your Word'}</h2>
        {role === 'HOCHSTAPLER' ? (
          <p className="bluff-text">Try to fit in.</p>
        ) : (
          <p className="secret-word">{secretWord}</p>
        )}
        <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem', margin: '12px 0' }}>
          Don't let others see your screen!
        </p>
        <button className="btn-primary" onClick={handleAck}>
          I'm ready
        </button>
      </div>
    </div>
  );
}
