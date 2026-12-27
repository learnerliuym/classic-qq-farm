import {
  CropConfig,
  DogBreed,
  DogFoodType,
  FarmZoneId,
  FertilizerType,
  HouseStyle,
  ManorFacilityId,
  SoilTier,
} from '../types';

export const CROPS: CropConfig[] = [
  {
    id: 'pasture_grass',
    name: '牧草',
    unlockLevel: 1,
    seedPrice: 20,
    sellPrice: 5,
    baseYield: 14,
    growMinutes: 12,
    stages: 5,
    exp: 10,
    seasons: 1,
    category: 'fast',
    description: '2009 原版经典开荒牧草！12分钟速生，除了卖金币，还能在 QQ 牧场免费喂小羊小兔！',
    color: '#73d13d',
  },
  {
    id: 'scallion',
    name: '小葱',
    unlockLevel: 1,
    seedPrice: 30,
    sellPrice: 6,
    baseYield: 12,
    growMinutes: 15,
    stages: 4,
    exp: 12,
    seasons: 1,
    category: 'fast',
    description: '15分钟速生小菜，摸鱼间隙随手收一把超解压！',
    color: '#52c41a',
  },
  {
    id: 'white_radish',
    name: '白萝卜',
    unlockLevel: 1,
    seedPrice: 80,
    sellPrice: 12,
    baseYield: 15,
    growMinutes: 45,
    stages: 5,
    exp: 24,
    seasons: 1,
    category: 'classic',
    description: '2009年梦开始的地方！茂密绿叶下露出白胖萝卜头，经典45分钟节拍。',
    color: '#f5f5f5',
  },
  {
    id: 'cabbage',
    name: '大白菜',
    unlockLevel: 1,
    seedPrice: 95,
    sellPrice: 13,
    baseYield: 16,
    growMinutes: 40,
    stages: 6,
    exp: 26,
    seasons: 1,
    category: 'classic',
    description: '2009 原版人气蔬菜！从嫩绿小苗卷心长成一颗水灵大白菜。',
    color: '#a0d911',
  },
  {
    id: 'carrot',
    name: '胡萝卜',
    unlockLevel: 2,
    seedPrice: 110,
    sellPrice: 15,
    baseYield: 16,
    growMinutes: 55,
    stages: 5,
    exp: 30,
    seasons: 1,
    category: 'classic',
    description: '脆甜爽口的大胡萝卜，细羽绿叶下露出橙红萝卜头，稳赚不赔。',
    color: '#fa8c16',
  },
  {
    id: 'wheat',
    name: '小麦',
    unlockLevel: 2,
    seedPrice: 125,
    sellPrice: 16,
    baseYield: 18,
    growMinutes: 50,
    stages: 6,
    exp: 34,
    seasons: 1,
    category: 'classic',
    description: '金黄饱满的丰收麦穗，风吹麦浪超有田园气息。',
    color: '#fadb14',
  },
  {
    id: 'rice',
    name: '水稻',
    unlockLevel: 3,
    seedPrice: 135,
    sellPrice: 17,
    baseYield: 18,
    growMinutes: 60,
    stages: 6,
    exp: 36,
    seasons: 1,
    category: 'classic',
    description: '2009 原版自带水田埂的经典水稻，抽穗泛金后颗粒归仓！',
    color: '#d4b106',
  },
  {
    id: 'corn',
    name: '玉米',
    unlockLevel: 3,
    seedPrice: 145,
    sellPrice: 17,
    baseYield: 18,
    growMinutes: 65,
    stages: 6,
    exp: 38,
    seasons: 1,
    category: 'classic',
    description: '高大宽叶玉米秆，生长期会抽玉米穗花，成熟结出金黄大棒子。',
    color: '#fadb14',
  },
  {
    id: 'potato',
    name: '土豆',
    unlockLevel: 4,
    seedPrice: 180,
    sellPrice: 20,
    baseYield: 18,
    growMinutes: 75,
    stages: 6,
    exp: 46,
    seasons: 1,
    category: 'classic',
    description: '埋在土里的宝藏，成熟时土包裂开露出圆滚滚的金黄大土豆！',
    color: '#d4a359',
  },
  {
    id: 'pea',
    name: '豌豆',
    unlockLevel: 4,
    seedPrice: 195,
    sellPrice: 21,
    baseYield: 19,
    growMinutes: 70,
    stages: 6,
    exp: 48,
    seasons: 1,
    category: 'classic',
    description: '2009 原版开粉紫色小花、挂满饱满翠绿豆荚的经典豌豆！',
    color: '#95de64',
  },
  {
    id: 'tomato',
    name: '番茄',
    unlockLevel: 5,
    seedPrice: 225,
    sellPrice: 23,
    baseYield: 20,
    growMinutes: 85,
    stages: 6,
    exp: 54,
    seasons: 1,
    category: 'classic',
    description: '开小黄花后挂满红彤彤西红柿，好友们最爱惦记的经典菜。',
    color: '#f5222d',
  },
  {
    id: 'chili',
    name: '红辣椒',
    unlockLevel: 5,
    seedPrice: 245,
    sellPrice: 25,
    baseYield: 20,
    growMinutes: 80,
    stages: 6,
    exp: 58,
    seasons: 1,
    category: 'classic',
    description: '先开满枝小白花，随后结满火红朝天椒，红红火火！',
    color: '#ff4d4f',
  },
  {
    id: 'eggplant',
    name: '紫茄子',
    unlockLevel: 6,
    seedPrice: 270,
    sellPrice: 27,
    baseYield: 20,
    growMinutes: 100,
    stages: 6,
    exp: 64,
    seasons: 1,
    category: 'long',
    description: '淡紫茄花谢后挂满油亮紫胖大茄子，适合午休前种下一茬。',
    color: '#722ed1',
  },
  {
    id: 'jujube',
    name: '红枣',
    unlockLevel: 6,
    seedPrice: 330,
    sellPrice: 22,
    baseYield: 22,
    growMinutes: 95,
    stages: 6,
    exp: 62,
    seasons: 2,
    category: 'multi',
    description: '【两季作物】2009 原版满树红玛瑙般的经典小枣树！',
    color: '#cf1322',
  },
  {
    id: 'strawberry',
    name: '草莓',
    unlockLevel: 7,
    seedPrice: 380,
    sellPrice: 24,
    baseYield: 22,
    growMinutes: 70,
    stages: 6,
    exp: 56,
    seasons: 2,
    category: 'multi',
    description: '【两季作物】开出小白花后叶下结满鲜红草莓，收完自动回退开花期！',
    color: '#eb2f96',
  },
  {
    id: 'pumpkin',
    name: '南瓜',
    unlockLevel: 8,
    seedPrice: 380,
    sellPrice: 46,
    baseYield: 16,
    growMinutes: 125,
    stages: 6,
    exp: 82,
    seasons: 1,
    category: 'long',
    description: '开出大朵金黄喇叭花，成熟结出圆滚滚的大金瓜，身价极高。',
    color: '#fa541c',
  },
  {
    id: 'apple',
    name: '红苹果',
    unlockLevel: 8,
    seedPrice: 460,
    sellPrice: 34,
    baseYield: 20,
    growMinutes: 110,
    stages: 6,
    exp: 74,
    seasons: 2,
    category: 'multi',
    description: '【两季作物】2009 原版超人气果树！先开粉色苹果花，再结满枝红苹果。',
    color: '#f5222d',
  },
  {
    id: 'rose',
    name: '红玫瑰',
    unlockLevel: 10,
    seedPrice: 540,
    sellPrice: 44,
    baseYield: 18,
    growMinutes: 90,
    stages: 6,
    exp: 78,
    seasons: 2,
    category: 'multi',
    description: '【两季作物】浪漫经典的红玫瑰花丛，香气飘满整个 2009 农场。',
    color: '#cf1322',
  },
];

