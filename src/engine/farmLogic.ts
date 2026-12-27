import {
  CROP_MAP,
  CROPS,
  DOG_BREEDS,
  DOG_FOODS,
  EGG_INTERVAL_MS,
  FARM_ZONE_MAP,
  FARM_ZONES,
  FERTILIZER_CONFIG,
  HOUSE_UPGRADES,
  MAX_COOP_EGGS,
  PLOT_UNLOCK_RULES,
  SOIL_CONFIG,
  dogExpForNextLevel,
  expForNextLevel,
} from '../data/gameData';
import {
  DogFoodType,
  FarmLogEntry,
  FarmZoneId,
  FarmZoneState,
  FertilizerType,
  GameState,
  NeighborFarm,
  PlotState,
  SoilTier,
} from '../types';
import { createInitialPastureState, tickPastureSimulation } from './pastureLogic';

export const SAVE_KEY = 'retro_pixel_qq_farm_save_v1';
export const TOTAL_PLOTS = 18;

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function createEmptyPlot(index: number, unlocked: boolean, soil: SoilTier = 'normal'): PlotState {
  return {
    index,
    unlocked,
    soil,
    cropId: null,
    plantedAt: null,
    elapsedBonusMs: 0,
    season: 1,
    withered: false,
    hasDry: false,
    hasWeed: false,
    hasBug: false,
    fertilizerUsedThisSeason: 0,
    stolenCount: 0,
    stolenByPlayer: false,
    lastEventCheckAt: Date.now(),
    neglectPenalty: 0,
  };
}

export function createZonePlots(zoneId: FarmZoneId): PlotState[] {
  const cfg = FARM_ZONE_MAP[zoneId];
  const plots: PlotState[] = [];
  for (let i = 0; i < TOTAL_PLOTS; i++) {
    const unlocked = i < cfg.initialUnlockedPlots;
    const soil: SoilTier = unlocked && i < cfg.initialRedSoilCount ? 'red' : 'normal';
    plots.push(createEmptyPlot(i, unlocked, soil));
  }
  return plots;
}

export interface ManorBonuses {
  speedMult: number;
  yieldMult: number;
  sellMult: number;
  expMult: number;
  dryChanceMult: number;
}

/** 汇总计算庄园全局增益（农舍等级 + 庄园景观设施 + 当前分农场特性） */
export function getManorBonuses(state: GameState, zoneId?: FarmZoneId): ManorBonuses {
  const houseCfg = HOUSE_UPGRADES[Math.min(HOUSE_UPGRADES.length - 1, Math.max(0, (state.manor?.houseLevel || 1) - 1))];
  const facilities = state.manor?.facilities || [];
  const zoneCfg = zoneId ? FARM_ZONE_MAP[zoneId] : null;

  let speedAdd = houseCfg.speedBonus + (zoneCfg?.speedBonus || 0);
  let yieldAdd = zoneCfg?.yieldBonus || 0;
  let sellAdd = houseCfg.sellBonus;
  let expAdd = houseCfg.expBonus;
  let dryChanceMult = 1.0;

  if (facilities.includes('well')) dryChanceMult = 0.6;
  if (facilities.includes('pond')) yieldAdd += 0.08;
  if (facilities.includes('beehive')) speedAdd += 0.08;
  if (facilities.includes('arch')) expAdd += 0.12;
  if (facilities.includes('lantern')) sellAdd += 0.1;

  return {
    speedMult: 1 + speedAdd,
    yieldMult: 1 + yieldAdd,
    sellMult: 1 + sellAdd,
    expMult: 1 + expAdd,
    dryChanceMult,
  };
}

/** 计算当前地块作物生长所需的总毫秒数（考虑土地加速、多季提速、庄园与分农场增益） */
export function getPlotTotalGrowMs(plot: PlotState, extraSpeedMult = 1.0): number {
  if (!plot.cropId) return 0;
  const crop = CROP_MAP[plot.cropId];
  if (!crop) return 0;
  const soil = SOIL_CONFIG[plot.soil];
  const seasonFactor = plot.season > 1 ? 0.55 : 1.0;
  return Math.max(
    60_000,
    Math.round((crop.growMinutes * 60_000 * seasonFactor) / (soil.speedMult * extraSpeedMult))
  );
}

export interface PlotGrowthInfo {
  progress: number;
  stageIndex: number;
  isMature: boolean;
  remainingMs: number;
  totalMs: number;
  currentYield: number;
  maxYield: number;
}

