import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CROP_MAP,
  CROPS,
  DOG_BREEDS,
  DOG_FOODS,
  EGG_SELL_PRICE,
  FARM_ZONE_MAP,
  FARM_ZONES,
  FERTILIZER_CONFIG,
  HOUSE_STYLES,
  HOUSE_UPGRADES,
  MANOR_FACILITY_MAP,
  SOIL_CONFIG,
  expForNextLevel,
} from './data/gameData';
import {
  addDogExp,
  addExp,
  createInitialGameState,
  feedDogWithFood,
  getManorBonuses,
  getPlotGrowthInfo,
  getPlotUnlockInfo,
  loadGameState,
  pushLog,
  saveGameState,
  tickFarmSimulation,
  uid,
} from './engine/farmLogic';
import { CropIcon } from './engine/pixelSprites';
import { FarmScene } from './components/FarmScene';
import { PastureScene } from './components/PastureScene';
import { NEST_UPGRADES, PASTURE_ANIMAL_MAP, SHED_UPGRADES } from './data/pastureData';
import {
  addPastureExp,
  createInitialPastureState,
  createNewPastureAnimal,
  getPastureCapacity,
} from './engine/pastureLogic';
import {
  AlmanacModal,
  BarnModal,
  DogModal,
  LogModal,
  ManorModal,
  NeighborSidebar,
  ShopModal,
} from './components/ModalsAndSidebar';
import {
  DogBreed,
  DogFoodType,
  FarmZoneId,
  FertilizerType,
  FloatingText,
  FlyingFruit,
  GameState,
  HouseStyle,
  ManorFacilityId,
  PastureAnimalType,
  ToolType,
  WeatherTheme,
} from './types';
import { sound } from './utils/sound';

const WEATHER_ORDER: WeatherTheme[] = ['auto', 'day', 'sunset', 'night'];
const WEATHER_LABELS: Record<WeatherTheme, string> = {
  auto: '🌤️ 自动',
  day: '☀️ 白天',
  sunset: '🌇 夕阳',
  night: '🌙 星夜',
};

type ModalKind = 'shop' | 'barn' | 'log' | 'almanac' | 'manor' | 'dog' | null;

