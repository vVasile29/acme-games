import type { GameScreenProps } from '@acme/game-client-interface';

export default function RoundStart({ gameState }: GameScreenProps) {
  const round = (gameState.round as number) || 1;
  const startingPlayerName = (gameState.startingPlayerName as string) || '';

  return (
    <div className="screen">
      <div className="card round-start">
        <p className="subtitle">Round {round}</p>
        <p className="big-name">{startingPlayerName}</p>
        <p className="subtitle">begins!</p>
      </div>
    </div>
  );
}
