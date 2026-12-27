import { PastureAnimalType, PastureHabitat } from '../types';

export interface PastureAnimalConfig {
  id: PastureAnimalType;
  name: string;
  habitat: PastureHabitat;
  unlockLevel: number;
  buyPrice: number;
  productName: string;
  productIcon: string;
  productSellPrice: number;
  produceMinutes: number; // 产出一批所需分钟
  batchYield: number;     // 每次产出的副产品数量
  maxReadyBatches: number;
  expPerCollect: number;
  spriteUrl: string;
  altSpriteUrl?: string;
  displayWidth: number;
  description: string;
}

export const PASTURE_ANIMALS: PastureAnimalConfig[] = [
  {
    id: 'rabbit',
    name: '小白兔',
    habitat: 'nest',
    unlockLevel: 1,
    buyPrice: 120,
    productName: '雪白兔毛',
    productIcon: '🐇',
    productSellPrice: 18,
    produceMinutes: 18,
    batchYield: 3,
    maxReadyBatches: 4,
    expPerCollect: 16,
    spriteUrl: '/assets/qq09_animal_rabbit.png',
    altSpriteUrl: '/assets/qq09_animal_rabbit_hop.png',
    displayWidth: 50,
    description: '2009 QQ牧场灵魂萌宠！住在「窝」里，爱蹦蹦跳跳讲冷知识，定期产出蓬松雪白兔毛。',
  },
  {
    id: 'sheep',
    name: '黑白脸小绵羊',
    habitat: 'shed',
    unlockLevel: 1,
    buyPrice: 220,
    productName: '纯白羊毛',
    productIcon: '🐑',
    productSellPrice: 26,
    produceMinutes: 25,
    batchYield: 4,
    maxReadyBatches: 4,
    expPerCollect: 24,
    spriteUrl: '/assets/qq09_animal_sheep.png',
    displayWidth: 74,
    description: '圆滚滚大眼睛的 2009 经典黑脸羊！住在「棚」里，产出高价纯白羊毛，收益非常稳健。',
  },
  {
    id: 'chicken',
    name: '散养小母鸡',
    habitat: 'nest',
    unlockLevel: 2,
    buyPrice: 180,
    productName: '农家鲜鸡蛋',
    productIcon: '🥚',
    productSellPrice: 22,
    produceMinutes: 20,
    batchYield: 4,
    maxReadyBatches: 4,
    expPerCollect: 20,
    spriteUrl: '/assets/qq09_animal_chicken.png',
    displayWidth: 56,
    description: '住在「窝」里的勤劳小母鸡，咯咯哒不断下鲜鸡蛋，性价比超高！',
  },
  {
    id: 'cow',
    name: '黑白花奶牛',
    habitat: 'shed',
    unlockLevel: 3,
    buyPrice: 460,
    productName: '醇香鲜牛奶',
    productIcon: '🥛',
    productSellPrice: 42,
    produceMinutes: 35,
    batchYield: 5,
    maxReadyBatches: 4,
    expPerCollect: 38,
    spriteUrl: '/assets/qq09_animal_cow.png',
    displayWidth: 88,
    description: '牧场致富王牌！住在「棚」里，定期产出高价值醇香鲜牛奶，一桶抵半块地！',
  },
];

export const PASTURE_ANIMAL_MAP: Record<PastureAnimalType, PastureAnimalConfig> = Object.fromEntries(
  PASTURE_ANIMALS.map((a) => [a.id, a])
) as Record<PastureAnimalType, PastureAnimalConfig>;

export interface PastureBuildingUpgrade {
  level: number;
  name: string;
  capacity: number;
  cost: number;
  minPastureLevel: number;
}

export const SHED_UPGRADES: PastureBuildingUpgrade[] = [
  { level: 1, name: '茅草小羊棚', capacity: 3, cost: 0, minPastureLevel: 1 },
  { level: 2, name: '宽敞原木棚', capacity: 5, cost: 650, minPastureLevel: 2 },
  { level: 3, name: '阳光大牧棚', capacity: 7, cost: 1600, minPastureLevel: 3 },
  { level: 4, name: '双层丰收棚', capacity: 9, cost: 3400, minPastureLevel: 4 },
  { level: 5, name: '皇家金顶牧棚', capacity: 12, cost: 6800, minPastureLevel: 5 },
];

export const NEST_UPGRADES: PastureBuildingUpgrade[] = [
  { level: 1, name: '稻草小兔窝', capacity: 3, cost: 0, minPastureLevel: 1 },
  { level: 2, name: '温暖木板窝', capacity: 5, cost: 550, minPastureLevel: 2 },
  { level: 3, name: '田园阳光窝', capacity: 7, cost: 1400, minPastureLevel: 3 },
  { level: 4, name: '花香精致窝', capacity: 9, cost: 2900, minPastureLevel: 4 },
  { level: 5, name: '童话金稻草窝', capacity: 12, cost: 5800, minPastureLevel: 5 },
];

export function pastureExpForNextLevel(level: number): number {
  return Math.round(180 + level * 140 + level * level * 45);
}

// 1:1 复刻图 1 经典的 2009 QQ 牧场动物头顶云朵冷知识 / 搞笑吐槽气泡！
export const PASTURE_QUOTES: string[] = [
  '据说正式把“年”定为岁之首的是汉朝。',
  '主银，再不去左侧磨坊添草，我就要啃白栅栏啦~',
  '隔壁农场今天白萝卜大丰收，快去顺两根！',
  '剪羊毛请轻一点，人家很怕痒的咩~',
  '兔兔这么可爱，记得经常点我摸摸头哦！',
  '你知道吗？2009年大家最爱半夜定闹钟收菜剪羊毛~',
  '我不是胖，我只是毛比较蓬松而已！',
  '今天阳光真好，躺在金黄稻草坪上打个盹最舒服啦~',
  '多盖几级大棚大窝，就能住下更多小伙伴啦！',
  '有菜千里来相会，有羊万里来剪毛~',
  '据说长颈鹿的舌头有将近半米长呢！',
  '快点点我吧，刚产的鲜毛热乎着呢~',
];