export const CROP_MAP: Record<string, CropConfig> = Object.fromEntries(
  CROPS.map((c) => [c.id, c])
);

export const STAGE_NAMES_4 = ['种子', '发芽', '长叶', '成熟'];
export const STAGE_NAMES_5 = ['种子', '发芽', '小叶', '大叶', '成熟'];
export const STAGE_NAMES_6 = ['种子', '发芽', '小叶', '大叶', '开花', '成熟'];

export function getStageNames(stages: number): string[] {
  if (stages === 4) return STAGE_NAMES_4;
  if (stages === 5) return STAGE_NAMES_5;
  return STAGE_NAMES_6;
}

export const SOIL_CONFIG: Record<
  SoilTier,
  {
    name: string;
    yieldMult: number;
    speedMult: number;
    unlockLevel: number;
    upgradeCost: number;
    nextTier: SoilTier | null;
    desc: string;
    color: string;
  }
> = {
  normal: {
    name: '普通黄土',
    yieldMult: 1.0,
    speedMult: 1.0,
    unlockLevel: 1,
    upgradeCost: 0,
    nextTier: 'red',
    desc: '经典肥沃的农田黄土',
    color: '#a97442',
  },
  red: {
    name: '红土地',
    yieldMult: 1.2,
    speedMult: 1.08,
    unlockLevel: 4,
    upgradeCost: 680,
    nextTier: 'black',
    desc: '产量 +20%，生长提速 8%',
    color: '#b84a39',
  },
  black: {
    name: '黑土地',
    yieldMult: 1.35,
    speedMult: 1.18,
    unlockLevel: 7,
    upgradeCost: 1800,
    nextTier: 'gold',
    desc: '产量 +35%，生长提速 18%',
    color: '#4a433d',
  },
  gold: {
    name: '金土地',
    yieldMult: 1.55,
    speedMult: 1.3,
    unlockLevel: 10,
    upgradeCost: 4200,
    nextTier: null,
    desc: '传奇金土！产量 +55%，生长提速 30%',
    color: '#d4a017',
  },
};

