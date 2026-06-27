import type { GameClientPlugin } from '@acme/game-client-interface';
import { plugin as clickRacePlugin } from '@acme/game-click-race-client';
import { plugin as hochstaplerPlugin } from '@acme/game-hochstapler-client';

const registry = new Map<string, GameClientPlugin>();

registry.set(hochstaplerPlugin.id, hochstaplerPlugin);
registry.set(clickRacePlugin.id, clickRacePlugin);

export function getGamePlugin(id: string): GameClientPlugin | undefined {
  return registry.get(id);
}

export function getAllGamePlugins(): GameClientPlugin[] {
  return Array.from(registry.values());
}
