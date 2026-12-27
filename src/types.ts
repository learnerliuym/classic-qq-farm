export type SoilTier = 'normal' | 'red' | 'black' | 'gold';

export type ToolType =
  | 'hand'       // 收获 / 偷菜
  | 'seed'       // 播种
  | 'water'      // 浇水
  | 'weed'       // 除草
  | 'bug'        // 杀虫
  | 'fertilizer' // 施肥
  | 'shovel'     // 铲除枯萎/空翻
  | 'upgrade'    // 升级土地
  | 'prank_weed' // 去邻居家放草
  | 'prank_bug'; // 去邻居家放虫

export type FertilizerType = 'normal' | 'organic' | 'super';

export type DogFoodType = 'bone' | 'steak' | 'feast';

export type FarmZoneId = 'sunny' | 'sakura' | 'harbor';

export type ManorFacilityId =
  | 'well'      // 复古石砌水井（降干旱）
  | 'pond'      // 荷花小鱼塘+小黄鸭（产量加成）
  | 'beehive'   // 阳光蜜蜂箱（生长提速）
  | 'arch'      // 浪漫花坛拱门（经验加成）
  | 'coop'      // 欢乐散养鸡舍（定时产土鸡蛋）
  | 'lantern';  // 祈福石灯（卖价加成+夜景亮灯）

export type WeatherTheme = 'auto' | 'day' | 'sunset' | 'night';
export type HouseStyle = 'classic' | 'windmill' | 'pumpkin';
export type DogBreed = 'yellow' | 'corgi' | 'husky';
export type FarmerAvatarStyle = 'classic' | 'summer' | 'hidden';
export type PastureAnimalType = 'rabbit' | 'sheep' | 'chicken' | 'cow';
export type PastureHabitat = 'nest' | 'shed';

export interface PastureAnimal {
  id: string;
  type: PastureAnimalType;
  boughtAt: number;
  lastProducedAt: number;
  readyProducts: number;
  totalProduced: number;
  x: number; // 24..76 (% inside golden straw clearing)
  y: number; // 42..80 (% inside golden straw clearing)
  facingLeft: boolean;
}

export interface PastureState {
  level: number;
  exp: number;
  shedLevel: number; // 盖棚等级 1..5
  nestLevel: number; // 盖窝等级 1..5
  feedStock: number; // 0..100 牧草储备
  animals: PastureAnimal[];
  products: Record<PastureAnimalType, number>;
  totalCollected: number;
  lastSimulatedAt: number;
}

export interface CropConfig {
  id: string;
  name: string;
  unlockLevel: number;
  seedPrice: number;
  sellPrice: number;
  baseYield: number;
  growMinutes: number;
  stages: number;
  exp: number;
  seasons: number;
  category: 'fast' | 'classic' | 'long' | 'multi';
  description: string;
  color: string;
}

export interface PlotState {
  index: number;
  unlocked: boolean;
  soil: SoilTier;
  cropId: string | null;
  plantedAt: number | null;
  elapsedBonusMs: number;
  season: number;
  withered: boolean;
  hasDry: boolean;
  hasWeed: boolean;
  hasBug: boolean;
  fertilizerUsedThisSeason: number;
  stolenCount: number;
  stolenByPlayer?: boolean;
  lastEventCheckAt: number;
  harvestedYieldBonus?: number;
  neglectPenalty: number;
}

export interface FarmZoneState {
  id: FarmZoneId;
  unlocked: boolean;
  plots: PlotState[];
}

export interface FarmLogEntry {
  id: string;
  timestamp: number;
  icon: string;
  text: string;
  type: 'harvest' | 'steal' | 'dog' | 'help' | 'system' | 'level';
}

export interface NeighborFarm {
  id: string;
  name: string;
  title: string;
  avatarColor: string;
  personality: 'diligent' | 'friendly' | 'prankster' | 'master';
  bio: string;
  houseStyle: HouseStyle;
  dogBreed: DogBreed;
  dogAlertness: number;
  plots: PlotState[];
  lastSimulatedAt: number;
}

export interface DogState {
  name: string;
  breed: DogBreed;
  level: number;
  exp: number;
  mood: number;         // 0..100
  fedUntil: number;     // 饱腹截止时间
  lastPetAt: number;    // 上次撸狗时间
  lastTreasureAt: number; // 上次寻宝时间
  caughtCount: number;
  treasureCount: number;
}

export interface ManorState {
  houseLevel: number; // 1..5 农舍建筑等级
  facilities: ManorFacilityId[];
  coopEggsReady: number; // 散养鸡舍待拾取的土鸡蛋数量 (最多 6 个)
  lastEggCheckAt: number;
}

export interface InventoryState {
  seeds: Record<string, number>;
  fruits: Record<string, number>;
  lockedFruits: Record<string, boolean>;
  fertilizers: Record<FertilizerType, number>;
  dogFood: number; // 兼容旧存档（映射为 bone）
  dogFoods: Record<DogFoodType, number>;
}

export interface DecorationState {
  houseStyle: HouseStyle;
  unlockedHouses: HouseStyle[];
  unlockedDogs: DogBreed[];
  weatherTheme: WeatherTheme;
  farmerAvatar?: FarmerAvatarStyle;
}

export interface PlayerStats {
  totalHarvested: number;
  totalEarned: number;
  totalStolenFromNeighbors: number;
  totalHelpedNeighbors: number;
  totalEggsCollected: number;
  discoveredCrops: string[];
}

export interface GameState {
  version: number;
  farmName: string;
  signText?: string;
  level: number;
  exp: number;
  coins: number;
  activeZoneId: FarmZoneId;
  zones: Record<FarmZoneId, FarmZoneState>;
  plots: PlotState[]; // 始终指向当前主农场 sunny 的 plots，保持兼容
  manor: ManorState;
  pasture?: PastureState;
  inventory: InventoryState;
  dog: DogState;
  decorations: DecorationState;
  neighbors: NeighborFarm[];
  logs: FarmLogEntry[];
  stats: PlayerStats;
  lastSavedAt: number;
  lastNpcVisitAt: number;
  soundEnabled: boolean;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  createdAt: number;
}

export interface FlyingFruit {
  id: string;
  cropId: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  createdAt: number;
}