export const PLOT_UNLOCK_RULES: { level: number; cost: number }[] = [
  { level: 1, cost: 0 },
  { level: 1, cost: 0 },
  { level: 1, cost: 0 },
  { level: 1, cost: 0 },
  { level: 1, cost: 0 },
  { level: 1, cost: 0 },
  { level: 2, cost: 220 },
  { level: 2, cost: 340 },
  { level: 3, cost: 500 },
  { level: 4, cost: 720 },
  { level: 4, cost: 980 },
  { level: 5, cost: 1300 },
  { level: 6, cost: 1700 },
  { level: 7, cost: 2200 },
  { level: 8, cost: 2800 },
  { level: 9, cost: 3600 },
  { level: 10, cost: 4600 },
  { level: 11, cost: 5800 },
];

export const FERTILIZER_CONFIG: Record<
  FertilizerType,
  { name: string; price: number; reduceMinutes: number; desc: string; color: string }
> = {
  normal: {
    name: '普通化肥',
    price: 55,
    reduceMinutes: 15,
    desc: '缩短 15 分钟生长时间（每季限用 2 次）',
    color: '#73d13d',
  },
  organic: {
    name: '有机化肥',
    price: 140,
    reduceMinutes: 45,
    desc: '缩短 45 分钟生长时间，轻松催熟经典作物！',
    color: '#36cfc9',
  },
  super: {
    name: '极速营养液',
    price: 260,
    reduceMinutes: 90,
    desc: '强效催熟 90 分钟，防偷抢收神器！',
    color: '#ff85c0',
  },
};

// ==========================================
// 多开分农场配置（3 大主题庄园园区）
// ==========================================

export const FARM_ZONES: {
  id: FarmZoneId;
  name: string;
  shortName: string;
  icon: string;
  unlockLevel: number;
  cost: number;
  speedBonus: number;   // 额外生长加速比例
  yieldBonus: number;   // 额外产量比例
  initialUnlockedPlots: number;
  initialRedSoilCount: number;
  desc: string;
  perkText: string;
}[] = [
  {
    id: 'sunny',
    name: '一号庄园 · 阳光田园',
    shortName: '阳光田园',
    icon: '🌿',
    unlockLevel: 1,
    cost: 0,
    speedBonus: 0,
    yieldBonus: 0,
    initialUnlockedPlots: 6,
    initialRedSoilCount: 0,
    desc: '经典温暖的起点主庄园，四季阳光充沛。',
    perkText: '基础主庄园 · 18块地可扩展',
  },
  {
    id: 'sakura',
    name: '二号庄园 · 樱花梯田',
    shortName: '樱花梯田',
    icon: '🌸',
    unlockLevel: 3,
    cost: 1600,
    speedBonus: 0.15,
    yieldBonus: 0.05,
    initialUnlockedPlots: 6,
    initialRedSoilCount: 2,
    desc: '漫天飘落像素樱花瓣的春日梯田，灵气充沛，作物长得更快！',
    perkText: '全园生长提速 +15%、产量 +5%，附赠 6 块地（含 2 块红土）',
  },
  {
    id: 'harbor',
    name: '三号庄园 · 金秋海湾',
    shortName: '金秋海湾',
    icon: '🌅',
    unlockLevel: 5,
    cost: 3800,
    speedBonus: 0.1,
    yieldBonus: 0.25,
    initialUnlockedPlots: 6,
    initialRedSoilCount: 4,
    desc: '依山傍水的黄金冲积平原，土质异常肥沃，每季丰收爆棚！',
    perkText: '全园产量 +25%、生长 +10%，附赠 6 块地（含 4 块红土）',
  },
];