export function getPlotGrowthInfo(
  plot: PlotState,
  now: number = Date.now(),
  extraSpeedMult = 1.0,
  extraYieldMult = 1.0
): PlotGrowthInfo {
  if (!plot.cropId || !plot.plantedAt || plot.withered) {
    return {
      progress: 0,
      stageIndex: 0,
      isMature: false,
      remainingMs: 0,
      totalMs: 0,
      currentYield: 0,
      maxYield: 0,
    };
  }
  const crop = CROP_MAP[plot.cropId];
  const soil = SOIL_CONFIG[plot.soil];
  const totalMs = getPlotTotalGrowMs(plot, extraSpeedMult);
  const elapsedMs = Math.max(0, now - plot.plantedAt + plot.elapsedBonusMs);
  const progress = Math.min(1, elapsedMs / totalMs);
  const isMature = progress >= 1;

  let stageIndex = 0;
  if (isMature) {
    stageIndex = crop.stages - 1;
  } else {
    if (plot.season > 1 && crop.stages >= 5) {
      const startStage = Math.max(2, crop.stages - 3);
      const span = crop.stages - 1 - startStage;
      stageIndex = startStage + Math.min(span - 1, Math.floor(progress * span));
    } else {
      stageIndex = Math.min(crop.stages - 2, Math.floor(progress * (crop.stages - 1)));
    }
  }

  const maxYield = Math.round(crop.baseYield * soil.yieldMult * extraYieldMult);
  const penalty = Math.min(Math.floor(maxYield * 0.2), plot.neglectPenalty);
  const currentYield = Math.max(Math.ceil(maxYield * 0.4), maxYield - penalty - plot.stolenCount);

  return {
    progress,
    stageIndex,
    isMature,
    remainingMs: Math.max(0, totalMs - elapsedMs),
    totalMs,
    currentYield,
    maxYield,
  };
}

