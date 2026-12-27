import {
  NEST_UPGRADES,
  PASTURE_ANIMAL_MAP,
  SHED_UPGRADES,
  pastureExpForNextLevel,
} from '../data/pastureData';
import { GameState, PastureAnimal, PastureAnimalType, PastureState } from '../types';

function makeId(): string {
  return 'pa_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
}

/** 1:1 复刻图 1 的开局牧场阵容：3 只黑白脸小绵羊 + 2 只可爱小白兔（其中 2 只已可收产，一进牧场就能收获！） */
export function createInitialPastureState(now: number = Date.now()): PastureState {
  const animals: PastureAnimal[] = [
    {
      id: makeId(),
      type: 'rabbit',
      boughtAt: now - 35 * 60_000,
      lastProducedAt: now - 5 * 60_000,
      readyProducts: 3, // 兔毛已就绪，进来即可收！
      totalProduced: 3,
      x: 55,
      y: 47,
      facingLeft: false,
    },
    {
      id: makeId(),
      type: 'rabbit',
      boughtAt: now - 25 * 60_000,
      lastProducedAt: now - 9 * 60_000,
      readyProducts: 0,
      totalProduced: 0,
      x: 39,
      y: 72,
      facingLeft: true,
    },
    {
      id: makeId(),
      type: 'sheep',
      boughtAt: now - 45 * 60_000,
      lastProducedAt: now - 4 * 60_000,
      readyProducts: 4, // 羊毛已就绪！
      totalProduced: 4,
      x: 34,
      y: 59,
      facingLeft: false,
    },
    {
      id: makeId(),
      type: 'sheep',
      boughtAt: now - 30 * 60_000,
      lastProducedAt: now - 11 * 60_000,
      readyProducts: 0,
      totalProduced: 0,
      x: 46,
      y: 64,
      facingLeft: true,
    },
    {
      id: makeId(),
      type: 'sheep',
      boughtAt: now - 20 * 60_000,
      lastProducedAt: now - 14 * 60_000,
      readyProducts: 0,
      totalProduced: 0,
      x: 63,
      y: 79,
      facingLeft: false,
    },
  ];

  return {
    level: 2,
    exp: 120,
    shedLevel: 1,
    nestLevel: 1,
    feedStock: 85,
    animals,
    products: {
      rabbit: 0,
      sheep: 0,
      chicken: 0,
      cow: 0,
    },
    totalCollected: 0,
    lastSimulatedAt: now,
  };
}

export function getPastureCapacity(pasture: PastureState): {
  shedUsed: number;
  shedMax: number;
  nestUsed: number;
  nestMax: number;
} {
  const shedCfg = SHED_UPGRADES[Math.min(SHED_UPGRADES.length - 1, Math.max(0, pasture.shedLevel - 1))];
  const nestCfg = NEST_UPGRADES[Math.min(NEST_UPGRADES.length - 1, Math.max(0, pasture.nestLevel - 1))];

  let shedUsed = 0;
  let nestUsed = 0;
  for (const a of pasture.animals) {
    const cfg = PASTURE_ANIMAL_MAP[a.type];
    if (cfg?.habitat === 'shed') shedUsed++;
    else nestUsed++;
  }

  return {
    shedUsed,
    shedMax: shedCfg.capacity,
    nestUsed,
    nestMax: nestCfg.capacity,
  };
}

export function addPastureExp(pasture: PastureState, amount: number): { leveledUp: boolean } {
  pasture.exp += amount;
  let leveledUp = false;
  while (pasture.exp >= pastureExpForNextLevel(pasture.level)) {
    pasture.exp -= pastureExpForNextLevel(pasture.level);
    pasture.level += 1;
    leveledUp = true;
  }
  return { leveledUp };
}

/** 离线 + 实时模拟牧场动物生产与牧草消耗 */
export function tickPastureSimulation(state: GameState, now: number = Date.now()): boolean {
  if (!state.pasture) {
    state.pasture = createInitialPastureState(now);
    return true;
  }
  const pasture = state.pasture;
  let changed = false;

  const hasFeed = pasture.feedStock > 0;
  const speedMult = hasFeed ? 1.35 : 0.85;

  for (const animal of pasture.animals) {
    const cfg = PASTURE_ANIMAL_MAP[animal.type];
    if (!cfg) continue;
    const maxItems = cfg.batchYield * cfg.maxReadyBatches;
    if (animal.readyProducts >= maxItems) {
      animal.lastProducedAt = now;
      continue;
    }

    const intervalMs = Math.round((cfg.produceMinutes * 60_000) / speedMult);
    const elapsed = now - animal.lastProducedAt;
    if (elapsed >= intervalMs) {
      const batches = Math.floor(elapsed / intervalMs);
      const added = Math.min(maxItems - animal.readyProducts, batches * cfg.batchYield);
      if (added > 0) {
        animal.readyProducts += added;
        animal.totalProduced += added;
        animal.lastProducedAt += batches * intervalMs;
        if (pasture.feedStock > 0) {
          pasture.feedStock = Math.max(0, pasture.feedStock - batches * 3);
        }
        changed = true;
      }
    }
  }

  if (now - pasture.lastSimulatedAt > 60_000) {
    pasture.lastSimulatedAt = now;
    changed = true;
  }

  return changed;
}

export function getAnimalNextProduceInfo(
  animal: PastureAnimal,
  hasFeed: boolean,
  now: number
): { progress: number; remainingMs: number; isFull: boolean } {
  const cfg = PASTURE_ANIMAL_MAP[animal.type];
  const maxItems = cfg.batchYield * cfg.maxReadyBatches;
  if (animal.readyProducts >= maxItems) {
    return { progress: 1, remainingMs: 0, isFull: true };
  }
  const speedMult = hasFeed ? 1.35 : 0.85;
  const intervalMs = Math.round((cfg.produceMinutes * 60_000) / speedMult);
  const elapsed = Math.max(0, now - animal.lastProducedAt);
  const progress = Math.min(1, elapsed / intervalMs);
  const remainingMs = Math.max(0, intervalMs - elapsed);
  return { progress, remainingMs, isFull: false };
}

export function createNewPastureAnimal(type: PastureAnimalType, now: number = Date.now()): PastureAnimal {
  // Spawn gracefully inside the golden straw clearing (x: 28..72, y: 44..78)
  const x = Math.round(28 + Math.random() * 44);
  const y = Math.round(45 + Math.random() * 33);
  return {
    id: makeId(),
    type,
    boughtAt: now,
    lastProducedAt: now,
    readyProducts: 0,
    totalProduced: 0,
    x,
    y,
    facingLeft: Math.random() < 0.5,
  };
}