export const FARM_ZONE_MAP: Record<FarmZoneId, (typeof FARM_ZONES)[number]> = Object.fromEntries(
  FARM_ZONES.map((z) => [z.id, z])
) as Record<FarmZoneId, (typeof FARM_ZONES)[number]>;

// ==========================================
// 农舍建筑升级阶梯（Lv.1 → Lv.5）
// ==========================================

export const HOUSE_UPGRADES: {
  level: number;
  name: string;
  cost: number;
  unlockLevel: number;
  sellBonus: number;  // 卖菜价格加成
  expBonus: number;   // 经验加成
  speedBonus: number; // 生长提速
  desc: string;
}[] = [
  {
    level: 1,
    name: '经典农家木屋',
    cost: 0,
    unlockLevel: 1,
    sellBonus: 0,
    expBonus: 0,
    speedBonus: 0,
    desc: '2009 复古温馨起点小屋',
  },
  {
    level: 2,
    name: '红砖复式农舍',
    cost: 650,
    unlockLevel: 2,
    sellBonus: 0.08,
    expBonus: 0.05,
    speedBonus: 0,
    desc: '扩建阁楼与鲜花窗台 · 卖菜 +8%，经验 +5%',
  },
  {
    level: 3,
    name: '田园双层小洋房',
    cost: 1650,
    unlockLevel: 4,
    sellBonus: 0.16,
    expBonus: 0.12,
    speedBonus: 0.04,
    desc: '精致阳台的乡村洋楼 · 卖菜 +16%，经验 +12%，提速 +4%',
  },
  {
    level: 4,
    name: '阳光钟楼大庄园',
    cost: 3600,
    unlockLevel: 6,
    sellBonus: 0.25,
    expBonus: 0.18,
    speedBonus: 0.08,
    desc: '带复古钟塔的豪华庄园主楼 · 卖菜 +25%，经验 +18%，提速 +8%',
  },
  {
    level: 5,
    name: '传奇像素梦幻城堡',
    cost: 7800,
    unlockLevel: 9,
    sellBonus: 0.36,
    expBonus: 0.25,
    speedBonus: 0.12,
    desc: '金顶飘旗的终极梦幻城堡 · 卖菜 +36%，经验 +25%，提速 +12%',
  },
];

// ==========================================
// 庄园景观设施摆件（买了立刻出现在 2.5D 庄园草坪上！）
// ==========================================

export const MANOR_FACILITIES: {
  id: ManorFacilityId;
  name: string;
  icon: string;
  cost: number;
  unlockLevel: number;
  effectText: string;
  desc: string;
}[] = [
  {
    id: 'well',
    name: '复古石砌水井',
    icon: '💧',
    cost: 420,
    unlockLevel: 1,
    effectText: '全庄园干旱几率 -40%',
    desc: '摆在农舍旁的古朴手摇水井，清泉滋润全园土地。',
  },
  {
    id: 'pond',
    name: '荷花小鱼塘',
    icon: '🦆',
    cost: 880,
    unlockLevel: 2,
    effectText: '全庄园作物产量 +8%',
    desc: '波光粼粼的小池塘，盛开粉红荷花，还有可爱像素小黄鸭游水！',
  },
  {
    id: 'beehive',
    name: '阳光蜜蜂箱',
    icon: '🐝',
    cost: 1200,
    unlockLevel: 3,
    effectText: '全庄园生长速度 +8%',
    desc: '勤劳的像素小蜜蜂绕着花田授粉，作物长得格外欢实！',
  },
  {
    id: 'arch',
    name: '鲜花木拱门',
    icon: '🌸',
    cost: 1450,
    unlockLevel: 3,
    effectText: '收获与照料经验 +12%',
    desc: '开满五彩鲜花的田园迎宾拱门，让庄园颜值瞬间拉满！',
  },
  {
    id: 'coop',
    name: '欢乐散养鸡舍',
    icon: '🐔',
    cost: 1950,
    unlockLevel: 4,
    effectText: '每15分钟自动产土鸡蛋（点击小鸡拾取换金币！）',
    desc: '2只圆滚滚的像素小母鸡在草地上散步啄米，躺着也能收鸡蛋赚钱！',
  },
  {
    id: 'lantern',
    name: '祈福石灯阵',
    icon: '🏮',
    cost: 2400,
    unlockLevel: 5,
    effectText: '卖菜价格 +10%，傍晚星夜自动点亮暖灯！',
    desc: '庄园角落点起暖融融的复古石灯笼，丰收好运滚滚来。',
  },
];