export function formatRemainingTime(ms: number): string {
  if (ms <= 0) return '已成熟！';
  const totalSec = Math.ceil(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}时${String(m).padStart(2, '0')}分`;
  if (m > 0) return `${m}分${String(s).padStart(2, '0')}秒`;
  return `${s}秒`;
}

export function addExp(state: GameState, rawAmount: number): { leveledUp: boolean; newLevel: number; actualExp: number } {
  const bonuses = getManorBonuses(state, state.activeZoneId);
  const amount = Math.max(1, Math.round(rawAmount * bonuses.expMult));

  let exp = state.exp + amount;
  let level = state.level;
  let leveledUp = false;

  while (exp >= expForNextLevel(level)) {
    exp -= expForNextLevel(level);
    level += 1;
    leveledUp = true;
    const rewardCoins = level * 130;
    state.coins += rewardCoins;
    pushLog(state, {
      icon: '🎉',
      text: `恭喜升级到 Lv.${level}！获赠升级礼包 ${rewardCoins} 金币！`,
      type: 'level',
    });
  }

  state.exp = exp;
  state.level = level;
  return { leveledUp, newLevel: level, actualExp: amount };
}

/** 给看门狗加经验升级 */
export function addDogExp(state: GameState, amount: number): { dogLeveledUp: boolean; newDogLevel: number } {
  let exp = (state.dog.exp || 0) + amount;
  let level = state.dog.level || 1;
  let dogLeveledUp = false;

  while (level < 10 && exp >= dogExpForNextLevel(level)) {
    exp -= dogExpForNextLevel(level);
    level += 1;
    dogLeveledUp = true;
    pushLog(state, {
      icon: '🐶',
      text: `爱犬「${state.dog.name}」升到了 Lv.${level}！护院实力和寻宝手气大增！`,
      type: 'dog',
    });
  }

  state.dog.exp = exp;
  state.dog.level = level;
  return { dogLeveledUp, newDogLevel: level };
}

/** 狗狗寻宝抽奖（喂黄金营养大餐或定时触发） */
export function rollDogTreasure(state: GameState): string {
  const dogLv = state.dog.level || 1;
  state.dog.treasureCount = (state.dog.treasureCount || 0) + 1;
  state.dog.lastTreasureAt = Date.now();

  const roll = Math.random();
  if (roll < 0.42) {
    const coins = Math.round((95 + Math.random() * 110) * (1 + dogLv * 0.14));
    state.coins += coins;
    state.stats.totalEarned += coins;
    const msg = `「${state.dog.name}」在草丛里刨出一个沉甸甸的金币袋，赚了 +${coins} 金币！`;
    pushLog(state, { icon: '💰', text: msg, type: 'dog' });
    return `💰 刨出金币袋 +${coins}G！`;
  }
  if (roll < 0.76) {
    const fertType: FertilizerType = roll < 0.62 ? 'organic' : 'super';
    const qty = fertType === 'organic' ? 2 : 1;
    state.inventory.fertilizers[fertType] = (state.inventory.fertilizers[fertType] || 0) + qty;
    const label = FERTILIZER_CONFIG[fertType].name;
    const msg = `「${state.dog.name}」在田埂边叼回 ${qty} 包【${label}】，太机灵了！`;
    pushLog(state, { icon: '🧪', text: msg, type: 'dog' });
    return `🧪 叼回 ${label} ×${qty}！`;
  }
  const available = CROPS.filter((c) => c.unlockLevel <= state.level + 2);
  const picked = available[Math.floor(Math.random() * available.length)] || CROPS[1];
  const qty = 2;
  state.inventory.seeds[picked.id] = (state.inventory.seeds[picked.id] || 0) + qty;
  const msg = `「${state.dog.name}」摇着尾巴送来 ${qty} 颗【${picked.name}种子】！`;
  pushLog(state, { icon: '🌱', text: msg, type: 'dog' });
  return `🌱 叼回 ${picked.name}种子 ×${qty}！`;
}

/** 投喂指定狗狗粮食 */
export function feedDogWithFood(state: GameState, foodType: DogFoodType, now = Date.now()): {
  ok: boolean;
  reason?: string;
  treasureText?: string;
  dogLeveledUp?: boolean;
} {
  const cfg = DOG_FOODS[foodType];
  const stock = state.inventory.dogFoods[foodType] || 0;
  if (stock > 0) {
    state.inventory.dogFoods[foodType] = stock - 1;
  } else if (state.coins >= cfg.price) {
    state.coins -= cfg.price;
  } else {
    return { ok: false, reason: `金币和${cfg.name}都不足哦` };
  }

  // 同步旧字段
  state.inventory.dogFood = state.inventory.dogFoods.bone || 0;

  const base = Math.max(now, state.dog.fedUntil || now);
  state.dog.fedUntil = base + cfg.hours * 3600_000;
  state.dog.mood = Math.min(100, (state.dog.mood ?? 60) + cfg.moodGain);
  const { dogLeveledUp } = addDogExp(state, cfg.expGain);

  let treasureText: string | undefined;
  if (cfg.triggersTreasure) {
    treasureText = rollDogTreasure(state);
  }
  return { ok: true, treasureText, dogLeveledUp };
}

export function pushLog(
  state: GameState,
  entry: Omit<FarmLogEntry, 'id' | 'timestamp'>,
  timestamp = Date.now()
) {
  state.logs.unshift({
    id: uid(),
    timestamp,
    ...entry,
  });
  if (state.logs.length > 60) {
    state.logs = state.logs.slice(0, 60);
  }
}

function buildNeighborFarm(
  id: string,
  name: string,
  title: string,
  avatarColor: string,
  personality: NeighborFarm['personality'],
  bio: string,
  houseStyle: NeighborFarm['houseStyle'],
  dogBreed: NeighborFarm['dogBreed'],
  dogAlertness: number,
  unlockedCount: number,
  soilPool: SoilTier[],
  cropPool: string[],
  now: number
): NeighborFarm {
  const plots: PlotState[] = [];
  for (let i = 0; i < TOTAL_PLOTS; i++) {
    const unlocked = i < unlockedCount;
    const soil = unlocked ? soilPool[i % soilPool.length] : 'normal';
    const plot = createEmptyPlot(i, unlocked, soil);
    if (unlocked) {
      const cropId = cropPool[i % cropPool.length];
      const crop = CROP_MAP[cropId];
      plot.cropId = cropId;
      const growMs = crop.growMinutes * 60_000;
      const r = (i * 0.29 + (id.charCodeAt(0) % 7) * 0.13) % 1;
      if (i % 3 === 0) {
        plot.plantedAt = now - growMs - 5 * 60_000;
      } else {
        plot.plantedAt = now - Math.floor(growMs * (0.25 + r * 0.72));
      }
      if (personality === 'prankster') {
        plot.hasWeed = i % 2 === 0;
        plot.hasBug = i % 3 === 1;
        plot.hasDry = i % 4 === 0;
      } else if (personality === 'diligent') {
        plot.hasDry = i % 4 === 1;
        plot.hasWeed = i % 5 === 2;
      } else if (personality === 'friendly') {
        plot.hasDry = i % 5 === 0;
      } else {
        plot.hasBug = i % 4 === 2;
      }
    }
    plots.push(plot);
  }

  return {
    id,
    name,
    title,
    avatarColor,
    personality,
    bio,
    houseStyle,
    dogBreed,
    dogAlertness,
    plots,
    lastSimulatedAt: now,
  };
}

export function createInitialZones(now: number): Record<FarmZoneId, FarmZoneState> {
  const sunnyPlots = createZonePlots('sunny');
  sunnyPlots[0].cropId = 'white_radish';
  sunnyPlots[0].plantedAt = now - 50 * 60_000;

  sunnyPlots[1].cropId = 'white_radish';
  sunnyPlots[1].plantedAt = now - 48 * 60_000;

  sunnyPlots[2].cropId = 'scallion';
  sunnyPlots[2].plantedAt = now - 13 * 60_000;
  sunnyPlots[2].hasDry = true;

  sunnyPlots[3].cropId = 'white_radish';
  sunnyPlots[3].plantedAt = now - 22 * 60_000;
  sunnyPlots[3].hasWeed = true;

  sunnyPlots[4].cropId = 'scallion';
  sunnyPlots[4].plantedAt = now - 4 * 60_000;
  sunnyPlots[4].hasBug = true;

  return {
    sunny: { id: 'sunny', unlocked: true, plots: sunnyPlots },
    sakura: { id: 'sakura', unlocked: false, plots: createZonePlots('sakura') },
    harbor: { id: 'harbor', unlocked: false, plots: createZonePlots('harbor') },
  };
}

export function createInitialGameState(): GameState {
  const now = Date.now();
  const zones = createInitialZones(now);

  const neighbors: NeighborFarm[] = [
    buildNeighborFarm(
      'uncle_wang',
      '王大叔',
      '憨厚老农',
      '#e67e22',
      'diligent',
      '种满萝卜和玉米，老忘收菜，大黄狗总在打盹~',
      'classic',
      'yellow',
      0.2,
      12,
      ['normal', 'normal', 'red'],
      ['white_radish', 'carrot', 'corn', 'potato'],
      now
    ),
    buildNeighborFarm(
      'xiaomei',
      '小美',
      '花房姑娘',
      '#eb2f96',
      'friendly',
      '爱种草莓、番茄和玫瑰，常来帮你浇水除草！',
      'windmill',
      'corgi',
      0.28,
      12,
      ['normal', 'red', 'red'],
      ['tomato', 'strawberry', 'rose', 'carrot'],
      now
    ),
    buildNeighborFarm(
      'aqiang',
      '阿强',
      '偷菜顽童',
      '#1890ff',
      'prankster',
      '爱来你家顺萝卜放毛毛虫，自己地里杂草满天飞。',
      'classic',
      'husky',
      0.24,
      10,
      ['normal'],
      ['scallion', 'white_radish', 'corn', 'eggplant'],
      now
    ),
    buildNeighborFarm(
      'grandma_chen',
      '陈婆婆',
      '金土大师',
      '#722ed1',
      'master',
      '全村最早铺上黑土和金土的传奇老农，大南瓜价值连城！',
      'pumpkin',
      'husky',
      0.42,
      15,
      ['red', 'black', 'gold'],
      ['pumpkin', 'rose', 'strawberry', 'eggplant'],
      now
    ),
  ];

  const state: GameState = {
    version: 2,
    farmName: '经典2009农场',
    signText: '哥种的不是萝卜\n是寂寞',
    level: 1,
    exp: 0,
    coins: 280,
    activeZoneId: 'sunny',
    zones,
    plots: zones.sunny.plots,
    manor: {
      houseLevel: 1,
      facilities: [],
      coopEggsReady: 0,
      lastEggCheckAt: now,
    },
    pasture: createInitialPastureState(now),
    inventory: {
      seeds: {
        pasture_grass: 4,
        white_radish: 3,
        cabbage: 2,
      },
      fruits: {},
      lockedFruits: {},
      fertilizers: {
        normal: 3,
        organic: 1,
        super: 0,
      },
      dogFood: 2,
      dogFoods: {
        bone: 2,
        steak: 0,
        feast: 0,
      },
    },
    dog: {
      name: '大黄',
      breed: 'yellow',
      level: 1,
      exp: 0,
      mood: 80,
      fedUntil: now + 6 * 3600_000,
      lastPetAt: 0,
      lastTreasureAt: now,
      caughtCount: 0,
      treasureCount: 0,
    },
    decorations: {
      houseStyle: 'classic',
      unlockedHouses: ['classic'],
      unlockedDogs: ['yellow'],
      weatherTheme: 'auto',
      farmerAvatar: 'classic',
    },
    neighbors,
    logs: [],
    stats: {
      totalHarvested: 0,
      totalEarned: 0,
      totalStolenFromNeighbors: 0,
      totalHelpedNeighbors: 0,
      totalEggsCollected: 0,
      discoveredCrops: ['white_radish', 'scallion'],
    },
    lastSavedAt: now,
    lastNpcVisitAt: now,
    soundEnabled: true,
  };

  pushLog(
    state,
    {
      icon: '🌾',
      text: '欢迎来到 2.5D 复古像素庄园！你可以升级农舍、布置池塘鸡舍、喂养爱犬寻宝，甚至购置樱花梯田与金秋海湾分农场！',
      type: 'system',
    },
    now
  );

  return state;
}

/** 定期模拟：所有分农场照料事件 + 散养鸡舍产蛋 + 狗狗离线巡逻 + NPC串门 */
export function tickFarmSimulation(state: GameState, now: number = Date.now()): boolean {
  let changed = false;

  // 1. 模拟所有已解锁分农场的随机照料事件
  for (const zCfg of FARM_ZONES) {
    const zone = state.zones[zCfg.id];
    if (!zone || !zone.unlocked) continue;
    const bonuses = getManorBonuses(state, zCfg.id);

    for (const plot of zone.plots) {
      if (!plot.unlocked || !plot.cropId || plot.withered) continue;
      const info = getPlotGrowthInfo(plot, now, bonuses.speedMult, bonuses.yieldMult);
      if (info.isMature) continue;

      const elapsedSinceCheck = now - plot.lastEventCheckAt;
      if (elapsedSinceCheck >= 8 * 60_000) {
        const checks = Math.min(3, Math.floor(elapsedSinceCheck / (8 * 60_000)));
        plot.lastEventCheckAt = now;
        for (let c = 0; c < checks; c++) {
          const roll = Math.random();
          if (roll < 0.16 * bonuses.dryChanceMult && !plot.hasDry) {
            plot.hasDry = true;
            changed = true;
          } else if (roll < 0.28 && !plot.hasWeed) {
            plot.hasWeed = true;
            changed = true;
          } else if (roll < 0.38 && !plot.hasBug) {
            plot.hasBug = true;
            changed = true;
          }
        }
      }
    }
  }

  // 2. 散养鸡舍定时产土鸡蛋
  if (state.manor.facilities.includes('coop')) {
    const elapsedEgg = now - (state.manor.lastEggCheckAt || now);
    if (elapsedEgg >= EGG_INTERVAL_MS) {
      const produced = Math.floor(elapsedEgg / EGG_INTERVAL_MS);
      state.manor.lastEggCheckAt = now - (elapsedEgg % EGG_INTERVAL_MS);
      const nextCount = Math.min(MAX_COOP_EGGS, state.manor.coopEggsReady + produced);
      if (nextCount !== state.manor.coopEggsReady) {
        state.manor.coopEggsReady = nextCount;
        changed = true;
      }
    }
  }

  // 3. 吃饱且开心的高级狗狗每隔 45 分钟有概率自动寻宝一次！
  if (state.dog.fedUntil > now && now - (state.dog.lastTreasureAt || 0) >= 45 * 60_000) {
    state.dog.lastTreasureAt = now;
    if (Math.random() < 0.45 + (state.dog.level || 1) * 0.05) {
      rollDogTreasure(state);
      changed = true;
    }
  }

  // 4. NPC 串门互动（作用于当前主农场 sunny）
  const visitInterval = 18 * 60_000;
  const elapsedVisit = now - state.lastNpcVisitAt;
  if (elapsedVisit >= visitInterval) {
    const visitCount = Math.min(3, Math.floor(elapsedVisit / visitInterval));
    state.lastNpcVisitAt = now;
    changed = true;

    const mainPlots = state.zones.sunny.plots;
    const sunnyBonuses = getManorBonuses(state, 'sunny');

    for (let v = 0; v < visitCount; v++) {
      const npc = state.neighbors[Math.floor(Math.random() * state.neighbors.length)];
      const maturePlots = mainPlots.filter(
        (p) => p.unlocked && p.cropId && !p.withered && getPlotGrowthInfo(p, now, sunnyBonuses.speedMult, sunnyBonuses.yieldMult).isMature
      );
      const needyPlots = mainPlots.filter(
        (p) => p.unlocked && p.cropId && !p.withered && (p.hasDry || p.hasWeed || p.hasBug)
      );

      if (npc.personality === 'friendly' && needyPlots.length > 0) {
        const target = needyPlots[0];
        if (target.hasDry) target.hasDry = false;
        else if (target.hasWeed) target.hasWeed = false;
        else target.hasBug = false;
        pushLog(state, {
          icon: '💧',
          text: `好邻居「${npc.name}」来串门，顺手帮你照料了第 ${target.index + 1} 块地，真暖心！`,
          type: 'help',
        });
      } else if (maturePlots.length > 0 && Math.random() < 0.65) {
        const target = maturePlots[Math.floor(Math.random() * maturePlots.length)];
        const crop = CROP_MAP[target.cropId!];
        const dogFed = state.dog.fedUntil > now;
        const dogInfo = DOG_BREEDS[state.dog.breed];
        const catchRate = Math.min(0.98, dogInfo.catchBonus + ((state.dog.level || 1) - 1) * 0.02);

        if (dogFed && Math.random() < catchRate) {
          const fine = Math.round((20 + Math.random() * 28) * (1 + ((state.dog.level || 1) - 1) * 0.15));
          state.coins += fine;
          state.dog.caughtCount += 1;
          addDogExp(state, 18);
          pushLog(state, {
            icon: '🐶',
            text: `「${npc.name}」想偷你的${crop.name}，被 Lv.${state.dog.level}「${state.dog.name}」当场咬住裤脚！吓得掉了 ${fine} 金币逃跑了~`,
            type: 'dog',
          });
        } else if (target.stolenCount < 3) {
          target.stolenCount += 1;
          pushLog(state, {
            icon: '🕵️',
            text: `「${npc.name}」趁${dogFed ? state.dog.name + '打盹' : state.dog.name + '饿肚子'}，悄悄顺走你 1 个${crop.name}，还留了个鬼脸！`,
            type: 'steal',
          });
        }
      } else if (npc.personality === 'prankster') {
        const growing = mainPlots.filter(
          (p) =>
            p.unlocked &&
            p.cropId &&
            !p.withered &&
            !getPlotGrowthInfo(p, now, sunnyBonuses.speedMult, sunnyBonuses.yieldMult).isMature &&
            !p.hasBug
        );
        if (growing.length > 0) {
          const t = growing[Math.floor(Math.random() * growing.length)];
          t.hasBug = true;
          pushLog(state, {
            icon: '🐛',
            text: `调皮鬼「${npc.name}」溜进农场往你第 ${t.index + 1} 块地放了只毛毛虫，快去他家顺两根菜报仇！`,
            type: 'steal',
          });
        }
      }
    }
  }

  // 5. 邻居农场自动轮作
  for (const nb of state.neighbors) {
    if (now - nb.lastSimulatedAt < 10 * 60_000) continue;
    nb.lastSimulatedAt = now;
    changed = true;

    const cropPools: Record<string, string[]> = {
      uncle_wang: ['white_radish', 'carrot', 'cabbage', 'wheat', 'corn', 'potato'],
      xiaomei: ['tomato', 'strawberry', 'rose', 'pea', 'apple'],
      aqiang: ['pasture_grass', 'rice', 'chili', 'corn', 'eggplant'],
      grandma_chen: ['pumpkin', 'apple', 'jujube', 'rose', 'strawberry'],
    };
    const pool = cropPools[nb.id] || ['white_radish', 'carrot'];

    for (const p of nb.plots) {
      if (!p.unlocked) continue;
      if (!p.cropId) {
        p.cropId = pool[Math.floor(Math.random() * pool.length)];
        p.plantedAt = now - Math.floor(Math.random() * 25 * 60_000);
        p.stolenByPlayer = false;
        p.stolenCount = 0;
        continue;
      }
      const info = getPlotGrowthInfo(p, now);
      if (info.isMature && p.stolenByPlayer && p.plantedAt && now - p.plantedAt > info.totalMs + 25 * 60_000) {
        p.cropId = pool[Math.floor(Math.random() * pool.length)];
        p.plantedAt = now;
        p.stolenByPlayer = false;
        p.stolenCount = 0;
        p.hasDry = Math.random() < 0.25;
        p.hasWeed = Math.random() < (nb.personality === 'prankster' ? 0.55 : 0.2);
        p.hasBug = Math.random() < (nb.personality === 'prankster' ? 0.45 : 0.15);
      }
    }
  }

  if (tickPastureSimulation(state, now)) {
    changed = true;
  }

  return changed;
}

/** 读取并无损迁移旧版本存档 */
export function loadGameState(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed) return createInitialGameState();

    const now = Date.now();
    // 迁移多农场 zones（完美保留老存档的 18 块地）
    if (!parsed.zones || !parsed.zones.sunny) {
      const legacyPlots = Array.isArray(parsed.plots) && parsed.plots.length === TOTAL_PLOTS
        ? parsed.plots
        : createZonePlots('sunny');
      parsed.zones = {
        sunny: { id: 'sunny', unlocked: true, plots: legacyPlots },
        sakura: { id: 'sakura', unlocked: false, plots: createZonePlots('sakura') },
        harbor: { id: 'harbor', unlocked: false, plots: createZonePlots('harbor') },
      };
      parsed.activeZoneId = 'sunny';
    }
    if (!parsed.activeZoneId || !parsed.zones[parsed.activeZoneId]?.unlocked) {
      parsed.activeZoneId = 'sunny';
    }
    parsed.plots = parsed.zones.sunny.plots;

    // 迁移庄园建设
    if (!parsed.manor) {
      parsed.manor = {
        houseLevel: 1,
        facilities: [],
        coopEggsReady: 0,
        lastEggCheckAt: now,
      };
    }

    // 迁移多种狗粮 & 狗狗养成属性
    if (!parsed.inventory.dogFoods) {
      parsed.inventory.dogFoods = {
        bone: Math.max(1, parsed.inventory.dogFood || 0),
        steak: 0,
        feast: 0,
      };
    }
    if (!parsed.inventory.lockedFruits) {
      parsed.inventory.lockedFruits = {};
    }
    if (parsed.dog.level === undefined) parsed.dog.level = 1;
    if (parsed.dog.exp === undefined) parsed.dog.exp = 0;
    if (parsed.dog.mood === undefined) parsed.dog.mood = 80;
    if (parsed.dog.lastPetAt === undefined) parsed.dog.lastPetAt = 0;
    if (parsed.dog.lastTreasureAt === undefined) parsed.dog.lastTreasureAt = now;
    if (parsed.dog.treasureCount === undefined) parsed.dog.treasureCount = 0;

    if (!parsed.neighbors || parsed.neighbors.length === 0) {
      parsed.neighbors = createInitialGameState().neighbors;
    }
    if (!parsed.decorations) {
      parsed.decorations = createInitialGameState().decorations;
    }
    if (!parsed.decorations.farmerAvatar) {
      parsed.decorations.farmerAvatar = 'classic';
    }
    if (!parsed.signText) {
      parsed.signText = '哥种的不是萝卜\n是寂寞';
    }
    if (!parsed.pasture) {
      parsed.pasture = createInitialPastureState(now);
    }
    if (!parsed.stats) {
      parsed.stats = createInitialGameState().stats;
    }
    if (parsed.stats.totalEggsCollected === undefined) {
      parsed.stats.totalEggsCollected = 0;
    }

    parsed.version = 2;
    tickFarmSimulation(parsed, now);
    return parsed;
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: GameState) {
  try {
    state.lastSavedAt = Date.now();
    // 保持 plots 与 sunny 同步
    if (state.zones?.sunny) {
      state.plots = state.zones.sunny.plots;
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function getPlotUnlockInfo(index: number) {
  return PLOT_UNLOCK_RULES[index] || { level: 99, cost: 99999 };
}

export function getAllCropIds(): string[] {
  return CROPS.map((c) => c.id);
}