export default function App() {
  const [state, setState] = useState<GameState>(() => {
    const loaded = loadGameState();
    sound.enabled = loaded.soundEnabled;
    return loaded;
  });
  const [now, setNow] = useState<number>(() => Date.now());
  const [selectedTool, setSelectedTool] = useState<ToolType>('hand');
  const [selectedSeedId, setSelectedSeedId] = useState<string>('white_radish');
  const [selectedFertilizer, setSelectedFertilizer] = useState<FertilizerType>('normal');
  const [activeNeighborId, setActiveNeighborId] = useState<string | null>(null);
  const [activeScene, setActiveScene] = useState<'farm' | 'pasture'>('farm');
  const [openModal, setOpenModal] = useState<ModalKind>(null);
  const [manorInitialTab, setManorInitialTab] = useState<'house' | 'facilities' | 'zones'>('house');
  const [unreadLogs, setUnreadLogs] = useState<number>(1);

  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [flyingFruits, setFlyingFruits] = useState<FlyingFruit[]>([]);
  const barnBtnRef = useRef<HTMLButtonElement | null>(null);

  const spawnFloat = useCallback((x: number, y: number, text: string, color = '#ffe082') => {
    const id = uid();
    setFloatingTexts((prev) => [...prev.slice(-18), { id, x, y, text, color, createdAt: Date.now() }]);
    setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
    }, 1180);
  }, []);

  const spawnFlyingFruit = useCallback((cropId: string, startX: number, startY: number) => {
    const barnRect = barnBtnRef.current?.getBoundingClientRect();
    const targetX = barnRect ? barnRect.left + barnRect.width / 2 : window.innerWidth - 160;
    const targetY = barnRect ? barnRect.top + barnRect.height / 2 : 34;
    const id = uid();
    setFlyingFruits((prev) => [
      ...prev.slice(-14),
      { id, cropId, startX, startY, targetX, targetY, createdAt: Date.now() },
    ]);
    setTimeout(() => {
      setFlyingFruits((prev) => prev.filter((item) => item.id !== id));
    }, 760);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      setState((prev) => {
        const clone: GameState = JSON.parse(JSON.stringify(prev));
        const prevLogCount = clone.logs.length;
        const changed = tickFarmSimulation(clone, t);
        if (!changed) return prev;
        if (clone.logs.length > prevLogCount) {
          setUnreadLogs((n) => n + (clone.logs.length - prevLogCount));
        }
        saveGameState(clone);
        return clone;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        setOpenModal(null);
        return;
      }
      const homeMap: Record<string, ToolType> = {
        '1': 'hand',
        '2': 'seed',
        '3': 'water',
        '4': 'weed',
        '5': 'bug',
        '6': 'fertilizer',
        '7': 'shovel',
        '8': 'upgrade',
      };
      const nbMap: Record<string, ToolType> = {
        '1': 'hand',
        '2': 'water',
        '3': 'weed',
        '4': 'bug',
        '5': 'prank_weed',
        '6': 'prank_bug',
      };
      const target = activeNeighborId ? nbMap[e.key] : homeMap[e.key];
      if (target) {
        sound.playClick();
        setSelectedTool(target);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeNeighborId]);

  const mutateState = useCallback((updater: (draft: GameState) => void) => {
    setState((prev) => {
      const draft: GameState = JSON.parse(JSON.stringify(prev));
      updater(draft);
      saveGameState(draft);
      return draft;
    });
  }, []);

  const activeNeighbor = activeNeighborId
    ? state.neighbors.find((n) => n.id === activeNeighborId) || null
    : null;

  // 防御 HMR 热更新后内存中保留了旧版本 state 结构
  useEffect(() => {
    if (!state.zones || !state.manor || !state.inventory?.dogFoods) {
      setState(loadGameState());
    }
  }, [state]);

  const safeZones = state.zones || {
    sunny: { id: 'sunny' as FarmZoneId, unlocked: true, plots: state.plots },
    sakura: { id: 'sakura' as FarmZoneId, unlocked: false, plots: [] },
    harbor: { id: 'harbor' as FarmZoneId, unlocked: false, plots: [] },
  };
  const safeActiveZoneId: FarmZoneId = state.activeZoneId && safeZones[state.activeZoneId] ? state.activeZoneId : 'sunny';
  const currentZone = safeZones[safeActiveZoneId] || safeZones.sunny;
  const safeManor = state.manor || { houseLevel: 1, facilities: [], coopEggsReady: 0, lastEggCheckAt: now };
  const safePasture = state.pasture || createInitialPastureState(now);
  const currentBonuses = getManorBonuses(state, safeActiveZoneId);

  // ==========================================
  // 核心：自家（当前分农场）& 邻居土地点击交互
  // ==========================================
  const handlePlotAction = useCallback(
    (plotIndex: number, cx: number, cy: number) => {
      const t = Date.now();

      if (activeNeighborId) {
        mutateState((draft) => {
          const nb = draft.neighbors.find((n) => n.id === activeNeighborId);
          if (!nb) return;
          const plot = nb.plots[plotIndex];
          if (!plot || !plot.unlocked) return;

          if (selectedTool === 'water') {
            if (!plot.hasDry) return;
            plot.hasDry = false;
            draft.stats.totalHelpedNeighbors += 1;
            const { leveledUp, actualExp } = addExp(draft, 5);
            sound.playWater();
            if (leveledUp) sound.playLevelUp();
            spawnFloat(cx, cy, `💧 帮浇水 +${actualExp}经验`, '#81d4fa');
            return;
          }
          if (selectedTool === 'weed') {
            if (!plot.hasWeed) return;
            plot.hasWeed = false;
            draft.coins += 5;
            draft.stats.totalHelpedNeighbors += 1;
            const { leveledUp, actualExp } = addExp(draft, 6);
            sound.playWeed();
            if (leveledUp) sound.playLevelUp();
            spawnFloat(cx, cy, `🌿 帮除草 +5G +${actualExp}经验`, '#a5d6a7');
            return;
          }
          if (selectedTool === 'bug') {
            if (!plot.hasBug) return;
            plot.hasBug = false;
            draft.coins += 6;
            draft.stats.totalHelpedNeighbors += 1;
            const { leveledUp, actualExp } = addExp(draft, 6);
            sound.playBug();
            if (leveledUp) sound.playLevelUp();
            spawnFloat(cx, cy, `🐛 帮杀虫 +6G +${actualExp}经验`, '#c5e1a5');
            return;
          }
          if (selectedTool === 'prank_weed') {
            if (!plot.cropId || plot.withered || plot.hasWeed) return;
            plot.hasWeed = true;
            sound.playWeed();
            spawnFloat(cx, cy, '😈 悄悄种了棵野草~', '#ffcc80');
            return;
          }
          if (selectedTool === 'prank_bug') {
            if (!plot.cropId || plot.withered || plot.hasBug) return;
            plot.hasBug = true;
            sound.playBug();
            spawnFloat(cx, cy, '😈 放了只毛毛虫！', '#ffcc80');
            return;
          }

          if (selectedTool === 'hand') {
            if (!plot.cropId || plot.withered) return;
            const info = getPlotGrowthInfo(plot, t);
            if (!info.isMature) {
              sound.playError();
              spawnFloat(cx, cy, '还没熟呢，再等等~', '#ffe0b2');
              return;
            }
            if (plot.stolenByPlayer) {
              sound.playError();
              spawnFloat(cx, cy, '这块已经顺过啦！', '#cfd8dc');
              return;
            }
            if (Math.random() < nb.dogAlertness) {
              plot.stolenByPlayer = true;
              const fine = Math.min(draft.coins, 12 + Math.floor(Math.random() * 14));
              draft.coins -= fine;
              sound.playBitten();
              spawnFloat(cx, cy, `🐶 被${nb.name}家的狗咬了！-${fine}G`, '#ff8a80');
              pushLog(draft, {
                icon: '🐶',
                text: `去「${nb.name}」家偷菜被看门狗发现了，慌忙逃跑掉了 ${fine} 金币！`,
                type: 'dog',
              });
              return;
            }

            const crop = CROP_MAP[plot.cropId];
            const stealQty = Math.random() < 0.35 ? 2 : 1;
            plot.stolenByPlayer = true;
            plot.stolenCount += stealQty;
            draft.inventory.fruits[crop.id] = (draft.inventory.fruits[crop.id] || 0) + stealQty;
            draft.stats.totalStolenFromNeighbors += stealQty;
            if (!draft.stats.discoveredCrops.includes(crop.id)) {
              draft.stats.discoveredCrops.push(crop.id);
            }
            const { leveledUp } = addExp(draft, 5);
            sound.playSteal();
            if (leveledUp) sound.playLevelUp();
            spawnFlyingFruit(crop.id, cx, cy);
            spawnFloat(cx, cy, `🖐️ 顺走 ${crop.name} ×${stealQty}！`, '#fff176');
            pushLog(draft, {
              icon: '🖐️',
              text: `去「${nb.name}」家成功偷到 ${stealQty} 个${crop.name}，真香！`,
              type: 'steal',
            });
          }
        });
        return;
      }

      // ---------- 自家当前分农场操作 ----------
      mutateState((draft) => {
        const zone = draft.zones[draft.activeZoneId] || draft.zones.sunny;
        const bonuses = getManorBonuses(draft, zone.id);
        const plot = zone.plots[plotIndex];
        if (!plot) return;

        if (!plot.unlocked) {
          const rule = getPlotUnlockInfo(plotIndex);
          if (draft.level < rule.level) {
            sound.playError();
            spawnFloat(cx, cy, `需要 Lv.${rule.level} 才能开垦`, '#ffab91');
            return;
          }
          if (draft.coins < rule.cost) {
            sound.playError();
            spawnFloat(cx, cy, `金币不足（需要 ${rule.cost}G）`, '#ffab91');
            return;
          }
          draft.coins -= rule.cost;
          plot.unlocked = true;
          const { leveledUp } = addExp(draft, 25);
          sound.playLevelUp();
          if (leveledUp) sound.playLevelUp();
          spawnFloat(cx, cy, `⛏️ 成功开垦第 ${plotIndex + 1} 块地！`, '#b9f6ca');
          pushLog(draft, {
            icon: '🌱',
            text: `在「${FARM_ZONE_MAP[zone.id].shortName}」花费 ${rule.cost} 金币开垦了第 ${plotIndex + 1} 块新土地！`,
            type: 'system',
          });
          return;
        }

        if (selectedTool === 'upgrade') {
          const curSoil = SOIL_CONFIG[plot.soil];
          if (!curSoil.nextTier) {
            sound.playError();
            spawnFloat(cx, cy, '已是最高级金土地！', '#ffe57f');
            return;
          }
          const nextSoil = SOIL_CONFIG[curSoil.nextTier];
          if (draft.level < nextSoil.unlockLevel) {
            sound.playError();
            spawnFloat(cx, cy, `升级${nextSoil.name}需 Lv.${nextSoil.unlockLevel}`, '#ffab91');
            return;
          }
          if (draft.coins < nextSoil.upgradeCost) {
            sound.playError();
            spawnFloat(cx, cy, `金币不足（需 ${nextSoil.upgradeCost}G）`, '#ffab91');
            return;
          }
          draft.coins -= nextSoil.upgradeCost;
          plot.soil = curSoil.nextTier;
          const { leveledUp } = addExp(draft, 30);
          sound.playLevelUp();
          if (leveledUp) sound.playLevelUp();
          spawnFloat(cx, cy, `✨ 升级为 ${nextSoil.name}！`, '#ffe57f');
          pushLog(draft, {
            icon: '✨',
            text: `第 ${plotIndex + 1} 块地成功升级为「${nextSoil.name}」（${nextSoil.desc}）！`,
            type: 'system',
          });
          return;
        }

        if (selectedTool === 'shovel') {
          if (!plot.cropId) return;
          if (!plot.withered) {
            sound.playError();
            spawnFloat(cx, cy, '作物还在生长中，收完再铲哦~', '#ffe0b2');
            return;
          }
          plot.cropId = null;
          plot.plantedAt = null;
          plot.elapsedBonusMs = 0;
          plot.withered = false;
          plot.season = 1;
          plot.hasDry = false;
          plot.hasWeed = false;
          plot.hasBug = false;
          plot.fertilizerUsedThisSeason = 0;
          plot.stolenCount = 0;
          plot.neglectPenalty = 0;
          const { leveledUp, actualExp } = addExp(draft, 3);
          sound.playShovel();
          if (leveledUp) sound.playLevelUp();
          spawnFloat(cx, cy, `⛏️ 翻地完成 +${actualExp}经验`, '#d7ccc8');
          return;
        }

        if (selectedTool === 'seed') {
          if (plot.withered) {
            sound.playError();
            spawnFloat(cx, cy, '请先用「铲子」翻除枯枝哦', '#ffccbc');
            return;
          }
          if (plot.cropId) return;
          const crop = CROP_MAP[selectedSeedId];
          if (!crop) return;
          let count = draft.inventory.seeds[selectedSeedId] || 0;
          if (count <= 0) {
            if (draft.level >= crop.unlockLevel && draft.coins >= crop.seedPrice) {
              draft.coins -= crop.seedPrice;
              count = 1;
            } else {
              sound.playError();
              spawnFloat(cx, cy, `${crop.name}种子不足，去商店买点吧！`, '#ffab91');
              return;
            }
          } else {
            draft.inventory.seeds[selectedSeedId] = count - 1;
          }

          plot.cropId = crop.id;
          plot.plantedAt = t;
          plot.elapsedBonusMs = 0;
          plot.season = 1;
          plot.withered = false;
          plot.hasDry = false;
          plot.hasWeed = false;
          plot.hasBug = false;
          plot.fertilizerUsedThisSeason = 0;
          plot.stolenCount = 0;
          plot.neglectPenalty = 0;
          plot.lastEventCheckAt = t;
          if (!draft.stats.discoveredCrops.includes(crop.id)) {
            draft.stats.discoveredCrops.push(crop.id);
          }
          sound.playPlant();
          spawnFloat(cx, cy, `🌱 种下 ${crop.name}！`, '#b9f6ca');
          return;
        }

        if (selectedTool === 'water') {
          if (!plot.hasDry) return;
          plot.hasDry = false;
          const { leveledUp, actualExp } = addExp(draft, 4);
          sound.playWater();
          if (leveledUp) sound.playLevelUp();
          spawnFloat(cx, cy, `💧 浇水 +${actualExp}经验`, '#81d4fa');
          return;
        }
        if (selectedTool === 'weed') {
          if (!plot.hasWeed) return;
          plot.hasWeed = false;
          draft.coins += 4;
          const { leveledUp, actualExp } = addExp(draft, 5);
          sound.playWeed();
          if (leveledUp) sound.playLevelUp();
          spawnFloat(cx, cy, `🌿 除草 +4G +${actualExp}经验`, '#a5d6a7');
          return;
        }
        if (selectedTool === 'bug') {
          if (!plot.hasBug) return;
          plot.hasBug = false;
          draft.coins += 5;
          const { leveledUp, actualExp } = addExp(draft, 5);
          sound.playBug();
          if (leveledUp) sound.playLevelUp();
          spawnFloat(cx, cy, `🐛 杀虫 +5G +${actualExp}经验`, '#c5e1a5');
          return;
        }

        if (selectedTool === 'fertilizer') {
          if (!plot.cropId || plot.withered) return;
          const info = getPlotGrowthInfo(plot, t, bonuses.speedMult, bonuses.yieldMult);
          if (info.isMature) {
            sound.playError();
            spawnFloat(cx, cy, '已经成熟啦，快收获吧！', '#ffe57f');
            return;
          }
          if (plot.fertilizerUsedThisSeason >= 2) {
            sound.playError();
            spawnFloat(cx, cy, '本季最多施肥 2 次哦', '#ffcc80');
            return;
          }
          const stock = draft.inventory.fertilizers[selectedFertilizer] || 0;
          if (stock <= 0) {
            sound.playError();
            spawnFloat(cx, cy, '化肥用完啦，去商店补货！', '#ffab91');
            return;
          }
          const cfg = FERTILIZER_CONFIG[selectedFertilizer];
          draft.inventory.fertilizers[selectedFertilizer] = stock - 1;
          plot.elapsedBonusMs += cfg.reduceMinutes * 60_000;
          plot.fertilizerUsedThisSeason += 1;
          sound.playFertilize();
          spawnFloat(cx, cy, `🧪 提速 ${cfg.reduceMinutes} 分钟！`, '#80deea');
          return;
        }

        if (selectedTool === 'hand') {
          if (!plot.cropId) {
            spawnFloat(cx, cy, '空地，按 2 选种子播种~', '#ffe0b2');
            return;
          }
          if (plot.withered) {
            plot.cropId = null;
            plot.plantedAt = null;
            plot.elapsedBonusMs = 0;
            plot.withered = false;
            plot.season = 1;
            const { leveledUp, actualExp } = addExp(draft, 3);
            sound.playShovel();
            if (leveledUp) sound.playLevelUp();
            spawnFloat(cx, cy, `⛏️ 顺手翻地 +${actualExp}经验`, '#d7ccc8');
            return;
          }

          const info = getPlotGrowthInfo(plot, t, bonuses.speedMult, bonuses.yieldMult);
          if (!info.isMature) {
            if (plot.hasDry) {
              plot.hasDry = false;
              const { leveledUp, actualExp } = addExp(draft, 4);
              sound.playWater();
              if (leveledUp) sound.playLevelUp();
              spawnFloat(cx, cy, `💧 顺手浇水 +${actualExp}经验`, '#81d4fa');
              return;
            }
            if (plot.hasWeed) {
              plot.hasWeed = false;
              draft.coins += 4;
              const { leveledUp } = addExp(draft, 5);
              sound.playWeed();
              if (leveledUp) sound.playLevelUp();
              spawnFloat(cx, cy, '🌿 顺手除草 +4G', '#a5d6a7');
              return;
            }
            if (plot.hasBug) {
              plot.hasBug = false;
              draft.coins += 5;
              const { leveledUp } = addExp(draft, 5);
              sound.playBug();
              if (leveledUp) sound.playLevelUp();
              spawnFloat(cx, cy, '🐛 顺手杀虫 +5G', '#c5e1a5');
              return;
            }
            sound.playClick();
            spawnFloat(cx, cy, `还差 ${Math.ceil(info.remainingMs / 60_000)} 分钟成熟`, '#fff9c4');
            return;
          }

          const crop = CROP_MAP[plot.cropId];
          const qty = info.currentYield;
          draft.inventory.fruits[crop.id] = (draft.inventory.fruits[crop.id] || 0) + qty;
          draft.stats.totalHarvested += qty;
          if (!draft.stats.discoveredCrops.includes(crop.id)) {
            draft.stats.discoveredCrops.push(crop.id);
          }

          if (plot.season < crop.seasons) {
            plot.season += 1;
            plot.plantedAt = t;
            plot.elapsedBonusMs = 0;
            plot.fertilizerUsedThisSeason = 0;
            plot.stolenCount = 0;
            plot.hasDry = false;
            plot.hasWeed = false;
            plot.hasBug = false;
          } else {
            plot.withered = true;
            plot.hasDry = false;
            plot.hasWeed = false;
            plot.hasBug = false;
          }

          const { leveledUp, actualExp } = addExp(draft, crop.exp);
          sound.playHarvest();
          if (leveledUp) sound.playLevelUp();
          spawnFlyingFruit(crop.id, cx, cy);
          spawnFloat(cx, cy, `🌾 ${crop.name} +${qty} ｜ +${actualExp}经验`, '#fff176');
        }
      });
    },
    [activeNeighborId, mutateState, selectedFertilizer, selectedSeedId, selectedTool, spawnFloat, spawnFlyingFruit]
  );

  // ==========================================
  // 一键照料 & 一键收获（作用于当前分农场）
  // ==========================================
  const handleQuickCareAll = () => {
    let count = 0;
    let gainedExp = 0;
    let gainedCoins = 0;
    mutateState((draft) => {
      const zone = draft.zones[draft.activeZoneId] || draft.zones.sunny;
      for (const p of zone.plots) {
        if (!p.unlocked || !p.cropId || p.withered) continue;
        if (p.hasDry) {
          p.hasDry = false;
          count++;
          gainedExp += 4;
        }
        if (p.hasWeed) {
          p.hasWeed = false;
          count++;
          gainedExp += 5;
          gainedCoins += 4;
        }
        if (p.hasBug) {
          p.hasBug = false;
          count++;
          gainedExp += 5;
          gainedCoins += 5;
        }
      }
      if (count > 0) {
        draft.coins += gainedCoins;
        const { leveledUp } = addExp(draft, gainedExp);
        sound.playWater();
        if (leveledUp) sound.playLevelUp();
      } else {
        sound.playClick();
      }
    });
    if (count > 0) {
      spawnFloat(window.innerWidth / 2, window.innerHeight - 130, `✨ 一键照料 ${count} 处！+${gainedExp}经验`, '#80deea');
    } else {
      spawnFloat(window.innerWidth / 2, window.innerHeight - 130, '农田干干净净，暂无需照料~', '#ffe0b2');
    }
  };

  const handleQuickHarvestAll = () => {
    const t = Date.now();
    let harvestedPlots = 0;
    let totalFruits = 0;
    let totalExp = 0;

    mutateState((draft) => {
      const zone = draft.zones[draft.activeZoneId] || draft.zones.sunny;
      const bonuses = getManorBonuses(draft, zone.id);
      for (const plot of zone.plots) {
        if (!plot.unlocked || !plot.cropId || plot.withered) continue;
        const info = getPlotGrowthInfo(plot, t, bonuses.speedMult, bonuses.yieldMult);
        if (!info.isMature) continue;
        const crop = CROP_MAP[plot.cropId];
        const qty = info.currentYield;
        draft.inventory.fruits[crop.id] = (draft.inventory.fruits[crop.id] || 0) + qty;
        draft.stats.totalHarvested += qty;
        if (!draft.stats.discoveredCrops.includes(crop.id)) {
          draft.stats.discoveredCrops.push(crop.id);
        }
        if (plot.season < crop.seasons) {
          plot.season += 1;
          plot.plantedAt = t;
          plot.elapsedBonusMs = 0;
          plot.fertilizerUsedThisSeason = 0;
          plot.stolenCount = 0;
        } else {
          plot.withered = true;
        }
        plot.hasDry = false;
        plot.hasWeed = false;
        plot.hasBug = false;
        harvestedPlots++;
        totalFruits += qty;
        totalExp += crop.exp;

        const el = document.getElementById(`plot-cell-${plot.index}`);
        if (el) {
          const rect = el.getBoundingClientRect();
          spawnFlyingFruit(crop.id, rect.left + rect.width / 2, rect.top + 20);
        }
      }
      if (harvestedPlots > 0) {
        const { leveledUp } = addExp(draft, totalExp);
        sound.playHarvest();
        if (leveledUp) sound.playLevelUp();
      } else {
        sound.playClick();
      }
    });

    if (harvestedPlots > 0) {
      spawnFloat(
        window.innerWidth / 2,
        window.innerHeight - 130,
        `🌾 丰收 ${harvestedPlots} 块地！果实 +${totalFruits}，经验 +${totalExp}`,
        '#fff176'
      );
    } else {
      spawnFloat(window.innerWidth / 2, window.innerHeight - 130, '目前还没有成熟的作物哦~', '#ffe0b2');
    }
  };

  // ==========================================
  // 庄园互动回调：收土鸡蛋 / 升级房子 / 买设施 / 开辟分农场 / 养狗
  // ==========================================
  const handleCollectEggs = (cx: number, cy: number) => {
    let collected = 0;
    let earned = 0;
    mutateState((draft) => {
      if (draft.manor.coopEggsReady <= 0) {
        sound.playClick();
        return;
      }
      const bonuses = getManorBonuses(draft, draft.activeZoneId);
      collected = draft.manor.coopEggsReady;
      earned = Math.round(collected * EGG_SELL_PRICE * bonuses.sellMult);
      draft.manor.coopEggsReady = 0;
      draft.coins += earned;
      draft.stats.totalEarned += earned;
      draft.stats.totalEggsCollected = (draft.stats.totalEggsCollected || 0) + collected;
      const { leveledUp } = addExp(draft, collected * 6);
      sound.playCoin();
      if (leveledUp) sound.playLevelUp();
    });
    if (collected > 0) {
      spawnFloat(cx, cy - 20, `🥚 拾取 ${collected} 枚土鸡蛋！+${earned}G`, '#fff176');
    } else {
      spawnFloat(cx, cy - 20, '🐔 咕咕哒！小母鸡正在努力下蛋中~', '#ffe0b2');
    }
  };

  const handleUpgradeHouse = () => {
    const nextHouse = HOUSE_UPGRADES[state.manor.houseLevel];
    if (!nextHouse) return;
    mutateState((draft) => {
      if (draft.level < nextHouse.unlockLevel || draft.coins < nextHouse.cost) return;
      draft.coins -= nextHouse.cost;
      draft.manor.houseLevel = nextHouse.level;
      addExp(draft, 60);
      pushLog(draft, {
        icon: '🏰',
        text: `庄园农舍成功扩建为 Lv.${nextHouse.level}「${nextHouse.name}」（${nextHouse.desc}）！`,
        type: 'level',
      });
    });
    sound.playLevelUp();
    spawnFloat(window.innerWidth / 2, 130, `🏠 农舍升级为 ${nextHouse.name}！`, '#fff176');
  };

  const handleBuyFacility = (id: ManorFacilityId) => {
    const fac = MANOR_FACILITY_MAP[id];
    if (!fac) return;
    mutateState((draft) => {
      if (draft.manor.facilities.includes(id)) return;
      if (draft.level < fac.unlockLevel || draft.coins < fac.cost) return;
      draft.coins -= fac.cost;
      draft.manor.facilities.push(id);
      if (id === 'coop') {
        draft.manor.coopEggsReady = 2; // 刚盖好鸡舍就送 2 枚鸡蛋立刻体验！
        draft.manor.lastEggCheckAt = Date.now();
      }
      addExp(draft, 45);
      pushLog(draft, {
        icon: fac.icon,
        text: `花费 ${fac.cost} 金币建造了【${fac.name}】（${fac.effectText}），快去草坪上看看吧！`,
        type: 'system',
      });
    });
    sound.playLevelUp();
    spawnFloat(window.innerWidth / 2, 130, `${fac.icon} 建造成功：${fac.name}！`, '#b9f6ca');
  };

  const handleBuyOrEnterZone = (zoneId: FarmZoneId) => {
    const cfg = FARM_ZONE_MAP[zoneId];
    if (state.zones[zoneId]?.unlocked) {
      sound.playClick();
      setActiveNeighborId(null);
      mutateState((d) => {
        d.activeZoneId = zoneId;
      });
      spawnFloat(window.innerWidth / 2, 120, `${cfg.icon} 来到 ${cfg.name}！`, '#fff176');
      return;
    }

    if (state.level < cfg.unlockLevel || state.coins < cfg.cost) {
      sound.playError();
      return;
    }

    mutateState((draft) => {
      if (draft.coins < cfg.cost) return;
      draft.coins -= cfg.cost;
      draft.zones[zoneId].unlocked = true;
      draft.activeZoneId = zoneId;
      addExp(draft, 90);
      pushLog(draft, {
        icon: cfg.icon,
        text: `大手一挥花费 ${cfg.cost} 金币开辟了【${cfg.name}】（${cfg.perkText}）！`,
        type: 'level',
      });
    });
    setActiveNeighborId(null);
    sound.playLevelUp();
    spawnFloat(window.innerWidth / 2, 130, `🎉 新庄园开张：${cfg.name}！`, '#fff176');
  };

  const handleFeedDogFood = (foodType: DogFoodType) => {
    let resMsg = '';
    let ok = false;
    mutateState((draft) => {
      const res = feedDogWithFood(draft, foodType, Date.now());
      ok = res.ok;
      if (!res.ok) {
        resMsg = res.reason || '操作失败';
        return;
      }
      const cfg = DOG_FOODS[foodType];
      resMsg = res.treasureText
        ? `🐶 吃饱啦！${res.treasureText}`
        : `🐶 喂了${cfg.name}，开心摇尾巴！(+${cfg.expGain}狗经验)`;
      if (res.dogLeveledUp) sound.playLevelUp();
    });
    if (ok) {
      sound.playDogBark();
      spawnFloat(window.innerWidth / 2, 130, resMsg, '#fff176');
    } else {
      sound.playError();
      spawnFloat(window.innerWidth / 2, 130, resMsg, '#ffab91');
    }
  };

  const handlePetDog = (cx: number, cy: number) => {
    sound.playDogBark();
    if (activeNeighbor) {
      spawnFloat(cx, cy - 20, `🐶 汪！别想偷${activeNeighbor.name}的菜！`, '#ffab91');
      return;
    }
    const t = Date.now();
    if (t - (state.dog.lastPetAt || 0) >= 60_000) {
      mutateState((draft) => {
        draft.dog.lastPetAt = t;
        draft.dog.mood = Math.min(100, (draft.dog.mood ?? 60) + 12);
        const { dogLeveledUp } = addDogExp(draft, 15);
        if (dogLeveledUp) sound.playLevelUp();
      });
      spawnFloat(cx, cy - 22, `🐶 ${state.dog.name} 超开心！心情+12 经验+15`, '#fff176');
    } else {
      spawnFloat(cx, cy - 22, `🐶 ${state.dog.name}：汪汪！点我下方按钮喂好吃的~`, '#ffe082');
    }
  };

  const totalBarnFruits = Object.values(state.inventory.fruits).reduce((a, b) => a + b, 0);
  const nextExp = expForNextLevel(state.level);
  const expPct = Math.min(100, Math.round((state.exp / nextExp) * 100));
  const playerKarma = 10 + (state.stats?.totalHelpedNeighbors || 0) * 2 + Math.floor(state.level / 2);
  const currentFarmerAvatar = state.decorations?.farmerAvatar || 'classic';

  const handleCycleFarmerAvatar = useCallback(() => {
    sound.playClick();
    const order: ('classic' | 'summer' | 'hidden')[] = ['classic', 'summer', 'hidden'];
    const labels: Record<'classic' | 'summer' | 'hidden', string> = {
      classic: '🧥 已换上 2009 潮男夹克装！',
      summer: '👕 已换上 2009 清爽蓝白夏装！',
      hidden: '👤 已暂时隐藏农场主人物（右上角可重新显示）',
    };
    const nextIdx = (order.indexOf(currentFarmerAvatar) + 1) % order.length;
    const nextAvatar = order[nextIdx];
    mutateState((d) => {
      d.decorations.farmerAvatar = nextAvatar;
    });
    spawnFloat(window.innerWidth / 2, 140, labels[nextAvatar], '#fff6a8');
  }, [currentFarmerAvatar, mutateState, spawnFloat]);

  const handleEditSignText = useCallback(
    (text: string) => {
      sound.playClick();
      mutateState((d) => {
        d.signText = text;
      });
      spawnFloat(window.innerWidth / 2, 140, '🪧 农场木牌签名已更新！', '#fff6a8');
    },
    [mutateState, spawnFloat]
  );

  const handleOpenPasturePreview = useCallback(() => {
    sound.playClick();
    setActiveNeighborId(null);
    setActiveScene('pasture');
  }, []);

  const handleBackToFarm = useCallback(() => {
    sound.playClick();
    setActiveScene('farm');
  }, []);

  // ========= QQ 牧场核心互动逻辑（金币/经验与农场互通） =========
  const handleCollectPastureAnimal = useCallback(
    (animalId: string, cx: number, cy: number) => {
      let collected = 0;
      let productName = '';
      let productIcon = '';
      let gainedExp = 0;
      let leveledUp = false;

      mutateState((d) => {
        if (!d.pasture) d.pasture = createInitialPastureState(Date.now());
        const animal = d.pasture.animals.find((a) => a.id === animalId);
        if (!animal || animal.readyProducts <= 0) return;
        const cfg = PASTURE_ANIMAL_MAP[animal.type];
        collected = animal.readyProducts;
        productName = cfg.productName;
        productIcon = cfg.productIcon;
        gainedExp = cfg.expPerCollect;

        d.pasture.products[animal.type] = (d.pasture.products[animal.type] || 0) + collected;
        d.pasture.totalCollected += collected;
        animal.readyProducts = 0;
        const res = addPastureExp(d.pasture, gainedExp);
        leveledUp = res.leveledUp;
      });

      if (collected > 0) {
        sound.playHarvest();
        if (leveledUp) sound.playLevelUp();
        spawnFloat(cx, cy, `${productIcon} +${collected} ${productName} +${gainedExp}牧场经验`, '#fff6a8');
      } else {
        sound.playClick();
      }
    },
    [mutateState, spawnFloat]
  );

  const handleCollectAllPasture = useCallback(() => {
    let totalItems = 0;
    let totalExp = 0;
    let leveledUp = false;

    mutateState((d) => {
      if (!d.pasture) d.pasture = createInitialPastureState(Date.now());
      for (const animal of d.pasture.animals) {
        if (animal.readyProducts <= 0) continue;
        const cfg = PASTURE_ANIMAL_MAP[animal.type];
        totalItems += animal.readyProducts;
        totalExp += cfg.expPerCollect;
        d.pasture.products[animal.type] = (d.pasture.products[animal.type] || 0) + animal.readyProducts;
        d.pasture.totalCollected += animal.readyProducts;
        animal.readyProducts = 0;
      }
      if (totalExp > 0) {
        leveledUp = addPastureExp(d.pasture, totalExp).leveledUp;
      }
    });

    if (totalItems > 0) {
      sound.playHarvest();
      if (leveledUp) sound.playLevelUp();
      spawnFloat(window.innerWidth / 2, 150, `✨ 一键收产 ${totalItems} 份副产品！+${totalExp} 牧场经验`, '#fff6a8');
    } else {
      sound.playClick();
      spawnFloat(window.innerWidth / 2, 150, '🐑 萌宠们正在努力产毛产奶中，稍后再来收吧~', '#e0f7fa');
    }
  }, [mutateState, spawnFloat]);

  const handleAddPastureFeed = useCallback(
    (cx: number, cy: number) => {
      const result: { mode: 'grass' | 'coin' | 'none'; reason: string } = { mode: 'none', reason: '' };
      mutateState((d) => {
        if (!d.pasture) d.pasture = createInitialPastureState(Date.now());
        if (d.pasture.feedStock >= 100) {
          result.reason = '牧草槽已经满满当当啦！';
          return;
        }
        const ownedGrass = d.inventory.fruits.pasture_grass || 0;
        if (ownedGrass >= 5) {
          d.inventory.fruits.pasture_grass = ownedGrass - 5;
          d.pasture.feedStock = 100;
          result.mode = 'grass';
          return;
        }
        if (d.coins < 25) {
          result.reason = '自种牧草不足5捆且金币不足25G';
          return;
        }
        d.coins -= 25;
        d.pasture.feedStock = 100;
        result.mode = 'coin';
      });
      if (result.mode === 'grass') {
        sound.playHarvest();
        spawnFloat(cx, cy, '🌿 使用 5 捆自种牧草免费添满！产速 +35%', '#b9f6ca');
      } else if (result.mode === 'coin') {
        sound.playCoin();
        spawnFloat(cx, cy, '🌾 磨坊添满鲜牧草 (-25G)！产速 +35%', '#b9f6ca');
      } else {
        sound.playClick();
        spawnFloat(cx, cy, result.reason, '#ffe082');
      }
    },
    [mutateState, spawnFloat]
  );

  const handleBuyPastureAnimal = useCallback(
    (type: PastureAnimalType) => {
      const cfg = PASTURE_ANIMAL_MAP[type];
      if (!cfg) return;
      let bought = false;
      mutateState((d) => {
        if (!d.pasture) d.pasture = createInitialPastureState(Date.now());
        const cap = getPastureCapacity(d.pasture);
        const hasSlot = cfg.habitat === 'shed' ? cap.shedUsed < cap.shedMax : cap.nestUsed < cap.nestMax;
        if (!hasSlot || d.pasture.level < cfg.unlockLevel || d.coins < cfg.buyPrice) return;
        d.coins -= cfg.buyPrice;
        d.pasture.animals.push(createNewPastureAnimal(type, Date.now()));
        bought = true;
      });
      if (bought) {
        sound.playLevelUp();
        spawnFloat(window.innerWidth / 2, 140, `${cfg.productIcon} 领养了一只可爱的${cfg.name}！`, '#fff6a8');
      }
    },
    [mutateState, spawnFloat]
  );

  const handleUpgradeShed = useCallback(() => {
    let upgradedName = '';
    mutateState((d) => {
      if (!d.pasture) d.pasture = createInitialPastureState(Date.now());
      const next = SHED_UPGRADES[d.pasture.shedLevel];
      if (!next || d.pasture.level < next.minPastureLevel || d.coins < next.cost) return;
      d.coins -= next.cost;
      d.pasture.shedLevel += 1;
      upgradedName = next.name;
    });
    if (upgradedName) {
      sound.playLevelUp();
      spawnFloat(window.innerWidth / 2, 140, `🛖 扩建成功！升级为「${upgradedName}」`, '#fff6a8');
    }
  }, [mutateState, spawnFloat]);

  const handleUpgradeNest = useCallback(() => {
    let upgradedName = '';
    mutateState((d) => {
      if (!d.pasture) d.pasture = createInitialPastureState(Date.now());
      const next = NEST_UPGRADES[d.pasture.nestLevel];
      if (!next || d.pasture.level < next.minPastureLevel || d.coins < next.cost) return;
      d.coins -= next.cost;
      d.pasture.nestLevel += 1;
      upgradedName = next.name;
    });
    if (upgradedName) {
      sound.playLevelUp();
      spawnFloat(window.innerWidth / 2, 140, `🏠 扩建成功！升级为「${upgradedName}」`, '#fff6a8');
    }
  }, [mutateState, spawnFloat]);

  const handleSellPastureProduct = useCallback(
    (type: PastureAnimalType, qty: number) => {
      const cfg = PASTURE_ANIMAL_MAP[type];
      if (!cfg) return;
      let earned = 0;
      mutateState((d) => {
        if (!d.pasture) return;
        const cur = d.pasture.products[type] || 0;
        const sellQty = Math.min(cur, qty);
        if (sellQty <= 0) return;
        earned = sellQty * cfg.productSellPrice;
        d.pasture.products[type] = cur - sellQty;
        d.coins += earned;
        d.stats.totalEarned += earned;
      });
      if (earned > 0) {
        sound.playCoin();
        spawnFloat(window.innerWidth / 2, 140, `💰 卖出 ${cfg.productName} +${earned} 金币`, '#ffd54f');
      }
    },
    [mutateState, spawnFloat]
  );

  const handleSellAllPastureProducts = useCallback(() => {
    let totalEarned = 0;
    mutateState((d) => {
      if (!d.pasture) return;
      for (const [k, qty] of Object.entries(d.pasture.products)) {
        const cfg = PASTURE_ANIMAL_MAP[k as PastureAnimalType];
        if (!cfg || qty <= 0) continue;
        totalEarned += qty * cfg.productSellPrice;
        d.pasture.products[k as PastureAnimalType] = 0;
      }
      if (totalEarned > 0) {
        d.coins += totalEarned;
        d.stats.totalEarned += totalEarned;
      }
    });
    if (totalEarned > 0) {
      sound.playCoin();
      spawnFloat(window.innerWidth / 2, 140, `💰 牧场仓库全部卖出！进账 +${totalEarned} 金币`, '#ffd54f');
    }
  }, [mutateState, spawnFloat]);

  const homeTools: { id: ToolType; icon: string; label: string; key: string }[] = [
    { id: 'hand', icon: '🖐️', label: '收获', key: '1' },
    { id: 'seed', icon: '🌱', label: '播种', key: '2' },
    { id: 'water', icon: '💧', label: '浇水', key: '3' },
    { id: 'weed', icon: '🌿', label: '除草', key: '4' },
    { id: 'bug', icon: '🐛', label: '杀虫', key: '5' },
    { id: 'fertilizer', icon: '🧪', label: '化肥', key: '6' },
    { id: 'shovel', icon: '⛏️', label: '铲除', key: '7' },
    { id: 'upgrade', icon: '⬆️', label: '升土', key: '8' },
  ];

  const neighborTools: { id: ToolType; icon: string; label: string; key: string }[] = [
    { id: 'hand', icon: '🖐️', label: '偷菜', key: '1' },
    { id: 'water', icon: '💧', label: '帮浇水', key: '2' },
    { id: 'weed', icon: '🌿', label: '帮除草', key: '3' },
    { id: 'bug', icon: '🐛', label: '帮杀虫', key: '4' },
    { id: 'prank_weed', icon: '😈', label: '放野草', key: '5' },
    { id: 'prank_bug', icon: '🐛', label: '放毛虫', key: '6' },
  ];

  const activeTools = activeNeighbor ? neighborTools : homeTools;

  return (
    <div style={{ minHeight: '100vh', padding: '10px 14px 22px', maxWidth: 1220, margin: '0 auto' }}>
      {/* ========= 顶部 2009 QQ空间经典清爽导航栏 ========= */}
      <header
        className="wood-bar"
        style={{
          padding: '6px 12px',
          marginBottom: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontSize: 16,
                fontWeight: 900,
                color: activeScene === 'pasture' ? '#2c7a12' : '#1b5d96',
                textShadow: '0 1px 0 rgba(255,255,255,0.9)',
              }}
            >
              {activeScene === 'pasture' ? '🐑 经典 QQ 牧场 · 2009 怀旧版' : '🌾 经典 QQ 农场 · 2009 怀旧版'}
            </span>
            <button
              className={`pixel-btn ${activeScene === 'farm' ? 'pixel-btn-active' : ''}`}
              style={{ padding: '2px 9px', fontSize: 11 }}
              onClick={handleBackToFarm}
            >
              🌾 农场
            </button>
            <button
              className={`pixel-btn ${activeScene === 'pasture' ? 'pixel-btn-green' : ''}`}
              style={{ padding: '2px 9px', fontSize: 11 }}
              onClick={handleOpenPasturePreview}
            >
              🐑 牧场
              {safePasture.animals.some((a) => a.readyProducts > 0) && (
                <span
                  style={{
                    background: '#ff4d4f',
                    color: '#fff',
                    borderRadius: 99,
                    padding: '0 4px',
                    fontSize: 9,
                    marginLeft: 2,
                  }}
                >
                  可收
                </span>
              )}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            className="pixel-btn pixel-btn-green"
            onClick={() => {
              sound.playClick();
              setManorInitialTab('house');
              setOpenModal('manor');
            }}
          >
            🏰 庄园建设
          </button>

          <button
            className="pixel-btn"
            onClick={() => {
              sound.playClick();
              setOpenModal('dog');
            }}
          >
            🐶 爱犬 Lv.{state.dog.level || 1}
          </button>

          <button
            className="pixel-btn pixel-btn-green"
            onClick={() => {
              sound.playClick();
              setOpenModal('shop');
            }}
          >
            🏪 商店
          </button>

          <button
            ref={barnBtnRef}
            className="pixel-btn"
            onClick={() => {
              sound.playClick();
              setOpenModal('barn');
            }}
          >
            🧺 仓库 ({totalBarnFruits})
          </button>

          <button
            className="pixel-btn"
            style={{ position: 'relative' }}
            onClick={() => {
              sound.playClick();
              setUnreadLogs(0);
              setOpenModal('log');
            }}
          >
            📜 动态
            {unreadLogs > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -6,
                  right: -6,
                  background: '#ff4d4f',
                  color: '#fff',
                  borderRadius: 99,
                  padding: '0 5px',
                  fontSize: 10,
                  border: '2px solid #3a200e',
                }}
              >
                {unreadLogs}
              </span>
            )}
          </button>

          <button
            className="pixel-btn"
            onClick={() => {
              sound.playClick();
              setOpenModal('almanac');
            }}
          >
            📖 图鉴
          </button>

          <button
            className="pixel-btn pixel-btn-wood"
            onClick={() => {
              sound.playClick();
              mutateState((d) => {
                const idx = WEATHER_ORDER.indexOf(d.decorations.weatherTheme);
                d.decorations.weatherTheme = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
              });
            }}
          >
            {WEATHER_LABELS[state.decorations.weatherTheme]}
          </button>

          <button
            className="pixel-btn pixel-btn-wood"
            onClick={() => {
              mutateState((d) => {
                d.soundEnabled = !d.soundEnabled;
                sound.enabled = d.soundEnabled;
              });
            }}
            title="开关 8-bit 复古音效"
          >
            {state.soundEnabled ? '🔊' : '🔇'}
          </button>
        </div>
      </header>

      {/* ========= 多农场园区快捷切换条 ========= */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {FARM_ZONES.map((z) => {
            const zState = safeZones[z.id];
            const unlocked = Boolean(zState?.unlocked);
            const active = !activeNeighbor && safeActiveZoneId === z.id;
            const zBonus = getManorBonuses(state, z.id);
            const matureCount = unlocked
              ? zState.plots.filter(
                  (p) =>
                    p.unlocked &&
                    p.cropId &&
                    !p.withered &&
                    getPlotGrowthInfo(p, now, zBonus.speedMult, zBonus.yieldMult).isMature
                ).length
              : 0;

            return (
              <button
                key={z.id}
                className={`pixel-btn ${active ? 'pixel-btn-active' : unlocked ? '' : 'pixel-btn-wood'}`}
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => {
                  if (unlocked) {
                    sound.playClick();
                    setActiveNeighborId(null);
                    mutateState((d) => {
                      d.activeZoneId = z.id;
                    });
                  } else {
                    sound.playClick();
                    setManorInitialTab('zones');
                    setOpenModal('manor');
                  }
                }}
              >
                <span>{z.icon}</span>
                <span>{z.shortName}</span>
                {unlocked ? (
                  matureCount > 0 && (
                    <span
                      style={{
                        background: '#ff4d4f',
                        color: '#fff',
                        borderRadius: 99,
                        padding: '0 5px',
                        fontSize: 10,
                      }}
                    >
                      ✨{matureCount}熟
                    </span>
                  )
                ) : (
                  <span style={{ fontSize: 11, opacity: 0.9 }}>🔒 {z.cost}G开辟</span>
                )}
              </button>
            );
          })}
        </div>

        <div style={{ fontSize: 12, color: '#274f70', fontWeight: 700 }}>
          🏠 农舍 Lv.{safeManor.houseLevel} ｜ 🎡 设施 {safeManor.facilities.length}/6
          {safeManor.coopEggsReady > 0 && ` ｜ 🥚 有 ${safeManor.coopEggsReady} 枚鸡蛋待收！`}
        </div>
      </div>

      {/* ========= 中央主体：2009 经典 QQ 农场 / QQ 牧场大舞台 + 右侧好友列表 ========= */}
      <div className="farm-main-layout">
        <div style={{ flex: 1, minWidth: 0 }}>
          {activeScene === 'pasture' ? (
            <PastureScene
              playerName={state.farmName}
              coins={state.coins}
              pasture={safePasture}
              weatherTheme={state.decorations.weatherTheme}
              now={now}
              onCollectAnimal={handleCollectPastureAnimal}
              onCollectAll={handleCollectAllPasture}
              onAddFeed={handleAddPastureFeed}
              onBuyAnimal={handleBuyPastureAnimal}
              onUpgradeShed={handleUpgradeShed}
              onUpgradeNest={handleUpgradeNest}
              onSellProduct={handleSellPastureProduct}
              onSellAllProducts={handleSellAllPastureProducts}
              onBackToFarm={handleBackToFarm}
            />
          ) : (
            <>
              <FarmScene
                farmTitle={activeNeighbor ? `${activeNeighbor.name}的农场` : state.farmName}
                playerName={state.farmName}
                signText={state.signText || '哥种的不是萝卜\n是寂寞'}
                subtitle={activeNeighbor?.bio}
                zoneId={safeActiveZoneId}
                plots={activeNeighbor ? activeNeighbor.plots : currentZone.plots}
                isNeighbor={Boolean(activeNeighbor)}
                neighbor={activeNeighbor}
                houseStyle={activeNeighbor ? activeNeighbor.houseStyle : state.decorations.houseStyle}
                houseLevel={activeNeighbor ? 1 : safeManor.houseLevel}
                farmerAvatar={currentFarmerAvatar}
                facilities={activeNeighbor ? [] : safeManor.facilities}
                coopEggsReady={activeNeighbor ? 0 : safeManor.coopEggsReady}
                extraSpeedMult={activeNeighbor ? 1 : currentBonuses.speedMult}
                extraYieldMult={activeNeighbor ? 1 : currentBonuses.yieldMult}
                dog={activeNeighbor ? undefined : state.dog}
                neighborDogBreed={activeNeighbor?.dogBreed}
                neighborDogAlertness={activeNeighbor?.dogAlertness}
                weatherTheme={state.decorations.weatherTheme}
                selectedTool={selectedTool}
                selectedSeedId={selectedSeedId}
                selectedFertilizer={selectedFertilizer}
                playerLevel={state.level}
                playerExp={state.exp}
                playerNextExp={nextExp}
                playerCoins={state.coins}
                playerKarma={playerKarma}
                now={now}
                onPlotAction={handlePlotAction}
                onPetDog={handlePetDog}
                onOpenDogPanel={() => {
                  sound.playClick();
                  setOpenModal('dog');
                }}
                onOpenManorPanel={(tab) => {
                  sound.playClick();
                  setManorInitialTab(tab || 'house');
                  setOpenModal('manor');
                }}
                onCollectEggs={handleCollectEggs}
                onEditSignText={handleEditSignText}
                onCycleFarmerAvatar={handleCycleFarmerAvatar}
                onOpenPasturePreview={handleOpenPasturePreview}
                onOpenLogPanel={() => {
                  sound.playClick();
                  setUnreadLogs(0);
                  setOpenModal('log');
                }}
                onBackHome={() => {
                  sound.playClick();
                  setActiveNeighborId(null);
                  setSelectedTool('hand');
                }}
              />

          {/* ========= 底部经典工具栏 ========= */}
          <div className="wood-bar" style={{ marginTop: 10, padding: '10px 12px' }}>
            {!activeNeighbor && selectedTool === 'seed' && (
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  overflowX: 'auto',
                  paddingBottom: 8,
                  marginBottom: 8,
                  borderBottom: '2px solid rgba(255,248,225,0.2)',
                }}
              >
                {CROPS.filter((c) => state.level >= c.unlockLevel || (state.inventory.seeds[c.id] || 0) > 0).map(
                  (crop) => {
                    const qty = state.inventory.seeds[crop.id] || 0;
                    const active = selectedSeedId === crop.id;
                    return (
                      <button
                        key={crop.id}
                        className={`pixel-btn ${active ? 'pixel-btn-active' : ''}`}
                        style={{ padding: '4px 8px', fontSize: 12 }}
                        onClick={() => {
                          sound.playClick();
                          setSelectedSeedId(crop.id);
                        }}
                      >
                        <CropIcon cropId={crop.id} size={20} />
                        <span>{crop.name}</span>
                        <span style={{ fontSize: 11, color: qty > 0 ? '#2e7d32' : '#bf360c' }}>
                          {qty > 0 ? `×${qty}` : `${crop.seedPrice}G`}
                        </span>
                      </button>
                    );
                  }
                )}
              </div>
            )}

            {!activeNeighbor && selectedTool === 'fertilizer' && (
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  paddingBottom: 8,
                  marginBottom: 8,
                  borderBottom: '2px solid rgba(255,248,225,0.2)',
                  flexWrap: 'wrap',
                }}
              >
                {(['normal', 'organic', 'super'] as FertilizerType[]).map((ft) => {
                  const cfg = FERTILIZER_CONFIG[ft];
                  const qty = state.inventory.fertilizers[ft] || 0;
                  return (
                    <button
                      key={ft}
                      className={`pixel-btn ${selectedFertilizer === ft ? 'pixel-btn-active' : ''}`}
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => {
                        sound.playClick();
                        setSelectedFertilizer(ft);
                      }}
                    >
                      🧪 {cfg.name} (-{cfg.reduceMinutes}分) ×{qty}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {activeTools.map((tool) => (
                  <button
                    key={tool.id}
                    className={`pixel-btn ${selectedTool === tool.id ? 'pixel-btn-active' : ''}`}
                    style={{ padding: '4px 8px', fontSize: 12 }}
                    onClick={() => {
                      sound.playClick();
                      setSelectedTool(tool.id);
                    }}
                  >
                    <span>{tool.icon}</span>
                    <span>{tool.label}</span>
                    <span style={{ fontSize: 10, opacity: 0.6 }}>[{tool.key}]</span>
                  </button>
                ))}
              </div>

              {!activeNeighbor ? (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="pixel-btn pixel-btn-blue" onClick={handleQuickCareAll}>
                    ⚡ 一键照料
                  </button>
                  <button className="pixel-btn pixel-btn-green" onClick={handleQuickHarvestAll}>
                    🧺 一键收获
                  </button>
                </div>
              ) : (
                <button
                  className="pixel-btn pixel-btn-green"
                  onClick={() => {
                    sound.playClick();
                    setActiveNeighborId(null);
                    setSelectedTool('hand');
                  }}
                >
                  🏡 返回自家农场
                </button>
              )}
            </div>
          </div>
            </>
          )}
        </div>

        <NeighborSidebar
          neighbors={state.neighbors}
          activeNeighborId={activeNeighborId}
          now={now}
          onSelectHome={() => {
            sound.playClick();
            setActiveScene('farm');
            setActiveNeighborId(null);
            setSelectedTool('hand');
          }}
          onSelectNeighbor={(id) => {
            sound.playClick();
            setActiveScene('farm');
            setActiveNeighborId(id);
            setSelectedTool('hand');
          }}
        />
      </div>

      {/* ========= 弹窗套件 ========= */}
      {openModal === 'manor' && (
        <ManorModal
          state={state}
          initialTab={manorInitialTab}
          onClose={() => setOpenModal(null)}
          onUpgradeHouse={handleUpgradeHouse}
          onBuyFacility={handleBuyFacility}
          onBuyOrEnterZone={handleBuyOrEnterZone}
        />
      )}

      {openModal === 'dog' && (
        <DogModal
          state={state}
          now={now}
          onClose={() => setOpenModal(null)}
          onFeedDog={handleFeedDogFood}
          onPetDogInteractive={() => {
            handlePetDog(window.innerWidth / 2, 140);
          }}
          onRenameDog={(name) => {
            mutateState((d) => {
              d.dog.name = name;
            });
            sound.playClick();
          }}
        />
      )}

      {openModal === 'shop' && (
        <ShopModal
          state={state}
          onClose={() => setOpenModal(null)}
          onBuySeed={(cropId, qty) => {
            const crop = CROP_MAP[cropId];
            if (!crop) return;
            const cost = crop.seedPrice * qty;
            mutateState((d) => {
              if (d.coins < cost) return;
              d.coins -= cost;
              d.inventory.seeds[cropId] = (d.inventory.seeds[cropId] || 0) + qty;
            });
            sound.playCoin();
            setSelectedSeedId(cropId);
            spawnFloat(window.innerWidth / 2, 120, `🌱 购入 ${crop.name}种子 ×${qty}`, '#b9f6ca');
          }}
          onBuyFertilizer={(type, qty) => {
            const cfg = FERTILIZER_CONFIG[type];
            const cost = cfg.price * qty;
            mutateState((d) => {
              if (d.coins < cost) return;
              d.coins -= cost;
              d.inventory.fertilizers[type] = (d.inventory.fertilizers[type] || 0) + qty;
            });
            sound.playCoin();
            spawnFloat(window.innerWidth / 2, 120, `🧪 购入 ${cfg.name} ×${qty}`, '#80deea');
          }}
          onBuyDogFood={(type, qty) => {
            const cfg = DOG_FOODS[type];
            const cost = cfg.price * qty;
            mutateState((d) => {
              if (d.coins < cost) return;
              d.coins -= cost;
              d.inventory.dogFoods[type] = (d.inventory.dogFoods[type] || 0) + qty;
              d.inventory.dogFood = d.inventory.dogFoods.bone || 0;
            });
            sound.playCoin();
            spawnFloat(window.innerWidth / 2, 120, `${cfg.icon} 购入 ${cfg.name} ×${qty}`, '#ffe082');
          }}
          onBuyOrEquipHouse={(style: HouseStyle) => {
            const cfg = HOUSE_STYLES[style];
            mutateState((d) => {
              if (!d.decorations.unlockedHouses.includes(style)) {
                if (d.coins < cfg.price) return;
                d.coins -= cfg.price;
                d.decorations.unlockedHouses.push(style);
              }
              d.decorations.houseStyle = style;
            });
            sound.playLevelUp();
            spawnFloat(window.innerWidth / 2, 120, `🎨 已换上 ${cfg.name}！`, '#fff176');
          }}
          onBuyOrEquipDog={(breed: DogBreed) => {
            const cfg = DOG_BREEDS[breed];
            mutateState((d) => {
              if (!d.decorations.unlockedDogs.includes(breed)) {
                if (d.coins < cfg.price) return;
                d.coins -= cfg.price;
                d.decorations.unlockedDogs.push(breed);
              }
              d.dog.breed = breed;
              d.dog.name = cfg.defaultPetName;
            });
            sound.playDogBark();
            spawnFloat(window.innerWidth / 2, 120, `🐶 「${cfg.defaultPetName}」开始看家啦！`, '#fff176');
          }}
        />
      )}

      {openModal === 'barn' && (
        <BarnModal
          state={state}
          onClose={() => setOpenModal(null)}
          onSellFruit={(cropId, qty) => {
            const crop = CROP_MAP[cropId];
            if (!crop) return;
            let earned = 0;
            mutateState((d) => {
              const bonuses = getManorBonuses(d, d.activeZoneId);
              const cur = d.inventory.fruits[cropId] || 0;
              const sellQty = Math.min(cur, qty);
              if (sellQty <= 0) return;
              earned = sellQty * Math.round(crop.sellPrice * bonuses.sellMult);
              d.inventory.fruits[cropId] = cur - sellQty;
              d.coins += earned;
              d.stats.totalEarned += earned;
            });
            sound.playCoin();
            spawnFloat(window.innerWidth / 2, 130, `💰 卖出 ${crop.name} +${earned}G`, '#ffd54f');
          }}
          onSellAllUnlocked={() => {
            let totalEarned = 0;
            mutateState((d) => {
              const bonuses = getManorBonuses(d, d.activeZoneId);
              for (const [id, qty] of Object.entries(d.inventory.fruits)) {
                if (qty <= 0 || d.inventory.lockedFruits[id]) continue;
                const price = Math.round((CROP_MAP[id]?.sellPrice || 0) * bonuses.sellMult);
                totalEarned += qty * price;
                d.inventory.fruits[id] = 0;
              }
              d.coins += totalEarned;
              d.stats.totalEarned += totalEarned;
            });
            if (totalEarned > 0) {
              sound.playCoin();
              spawnFloat(window.innerWidth / 2, 130, `💰 全部卖出！进账 +${totalEarned} 金币`, '#ffd54f');
            }
          }}
          onToggleLockFruit={(cropId) => {
            sound.playClick();
            mutateState((d) => {
              d.inventory.lockedFruits[cropId] = !d.inventory.lockedFruits[cropId];
            });
          }}
        />
      )}

      {openModal === 'log' && <LogModal state={state} onClose={() => setOpenModal(null)} />}

      {openModal === 'almanac' && (
        <AlmanacModal
          state={state}
          onClose={() => setOpenModal(null)}
          onRenameFarm={(name) => {
            mutateState((d) => {
              d.farmName = name;
            });
            sound.playClick();
          }}
          onImportSave={(json) => {
            try {
              const parsed = JSON.parse(json) as GameState;
              if (!parsed || (!Array.isArray(parsed.plots) && !parsed.zones)) throw new Error('invalid');
              saveGameState(parsed);
              setState(loadGameState());
              sound.playLevelUp();
              spawnFloat(window.innerWidth / 2, 120, '✅ 存档导入成功！', '#b9f6ca');
            } catch {
              sound.playError();
              spawnFloat(window.innerWidth / 2, 120, '❌ 存档格式无效', '#ff8a80');
            }
          }}
          onResetGame={() => {
            const fresh = createInitialGameState();
            saveGameState(fresh);
            setState(fresh);
            setActiveNeighborId(null);
            setOpenModal(null);
            sound.playLevelUp();
          }}
        />
      )}

      {/* ========= 果实飞入仓库动画层 ========= */}
      {flyingFruits.map((f) => (
        <div
          key={f.id}
          className="flying-fruit"
          style={
            {
              left: f.startX - 18,
              top: f.startY - 18,
              '--dx': `${f.targetX - f.startX}px`,
              '--dy': `${f.targetY - f.startY}px`,
            } as React.CSSProperties
          }
        >
          <CropIcon cropId={f.cropId} size={36} />
        </div>
      ))}

      {/* ========= 像素飘字层 ========= */}
      {floatingTexts.map((ft) => (
        <div
          key={ft.id}
          className="floating-text"
          style={{ left: ft.x, top: ft.y, color: ft.color }}
        >
          {ft.text}
        </div>
      ))}
    </div>
  );
}