export const MANOR_FACILITY_MAP: Record<ManorFacilityId, (typeof MANOR_FACILITIES)[number]> =
  Object.fromEntries(MANOR_FACILITIES.map((f) => [f.id, f])) as Record<
    ManorFacilityId,
    (typeof MANOR_FACILITIES)[number]
  >;

export const EGG_SELL_PRICE = 38;
export const EGG_INTERVAL_MS = 15 * 60_000;
export const MAX_COOP_EGGS = 6;

// ==========================================
// 多种狗狗粮食与养成配置
// ==========================================

export const DOG_FOODS: Record<
  DogFoodType,
  {
    name: string;
    icon: string;
    price: number;
    hours: number;
    moodGain: number;
    expGain: number;
    triggersTreasure: boolean;
    desc: string;
  }
> = {
  bone: {
    name: '经典肉骨头',
    icon: '🦴',
    price: 80,
    hours: 8,
    moodGain: 22,
    expGain: 28,
    triggersTreasure: false,
    desc: '补充 8 小时看家体力，狗狗心情 +22，经验 +28',
  },
  steak: {
    name: '香嫩牛排罐头',
    icon: '🥩',
    price: 175,
    hours: 16,
    moodGain: 48,
    expGain: 68,
    triggersTreasure: false,
    desc: '补充 16 小时体力，心情 +48，狗狗快速成长！',
  },
  feast: {
    name: '黄金营养大餐',
    icon: '🍖',
    price: 310,
    hours: 24,
    moodGain: 100,
    expGain: 135,
    triggersTreasure: true,
    desc: '24 小时满活力 + 心情爆满，并立即触发一次「出门寻宝」叼回好礼！',
  },
};

export const DOG_FOOD_PRICE = DOG_FOODS.bone.price;
export const DOG_FOOD_HOURS = DOG_FOODS.bone.hours;

export function dogExpForNextLevel(dogLevel: number): number {
  return Math.floor(60 + (dogLevel - 1) * 55 + Math.pow(dogLevel - 1, 1.4) * 20);
}

export const HOUSE_STYLES: Record<
  HouseStyle,
  { name: string; price: number; desc: string }
> = {
  classic: {
    name: '经典红瓦风格',
    price: 0,
    desc: '记忆中最温暖的红瓦白墙配色（随农舍等级进化外观）',
  },
  windmill: {
    name: '海蓝风车风格',
    price: 1200,
    desc: '清爽童话蓝顶庄园配色（随农舍等级进化外观）',
  },
  pumpkin: {
    name: '金秋南瓜城堡',
    price: 2600,
    desc: '丰收节限定的复古像素南瓜童话外观',
  },
};

export const DOG_BREEDS: Record<
  DogBreed,
  { name: string; defaultPetName: string; price: number; catchBonus: number; desc: string }
> = {
  yellow: {
    name: '中华田园大黄',
    defaultPetName: '大黄',
    price: 0,
    catchBonus: 0.78,
    desc: '忠诚憨厚的看门大黄狗，见谁偷菜汪汪叫',
  },
  corgi: {
    name: '短腿小柯基',
    defaultPetName: '墩墩',
    price: 900,
    catchBonus: 0.85,
    desc: '小短腿跑得飞快，咬住裤脚绝不松口',
  },
  husky: {
    name: '机灵哈士奇',
    defaultPetName: '二哈',
    price: 1800,
    catchBonus: 0.92,
    desc: '虽然偶尔犯傻，但护菜威慑力拉满，寻宝手气极旺！',
  },
};

export function expForNextLevel(level: number): number {
  return Math.floor(100 + (level - 1) * 85 + Math.pow(level - 1, 1.55) * 35);
}
