import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CROP_MAP,
  FARM_ZONE_MAP,
  FERTILIZER_CONFIG,
  HOUSE_UPGRADES,
  SOIL_CONFIG,
  getStageNames,
} from '../data/gameData';
import {
  formatRemainingTime,
  getPlotGrowthInfo,
  getPlotUnlockInfo,
} from '../engine/farmLogic';
import {
  BeehiveSprite,
  BugSprite,
  ChickenCoopSprite,
  CropSprite,
  DogHouseSprite,
  DogSprite,
  DryDropSprite,
  FarmerAvatarSprite,
  FlowerArchSprite,
  HouseSprite,
  LanternSprite,
  PondSprite,
  ScarecrowSprite,
  SignboardSprite,
  SoilTileSprite,
  WeedSprite,
  WellSprite,
} from '../engine/pixelSprites';
import {
  DogBreed,
  DogState,
  FarmZoneId,
  FarmerAvatarStyle,
  FertilizerType,
  HouseStyle,
  ManorFacilityId,
  NeighborFarm,
  PlotState,
  ToolType,
  WeatherTheme,
} from '../types';

interface FarmSceneProps {
  farmTitle: string;
  playerName: string;
  signText: string;
  subtitle?: string;
  zoneId: FarmZoneId;
  plots: PlotState[];
  isNeighbor: boolean;
  neighbor?: NeighborFarm | null;
  houseStyle: HouseStyle;
  houseLevel: number;
  farmerAvatar: FarmerAvatarStyle;
  facilities: ManorFacilityId[];
  coopEggsReady: number;
  extraSpeedMult: number;
  extraYieldMult: number;
  dog?: DogState;
  neighborDogBreed?: DogBreed;
  neighborDogAlertness?: number;
  weatherTheme: WeatherTheme;
  selectedTool: ToolType;
  selectedSeedId: string;
  selectedFertilizer: FertilizerType;
  playerLevel: number;
  playerExp: number;
  playerNextExp: number;
  playerCoins: number;
  playerKarma: number;
  now: number;
  onPlotAction: (plotIndex: number, clientX: number, clientY: number) => void;
  onPetDog: (clientX: number, clientY: number) => void;
  onOpenDogPanel: () => void;
  onOpenManorPanel: (tab?: 'house' | 'facilities' | 'zones') => void;
  onCollectEggs: (clientX: number, clientY: number) => void;
  onEditSignText: (text: string) => void;
  onCycleFarmerAvatar: () => void;
  onOpenPasturePreview: () => void;
  onOpenLogPanel: () => void;
  onBackHome?: () => void;
}

const STAGE_W = 960;
const STAGE_H = 600;

// 1:1 复刻 2009 经典 QQ 农场：严丝合缝的 2:1 等距无缝拼接田块网格
const TW = 64;
const TH = 32;
const SX = 64;
const SY = 32;
const ORIGIN_X = 336;
const ORIGIN_Y = 256;

const SIGN_PRESETS = [
  '哥种的不是萝卜\n是寂寞',
  '有菜千里来相会',
  '偷菜留情\n顺手浇水',
];

function getIsoCenter(row: number, col: number): { cx: number; cy: number } {
  return {
    cx: ORIGIN_X + (col - row) * SX,
    cy: ORIGIN_Y + (col + row) * SY,
  };
}

function getPlotIsoCenter(index: number): { cx: number; cy: number; row: number; col: number } {
  const row = Math.floor(index / 6);
  const col = index % 6;
  const { cx, cy } = getIsoCenter(row, col);
  return { row, col, cx, cy };
}

function resolveSkyTheme(theme: WeatherTheme): 'day' | 'sunset' | 'night' {
  if (theme !== 'auto') return theme;
  const hour = new Date().getHours();
  if (hour >= 17 && hour < 20) return 'sunset';
  if (hour >= 20 || hour < 6) return 'night';
  return 'day';
}

/** 2009 经典 QQ 农场蓝色/绿色八角星形等级徽章 */
function LevelStarBadge({ level, color = '#3ca4f2' }: { level: number; color?: string }) {
  return (
    <div style={{ position: 'relative', width: 28, height: 28, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="28" height="28" viewBox="0 0 32 32" style={{ position: 'absolute', inset: 0, filter: 'drop-shadow(0 1px 1px rgba(15,65,110,0.45))' }}>
        <polygon
          points="16,2 20,7 26,6 25,12 30,16 25,20 26,26 20,25 16,30 12,25 6,26 7,20 2,16 7,12 6,6 12,7"
          fill={color}
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          fontSize: level >= 100 ? 10 : 12,
          fontWeight: 900,
          color: '#ffffff',
          textShadow: '0 1px 1px rgba(10,55,95,0.85)',
          fontFamily: 'Arial, sans-serif',
          lineHeight: 1,
        }}
      >
        {level}
      </span>
    </div>
  );
}

/** 2009 经典 QQ 农场左上角半透明冰蓝玻璃玩家栏 */
function HudGlassRow({
  name,
  exp,
  nextExp,
  level,
  coins,
  karma,
  avatarBg,
  avatarText,
  isSelf,
  onClickBubble,
}: {
  name: string;
  exp: number;
  nextExp: number;
  level: number;
  coins: number;
  karma: number;
  avatarBg: string;
  avatarText: string;
  isSelf: boolean;
  onClickBubble?: () => void;
}) {
  const pct = Math.min(100, Math.round((exp / Math.max(1, nextExp)) * 100));
  return (
    <div className="qq09-hud-card" style={{ minWidth: 266 }}>
      {/* 2009 经典方形 QQ 头像框 */}
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 3,
          border: '2px solid rgba(255,255,255,0.95)',
          boxShadow: '0 1px 3px rgba(24, 68, 102, 0.35)',
          overflow: 'hidden',
          flexShrink: 0,
          background: avatarBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        {isSelf ? (
          <img
            src="/assets/qq09_farmer_male.png"
            alt="头像"
            draggable={false}
            style={{
              position: 'absolute',
              top: 1,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 56,
              height: 'auto',
            }}
          />
        ) : (
          <span
            style={{
              color: '#fff',
              fontSize: 15,
              fontWeight: 900,
              textShadow: '0 1px 2px rgba(0,0,0,0.45)',
              letterSpacing: 1,
            }}
          >
            {avatarText}
          </span>
        )}
      </div>

      {/* 右侧昵称 + 蓝色胶囊经验条 + 八角星等级 + 金币人品 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 800,
            color: '#1f4463',
            textShadow: '0 1px 0 rgba(255,255,255,0.9)',
            lineHeight: 1.15,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: 165,
          }}
        >
          {name}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {/* 2009 蓝色光泽胶囊经验条（内嵌数值） */}
          <div
            style={{
              position: 'relative',
              width: 112,
              height: 14,
              borderRadius: 99,
              background: 'linear-gradient(180deg, #d7ecf7 0%, #f4fbff 100%)',
              border: '1.5px solid #ffffff',
              boxShadow: 'inset 0 1px 2px rgba(20,76,120,0.28), 0 1px 2px rgba(16,66,108,0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.max(8, pct)}%`,
                height: '100%',
                borderRadius: 99,
                background: 'linear-gradient(180deg, #62c5ff 0%, #2492e8 55%, #1676cc 100%)',
                transition: 'width 0.35s ease',
              }}
            />
            <span
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 10,
                fontWeight: 800,
                color: '#1b3f5e',
                textShadow: '0 0 3px #ffffff, 0 0 2px #ffffff',
                fontFamily: 'Arial, sans-serif',
              }}
            >
              {exp} / {nextExp}
            </span>
          </div>

          <LevelStarBadge level={level} color={isSelf ? '#3ca4f2' : '#4ab5f7'} />

          {!isSelf && onClickBubble && (
            <button
              onClick={onClickBubble}
              title="查看好友动态与留言"
              style={{
                width: 22,
                height: 20,
                borderRadius: '50%',
                border: '1.5px solid #ffffff',
                background: 'linear-gradient(180deg, #74caff 0%, #3194e3 100%)',
                color: '#fff',
                fontSize: 10,
                fontWeight: 900,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 0,
                boxShadow: '0 1px 2px rgba(20,70,115,0.35)',
              }}
            >
              ···
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, lineHeight: 1.15 }}>
          <span>
            <span style={{ color: '#456b87', fontWeight: 700, textShadow: '0 1px 0 rgba(255,255,255,0.85)' }}>金币 </span>
            <span
              style={{
                color: '#eb5518',
                fontWeight: 900,
                fontFamily: 'Arial, sans-serif',
                textShadow: '0 1px 0 rgba(255,255,255,0.9)',
              }}
            >
              {coins.toLocaleString()}
            </span>
          </span>
          <span>
            <span style={{ color: '#456b87', fontWeight: 700, textShadow: '0 1px 0 rgba(255,255,255,0.85)' }}>人品 </span>
            <span
              style={{
                color: '#25943c',
                fontWeight: 900,
                fontFamily: 'Arial, sans-serif',
                textShadow: '0 1px 0 rgba(255,255,255,0.9)',
              }}
            >
              {karma}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

export const FarmScene: React.FC<FarmSceneProps> = ({
  farmTitle,
  playerName,
  signText,
  subtitle,
  zoneId,
  plots,
  isNeighbor,
  neighbor,
  houseStyle,
  houseLevel = 1,
  farmerAvatar = 'classic',
  facilities = [],
  coopEggsReady = 0,
  extraSpeedMult = 1,
  extraYieldMult = 1,
  dog,
  neighborDogBreed,
  neighborDogAlertness,
  weatherTheme,
  selectedTool,
  selectedSeedId,
  selectedFertilizer,
  playerLevel,
  playerExp,
  playerNextExp,
  playerCoins,
  playerKarma,
  now,
  onPlotAction,
  onPetDog,
  onOpenDogPanel,
  onOpenManorPanel,
  onCollectEggs,
  onEditSignText,
  onCycleFarmerAvatar,
  onOpenPasturePreview,
  onOpenLogPanel,
  onBackHome,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [editingSign, setEditingSign] = useState(false);
  const [signDraft, setSignDraft] = useState(signText);
  const [hoverDog, setHoverDog] = useState(false);
  const [hoverHouse, setHoverHouse] = useState(false);
  const draggingRef = useRef(false);
  const lastDraggedPlotRef = useRef<number | null>(null);

  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(1);

  useEffect(() => {
    setSignDraft(signText);
  }, [signText]);

  useEffect(() => {
    const el = stageWrapperRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth || STAGE_W;
      setScale(Math.min(1.16, w / STAGE_W));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const sky = resolveSkyTheme(weatherTheme);
  const activeZone: FarmZoneId = isNeighbor ? 'sunny' : zoneId;
  const bgUrl = `/assets/qq09_bg_${activeZone}.jpg`;

  const dogBreed: DogBreed = isNeighbor
    ? neighborDogBreed || 'yellow'
    : dog?.breed || 'yellow';

  const dogFed = isNeighbor ? true : (dog?.fedUntil || 0) > now;
  const dogRemainingMs = !isNeighbor && dog ? Math.max(0, dog.fedUntil - now) : 0;
  const houseCfg = HOUSE_UPGRADES[Math.min(HOUSE_UPGRADES.length - 1, Math.max(0, houseLevel - 1))];
  const hasFac = (id: ManorFacilityId) => !isNeighbor && Array.isArray(facilities) && facilities.includes(id);
  const pondUnlocked = hasFac('pond');
  const isLit = sky === 'sunset' || sky === 'night';

  const hoveredPlot = hoveredIndex !== null ? plots[hoveredIndex] : null;

  const hoverSummary = useMemo(() => {
    if (!hoveredPlot) return null;
    if (!hoveredPlot.unlocked) {
      if (isNeighbor) return { title: `第 ${hoveredPlot.index + 1} 块未开垦草地`, detail: '好友尚未开垦这块土地' };
      const rule = getPlotUnlockInfo(hoveredPlot.index);
      const canUnlock = playerLevel >= rule.level && playerCoins >= rule.cost;
      return {
        title: `未开垦草地 (#${hoveredPlot.index + 1})`,
        detail: `开垦条件：Lv.${rule.level} 且 ${rule.cost} 金币 ${canUnlock ? '· 点击立即翻土开垦！' : '（暂未满足）'}`,
      };
    }

    const soil = SOIL_CONFIG[hoveredPlot.soil];
    if (!hoveredPlot.cropId) {
      const nextTier = soil.nextTier ? SOIL_CONFIG[soil.nextTier] : null;
      return {
        title: `#${hoveredPlot.index + 1} 空闲 · ${soil.name}`,
        detail:
          selectedTool === 'upgrade' && nextTier
            ? `升级为 ${nextTier.name}：需 Lv.${nextTier.unlockLevel} + ${nextTier.upgradeCost} 金币（${nextTier.desc}）`
            : isNeighbor
            ? '好友这块地目前空着'
            : `土地加成：${soil.desc} ｜ 选「播种」点击种下 ${CROP_MAP[selectedSeedId]?.name || '种子'}`,
      };
    }

    const crop = CROP_MAP[hoveredPlot.cropId];
    if (hoveredPlot.withered) {
      return {
        title: `#${hoveredPlot.index + 1} 已枯萎 · ${crop.name}`,
        detail: isNeighbor ? '已收获枯萎的土地' : '使用「铲子」或「小手」翻地重种（+3 经验）',
      };
    }

    const info = getPlotGrowthInfo(
      hoveredPlot,
      now,
      isNeighbor ? 1 : extraSpeedMult,
      isNeighbor ? 1 : extraYieldMult
    );
    const stageNames = getStageNames(crop.stages);
    const stageName = stageNames[info.stageIndex] || '生长中';
    const statuses: string[] = [];
    if (hoveredPlot.hasDry) statuses.push('缺水');
    if (hoveredPlot.hasWeed) statuses.push('有草');
    if (hoveredPlot.hasBug) statuses.push('生虫');
    const seasonTag = crop.seasons > 1 ? ` [第${hoveredPlot.season}/${crop.seasons}季]` : '';

    return {
      title: `#${hoveredPlot.index + 1} ${crop.name}${seasonTag} · ${soil.name} · ${stageName}`,
      detail: info.isMature
        ? isNeighbor
          ? hoveredPlot.stolenByPlayer
            ? '这块菜你本季已经顺过啦，给好友留点吧~'
            : `已成熟！当前约 ${info.currentYield} 个，用手点击顺走 1~2 个`
          : `已成熟！可收获 ${info.currentYield} 个（含庄园加成，+${crop.exp} 基础经验）`
        : `剩余 ${formatRemainingTime(info.remainingMs)} ｜ 预计产 ${info.currentYield} 个${
            statuses.length ? ' ｜ 需照料：' + statuses.join('、') : ' ｜ 长势良好'
          }${
            !isNeighbor && selectedTool === 'fertilizer'
              ? ` ｜ 点击施用${FERTILIZER_CONFIG[selectedFertilizer].name}（本季 ${hoveredPlot.fertilizerUsedThisSeason}/2）`
              : ''
          }`,
    };
  }, [
    extraSpeedMult,
    extraYieldMult,
    hoveredPlot,
    isNeighbor,
    now,
    playerCoins,
    playerLevel,
    selectedFertilizer,
    selectedSeedId,
    selectedTool,
  ]);

  const sortedPlots = useMemo(() => {
    return [...plots].sort((a, b) => {
      const pa = getPlotIsoCenter(a.index);
      const pb = getPlotIsoCenter(b.index);
      const depthDiff = pa.row + pa.col - (pb.row + pb.col);
      return depthDiff !== 0 ? depthDiff : pa.col - pb.col;
    });
  }, [plots]);

  // 2009 原版截图左前方标志性的第 4 排紧密相连绿色草垄护边（始终保持经典 4×6 农田轮廓）
  const frontGrassCurb = useMemo(() => {
    return [0, 1, 2, 3, 4, 5].map((col) => {
      const { cx, cy } = getIsoCenter(3, col);
      return { col, cx, cy };
    });
  }, []);

  const handleMouseUpGlobal = () => {
    draggingRef.current = false;
    lastDraggedPlotRef.current = null;
  };

  const ambientBgFilter =
    sky === 'night'
      ? 'brightness(0.58) saturate(0.9) hue-rotate(14deg)'
      : sky === 'sunset'
      ? 'sepia(0.22) saturate(1.14) brightness(0.96)'
      : 'none';

  // 好友展示用虚拟等级与金币
  const nbLevel = neighbor
    ? neighbor.id === 'grandma_chen'
      ? 48
      : neighbor.id === 'xiaomei'
      ? 36
      : neighbor.id === 'uncle_wang'
      ? 42
      : 28
    : 1;
  const nbCoins = neighbor
    ? neighbor.id === 'grandma_chen'
      ? 790165
      : neighbor.id === 'xiaomei'
      ? 248600
      : neighbor.id === 'uncle_wang'
      ? 512840
      : 13170
    : 0;
  const nbKarma = neighbor
    ? neighbor.id === 'xiaomei'
      ? 39
      : neighbor.id === 'grandma_chen'
      ? 28
      : neighbor.id === 'uncle_wang'
      ? 19
      : 6
    : 0;

  const neighborSlogan = neighbor
    ? neighbor.id === 'uncle_wang'
      ? '有菜千里来相会'
      : neighbor.id === 'xiaomei'
      ? '采菊东篱下\n悠然见草莓'
      : neighbor.id === 'aqiang'
      ? '哥偷的不是菜\n是寂寞'
      : '满园春色关不住\n金土大南瓜'
    : signText;

  const displaySignLines = (isNeighbor ? neighborSlogan : signText || '哥种的不是萝卜\n是寂寞')
    .split('\n')
    .slice(0, 2);

  return (
    <div
      onMouseUp={handleMouseUpGlobal}
      onMouseLeave={handleMouseUpGlobal}
      style={{
        position: 'relative',
        borderRadius: 8,
        border: '1.5px solid #7ab5dc',
        overflow: 'hidden',
        boxShadow: '0 6px 20px rgba(24, 72, 114, 0.22)',
        background: '#7cc946',
      }}
    >
      {/* ========= 2009 经典 QQ 农场 1:1 复古大舞台 ========= */}
      <div
        ref={stageWrapperRef}
        style={{
          width: '100%',
          height: Math.round(STAGE_H * scale),
          position: 'relative',
          overflow: 'hidden',
          background: '#7cc946',
        }}
      >
        <div
          style={{
            width: STAGE_W,
            height: STAGE_H,
            position: 'absolute',
            top: 0,
            left: '50%',
            marginLeft: -(STAGE_W * scale) / 2,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {/* ====== 1. 2009 经典 QQ 农场原版细颗粒草坡与蓝天原木篱笆底图 ====== */}
          <img
            src={bgUrl}
            alt="2009 经典 QQ 农场背景"
            draggable={false}
            style={{
              position: 'absolute',
              inset: 0,
              width: STAGE_W,
              height: STAGE_H,
              objectFit: 'cover',
              filter: ambientBgFilter,
              transition: 'filter 0.5s ease',
              pointerEvents: 'none',
            }}
          />

          {/* 夕阳 / 星夜自然天色氛围 */}
          {sky === 'sunset' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(255,132,58,0.2) 0%, rgba(255,190,105,0.08) 55%, transparent 100%)',
                pointerEvents: 'none',
                zIndex: 2,
              }}
            />
          )}
          {sky === 'night' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(14,26,64,0.42) 0%, rgba(18,32,68,0.2) 100%)',
                pointerEvents: 'none',
                zIndex: 2,
              }}
            />
          )}

          {/* 樱花春晓分农场飘落花瓣 */}
          {activeZone === 'sakura' && (
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 35, overflow: 'hidden' }}>
              {[
                { left: 150, delay: '0s', dur: '7.4s' },
                { left: 320, delay: '-2.2s', dur: '8.5s' },
                { left: 490, delay: '-4.1s', dur: '6.9s' },
                { left: 660, delay: '-1.5s', dur: '9.1s' },
                { left: 810, delay: '-3.4s', dur: '7.8s' },
              ].map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: p.left,
                    top: 24,
                    width: 8,
                    height: 6,
                    borderRadius: '50% 50% 50% 0',
                    background: idx % 2 === 0 ? '#ffa6cc' : '#ffe0ee',
                    animation: `petalFall ${p.dur} linear infinite`,
                    animationDelay: p.delay,
                  }}
                />
              ))}
            </div>
          )}

          {/* ====== 2. 左上角 1:1 复刻 2009 半透明冰蓝玻璃玩家信息栏 ====== */}
          <div
            style={{
              position: 'absolute',
              left: 14,
              top: 12,
              zIndex: 45,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <HudGlassRow
              name={playerName}
              exp={playerExp}
              nextExp={playerNextExp}
              level={playerLevel}
              coins={playerCoins}
              karma={playerKarma}
              avatarBg="linear-gradient(180deg, #b6def7 0%, #7dbce8 100%)"
              avatarText="我"
              isSelf={true}
            />

            {isNeighbor && neighbor && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <HudGlassRow
                  name={neighbor.name}
                  exp={Math.round(nbLevel * 185)}
                  nextExp={nbLevel * 200}
                  level={nbLevel}
                  coins={nbCoins}
                  karma={nbKarma}
                  avatarBg={neighbor.avatarColor}
                  avatarText={neighbor.name.slice(0, 2)}
                  isSelf={false}
                  onClickBubble={onOpenLogPanel}
                />
                {onBackHome && (
                  <button
                    className="pixel-btn pixel-btn-green"
                    style={{ padding: '4px 10px', fontSize: 11, boxShadow: '0 2px 6px rgba(0,0,0,0.22)' }}
                    onClick={onBackHome}
                  >
                    回我家
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 当前分农场或好友简介极简角标（右上角，不挡画面） */}
          <div
            style={{
              position: 'absolute',
              right: 14,
              top: 12,
              zIndex: 42,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 11px',
              borderRadius: 99,
              background: 'rgba(240, 250, 255, 0.72)',
              border: '1px solid rgba(255,255,255,0.85)',
              color: '#1f496b',
              fontSize: 11,
              fontWeight: 700,
              backdropFilter: 'blur(2px)',
            }}
          >
            <span>{isNeighbor ? `🏡 正在串门：${farmTitle}` : `🌾 ${FARM_ZONE_MAP[zoneId].shortName}`}</span>
            {!isNeighbor && (
              <button
                onClick={onCycleFarmerAvatar}
                title="点击切换 2009 QQ 秀农场主形象或隐藏"
                style={{
                  border: 'none',
                  background: 'rgba(54, 152, 232, 0.16)',
                  color: '#195f99',
                  borderRadius: 99,
                  padding: '1px 7px',
                  fontSize: 10,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                👤 {farmerAvatar === 'classic' ? '潮男夹克' : farmerAvatar === 'summer' ? '清爽夏装' : '显示人物'}
              </button>
            )}
          </div>

          {/* ====== 3. 左上角 1:1 复古木质个性签名牌（“哥种的不是萝卜，是寂寞”） ====== */}
          <div
            style={{
              position: 'absolute',
              left: 38,
              top: 186,
              width: 136,
              zIndex: 14,
              cursor: isNeighbor ? 'default' : 'pointer',
            }}
            onClick={() => {
              if (!isNeighbor) setEditingSign(true);
            }}
            title={isNeighbor ? `${farmTitle}的签名牌` : '点击自定义你的 2009 农场签名牌'}
          >
            <SignboardSprite size={136} />
            <div
              style={{
                position: 'absolute',
                left: 10,
                right: 10,
                top: 20,
                height: 54,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                color: '#3f2814',
                fontFamily: '"SimSun", "Songti SC", "Microsoft YaHei", serif',
                fontWeight: 800,
                fontSize: displaySignLines[0]?.length > 7 ? 12 : 13,
                lineHeight: 1.38,
                letterSpacing: 0.5,
                textShadow: '0 1px 0 rgba(255, 248, 232, 0.55)',
                pointerEvents: 'none',
              }}
            >
              {displaySignLines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>

          {/* 自定义签名牌迷你编辑弹窗 */}
          {editingSign && !isNeighbor && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                left: 36,
                top: 292,
                width: 248,
                zIndex: 60,
                padding: '10px 12px',
                background: 'rgba(255, 253, 245, 0.98)',
                border: '1.5px solid #7ab5dc',
                borderRadius: 8,
                boxShadow: '0 6px 18px rgba(20, 62, 98, 0.28)',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: '#244b6b', marginBottom: 6 }}>
                ✏️ 修改木牌签名（最多两行）
              </div>
              <textarea
                rows={2}
                maxLength={22}
                value={signDraft}
                onChange={(e) => setSignDraft(e.target.value)}
                style={{
                  width: '100%',
                  padding: '5px 7px',
                  fontSize: 12,
                  borderRadius: 5,
                  border: '1px solid #96c4e2',
                  resize: 'none',
                  fontFamily: '"Microsoft YaHei", sans-serif',
                  userSelect: 'text',
                  WebkitUserSelect: 'text',
                }}
              />
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                {SIGN_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    className="pixel-btn"
                    style={{ fontSize: 10, padding: '2px 6px' }}
                    onClick={() => setSignDraft(preset)}
                  >
                    {preset.replace('\n', '·')}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 8 }}>
                <button className="pixel-btn" style={{ fontSize: 11, padding: '3px 9px' }} onClick={() => setEditingSign(false)}>
                  取消
                </button>
                <button
                  className="pixel-btn pixel-btn-green"
                  style={{ fontSize: 11, padding: '3px 10px' }}
                  onClick={() => {
                    onEditSignText(signDraft.trim() || '哥种的不是萝卜\n是寂寞');
                    setEditingSign(false);
                  }}
                >
                  保存木牌
                </button>
              </div>
            </div>
          )}

          {/* ====== 4. 中后方 1:1 复刻：苏格兰牧羊犬 + 灰顶狗窝与银白食盆 ====== */}
          {/* 2009 灰顶小狗窝 + 银白食盆（与截图 2 完全一致的方位） */}
          <div
            style={{
              position: 'absolute',
              left: 392,
              top: 140,
              zIndex: 8,
              cursor: isNeighbor ? 'default' : 'pointer',
            }}
            onClick={() => {
              if (!isNeighbor) onOpenDogPanel();
            }}
            title={isNeighbor ? '好友家的狗窝' : '点击打开爱犬喂食与寻宝面板'}
          >
            <DogHouseSprite size={132} />
          </div>

          {/* 2009 写实牧羊犬 / 柯基 / 哈士奇 */}
          <div
            style={{
              position: 'absolute',
              left: 256,
              top: 146,
              zIndex: 11,
              cursor: 'pointer',
            }}
            onMouseEnter={() => setHoverDog(true)}
            onMouseLeave={() => setHoverDog(false)}
            onClick={(e) => onPetDog(e.clientX, e.clientY)}
            title={isNeighbor ? '好友家的看门狗' : '点击摸摸看门狗，点击右侧狗窝喂食寻宝'}
          >
            {(hoverDog || (!isNeighbor && !dogFed)) && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: -24,
                  transform: 'translateX(-50%)',
                  padding: '2px 8px',
                  fontSize: 10,
                  fontWeight: 700,
                  background: 'rgba(255, 255, 255, 0.92)',
                  color: !isNeighbor && !dogFed ? '#d4380d' : '#234a6b',
                  border: '1px solid #88bde0',
                  borderRadius: 99,
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.16)',
                  pointerEvents: 'none',
                }}
              >
                {isNeighbor
                  ? `看门狗 · 警觉 ${Math.round((neighborDogAlertness || 0.25) * 100)}%`
                  : dogFed
                  ? `Lv.${dog?.level || 1} ${dog?.name} · 饱腹 ${formatRemainingTime(dogRemainingMs)}`
                  : `${dog?.name} 饿了，点狗窝喂粮！`}
              </div>
            )}
            <div className={dogFed ? 'anim-dog' : ''}>
              <DogSprite
                breed={dogBreed}
                size={104}
                sleeping={!dogFed}
                dogLevel={isNeighbor ? 1 : dog?.level || 1}
              />
            </div>
          </div>

          {/* ====== 5. 右后方 1:1 复刻：2009 质朴竖板斜顶小木屋（Lv.1~5 进化） ====== */}
          <div
            style={{
              position: 'absolute',
              left: houseLevel >= 4 && !isNeighbor ? 524 : 538,
              top: houseLevel >= 4 && !isNeighbor ? 82 : houseLevel >= 2 && !isNeighbor ? 104 : 118,
              zIndex: 9,
              cursor: isNeighbor ? 'default' : 'pointer',
            }}
            onMouseEnter={() => setHoverHouse(true)}
            onMouseLeave={() => setHoverHouse(false)}
            onClick={() => {
              if (!isNeighbor) onOpenManorPanel('house');
            }}
            title={isNeighbor ? '好友的农舍' : `点击升级农舍（当前 Lv.${houseLevel} ${houseCfg.name}）`}
          >
            <HouseSprite style={houseStyle} size={194} level={isNeighbor ? 1 : houseLevel} />
            {!isNeighbor && hoverHouse && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: -12,
                  transform: 'translateX(-50%)',
                  padding: '2px 9px',
                  fontSize: 11,
                  fontWeight: 700,
                  background: 'rgba(255, 255, 255, 0.92)',
                  color: '#234a6b',
                  border: '1px solid #88bde0',
                  borderRadius: 99,
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
                }}
              >
                Lv.{houseLevel} {houseCfg.name}（点击扩建）
              </div>
            )}
          </div>

          {/* ====== 6. 农舍前方 1:1 复刻：2009 QQ 秀风格农场主人物 ====== */}
          {!isNeighbor && farmerAvatar !== 'hidden' && (
            <div
              style={{
                position: 'absolute',
                left: 620,
                top: 184,
                zIndex: 13,
                cursor: 'pointer',
              }}
              onClick={onCycleFarmerAvatar}
              title="点击切换 2009 QQ 秀换装（潮男夹克 / 清爽夏装 / 隐藏）"
            >
              <FarmerAvatarSprite avatarStyle={farmerAvatar} height={144} />
            </div>
          )}

          {/* ====== 7. 庄园外围设施（完全融入 2009 写实颗粒草地，不遮挡核心农田） ====== */}
          {hasFac('well') && (
            <div style={{ position: 'absolute', left: 182, top: 136, zIndex: 8, pointerEvents: 'none' }} title="复古石砌水井：干旱率 -40%">
              <WellSprite size={68} />
            </div>
          )}

          {hasFac('arch') && (
            <div style={{ position: 'absolute', left: 778, top: 186, zIndex: 9, pointerEvents: 'none' }} title="鲜花木拱门：经验 +12%">
              <FlowerArchSprite size={84} />
            </div>
          )}

          {hasFac('beehive') && (
            <div className="anim-sway" style={{ position: 'absolute', left: 822, top: 282, zIndex: 12, pointerEvents: 'none' }} title="阳光蜜蜂箱：生长提速 +8%">
              <BeehiveSprite size={64} />
            </div>
          )}

          {hasFac('coop') && (
            <div
              style={{ position: 'absolute', left: 32, top: 472, zIndex: 28, cursor: 'pointer' }}
              onClick={(e) => onCollectEggs(e.clientX, e.clientY)}
              title="散养鸡舍：点击拾取土鸡蛋换金币！"
            >
              {coopEggsReady > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: -18,
                    transform: 'translateX(-50%)',
                  }}
                >
                  <div
                    className="anim-mature"
                    style={{
                      background: 'linear-gradient(180deg, #fff59d 0%, #ffd54f 100%)',
                      color: '#5a3216',
                      border: '1.5px solid #a66810',
                      borderRadius: 99,
                      padding: '1px 8px',
                      fontSize: 10,
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.22)',
                    }}
                  >
                    🥚 收鸡蛋 ×{coopEggsReady}
                  </div>
                </div>
              )}
              <ChickenCoopSprite size={114} />
            </div>
          )}

          {hasFac('lantern') && (
            <>
              <div style={{ position: 'absolute', left: 506, top: 204, zIndex: 10, pointerEvents: 'none' }}>
                <LanternSprite size={42} lit={isLit} />
              </div>
              <div style={{ position: 'absolute', left: 162, top: 460, zIndex: 24, pointerEvents: 'none' }}>
                <LanternSprite size={42} lit={isLit} />
              </div>
            </>
          )}

          {/* 隐藏稻草人（仅在拥有 3 项以上设施时低调站在右远草坪，保持截图 2 原味清爽） */}
          {!isNeighbor && facilities.length >= 3 && (
            <div style={{ position: 'absolute', left: 866, top: 214, zIndex: 10, pointerEvents: 'none' }}>
              <ScarecrowSprite size={54} />
            </div>
          )}

          {/* ====== 8. 右下角 1:1 复刻：紧贴农田的鹅卵石蓝水鱼塘 + 「即将开启」木牌 ====== */}
          <div
            style={{
              position: 'absolute',
              left: 484,
              top: 400,
              zIndex: 16,
              cursor: isNeighbor ? 'default' : 'pointer',
            }}
            onClick={() => {
              if (!isNeighbor) onOpenManorPanel('facilities');
            }}
            title={
              pondUnlocked
                ? '荷花鱼塘已开启：全庄园作物产量 +8%'
                : '2009 经典鱼塘：点击可在庄园建设中提前开启（产量 +8%）'
            }
          >
            <PondSprite size={404} />
            {/* 柔和流动水波光斑 */}
            <div
              style={{
                position: 'absolute',
                left: 118,
                top: 96,
                width: 90,
                height: 20,
                borderRadius: '50%',
                background: 'radial-gradient(ellipse, rgba(220,252,255,0.48) 0%, transparent 72%)',
                transform: 'rotate(-26deg)',
                animation: 'rippleWater 3.6s ease-in-out infinite',
                pointerEvents: 'none',
              }}
            />
            {pondUnlocked && (
              <>
                <span style={{ position: 'absolute', left: 118, top: 122, fontSize: 18, pointerEvents: 'none' }}>🪷</span>
                <span style={{ position: 'absolute', left: 266, top: 76, fontSize: 16, pointerEvents: 'none' }}>🪷</span>
                <span style={{ position: 'absolute', left: 158, top: 88, fontSize: 13, pointerEvents: 'none' }}>🐟</span>
              </>
            )}

            {/* 1:1 复刻鱼塘正中的「即将开启」木牌 */}
            <div
              style={{
                position: 'absolute',
                left: 196,
                top: 52,
                zIndex: 5,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  padding: '5px 12px 4px',
                  background: 'linear-gradient(180deg, #f3ba78 0%, #e19852 55%, #cf7e38 100%)',
                  border: '1.5px solid #8a4c1b',
                  borderRadius: 3,
                  boxShadow: '0 3px 6px rgba(10, 62, 102, 0.35), inset 0 1px 0 rgba(255,235,205,0.75)',
                  color: '#42200a',
                  fontWeight: 900,
                  fontSize: 14,
                  fontFamily: '"SimSun", "Microsoft YaHei", serif',
                  letterSpacing: 1,
                  lineHeight: 1.15,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <div>{pondUnlocked ? '丰收鱼塘' : '即将开启'}</div>
                {pondUnlocked ? (
                  <div style={{ fontSize: 9, color: '#6b330c', marginTop: 2 }}>产量 +8%</div>
                ) : (
                  <svg width="20" height="9" viewBox="0 0 24 11" style={{ marginTop: 3 }}>
                    <ellipse cx="10" cy="5.5" rx="7" ry="3.5" fill="#5e2d0c" />
                    <polygon points="16,5.5 22,2 22,9" fill="#5e2d0c" />
                    <circle cx="6.5" cy="4.8" r="0.9" fill="#f3ba78" />
                  </svg>
                )}
              </div>
              <div
                style={{
                  width: 9,
                  height: 22,
                  background: 'linear-gradient(90deg, #a66229 0%, #d48c4a 55%, #8c4d1b 100%)',
                  borderLeft: '1px solid #6e3b14',
                  borderRight: '1px solid #6e3b14',
                  marginTop: -1,
                }}
              />
            </div>
          </div>

          {/* ====== 9. 核心魂器：18 块无缝拼合 2009 枕状田块 + 第 4 排草垄护边 ====== */}
          {/* 18 块可交互土地（row 0..2, col 0..5） */}
          {sortedPlots.map((plot) => {
            const { cx, cy, row, col } = getPlotIsoCenter(plot.index);
            const crop = plot.cropId ? CROP_MAP[plot.cropId] : null;
            const info =
              crop && !plot.withered
                ? getPlotGrowthInfo(
                    plot,
                    now,
                    isNeighbor ? 1 : extraSpeedMult,
                    isNeighbor ? 1 : extraYieldMult
                  )
                : null;
            const unlockRule = getPlotUnlockInfo(plot.index);
            const canUnlockNow =
              !plot.unlocked &&
              !isNeighbor &&
              playerLevel >= unlockRule.level &&
              playerCoins >= unlockRule.cost;

            const isHovered = hoveredIndex === plot.index;
            const isMature = Boolean(info?.isMature);
            const canSteal = isNeighbor && isMature && !plot.stolenByPlayer;
            const hasIssue = plot.hasDry || plot.hasWeed || plot.hasBug;

            const ox = 66;
            const oy = 39;
            const topPts = `${ox},${oy - TH} ${ox + TW},${oy} ${ox},${oy + TH} ${ox - TW},${oy}`;

            return (
              <div
                key={plot.index}
                id={`plot-cell-${plot.index}`}
                style={{
                  position: 'absolute',
                  left: cx - ox,
                  top: cy - oy,
                  width: 132,
                  height: 74,
                  zIndex: 18 + (row + col) * 2 + (isHovered ? 1 : 0),
                  pointerEvents: 'none',
                }}
              >
                {/* 已开垦 = 湿润枕状红/普通/黑/金土；未开垦 = 1:1 紧密拼接的绿色隆起草垄块！ */}
                <SoilTileSprite
                  soil={plot.soil}
                  unlocked={plot.unlocked}
                  hasDry={plot.hasDry}
                  isHovered={isHovered}
                  isMature={isMature}
                />

                {/* 精准 2:1 菱形点击热区（支持按住鼠标左键斜扫连收） */}
                <svg
                  width={132}
                  height={74}
                  viewBox="0 0 132 74"
                  style={{ overflow: 'visible', display: 'block', position: 'relative', zIndex: 1 }}
                >
                  {isHovered && (
                    <polygon
                      points={topPts}
                      fill="rgba(255, 250, 190, 0.14)"
                      stroke="rgba(255, 245, 165, 0.85)"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                      style={{ pointerEvents: 'none' }}
                    />
                  )}
                  <polygon
                    points={topPts}
                    fill="transparent"
                    style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                    onMouseEnter={() => {
                      setHoveredIndex(plot.index);
                      if (draggingRef.current && lastDraggedPlotRef.current !== plot.index) {
                        lastDraggedPlotRef.current = plot.index;
                        const el = document.getElementById(`plot-cell-${plot.index}`);
                        const rect = el?.getBoundingClientRect();
                        onPlotAction(
                          plot.index,
                          rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
                          rect ? rect.top + 20 : window.innerHeight / 2
                        );
                      }
                    }}
                    onMouseLeave={() => {
                      if (hoveredIndex === plot.index) setHoveredIndex(null);
                    }}
                    onMouseDown={(e) => {
                      if (e.button !== 0) return;
                      draggingRef.current = true;
                      lastDraggedPlotRef.current = plot.index;
                      onPlotAction(plot.index, e.clientX, e.clientY);
                    }}
                  />
                </svg>

                {/* 未开垦草垄块：平时干净融入草坪，可立即开垦或悬停时显示极简提示 */}
                {!plot.unlocked && !isNeighbor && (isHovered || canUnlockNow) && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 24,
                      transform: 'translateX(-50%)',
                      padding: '1px 7px',
                      borderRadius: 99,
                      background: canUnlockNow
                        ? 'rgba(255, 244, 158, 0.92)'
                        : 'rgba(34, 68, 18, 0.72)',
                      color: canUnlockNow ? '#5a3210' : '#f2ffe6',
                      border: canUnlockNow ? '1px solid #b87c18' : '1px solid rgba(255,255,255,0.45)',
                      fontSize: 9,
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                      zIndex: 3,
                    }}
                  >
                    {canUnlockNow ? `开垦 ${unlockRule.cost}G` : `Lv.${unlockRule.level} · ${unlockRule.cost}G`}
                  </div>
                )}

                {plot.unlocked && !crop && isHovered && !isNeighbor && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 24,
                      transform: 'translateX(-50%)',
                      fontSize: 10,
                      fontWeight: 700,
                      color: '#fffef2',
                      background: 'rgba(46, 24, 10, 0.76)',
                      border: '1px solid rgba(255, 232, 160, 0.8)',
                      padding: '1px 7px',
                      borderRadius: 99,
                      whiteSpace: 'nowrap',
                      zIndex: 3,
                    }}
                  >
                    {selectedTool === 'seed' ? '点击播种' : selectedTool === 'upgrade' ? '点击升土' : '空地'}
                  </div>
                )}

                {/* 生长在 2009 枕状湿润田块上的幼苗与成熟作物 */}
                {plot.unlocked && crop && (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        left: '50%',
                        bottom: 24,
                        transform: 'translateX(-50%)',
                        pointerEvents: 'none',
                        zIndex: 2,
                      }}
                    >
                      <div className={isMature ? 'anim-mature' : plot.withered ? '' : 'anim-sway'}>
                        <CropSprite
                          cropId={crop.id}
                          stageIndex={info ? info.stageIndex : 0}
                          totalStages={crop.stages}
                          withered={plot.withered}
                          size={78}
                        />
                      </div>
                    </div>

                    {crop.seasons > 1 && !plot.withered && isHovered && (
                      <span
                        style={{
                          position: 'absolute',
                          left: ox + 16,
                          top: oy - 30,
                          fontSize: 9,
                          fontWeight: 800,
                          padding: '1px 5px',
                          borderRadius: 99,
                          background: 'rgba(220, 42, 128, 0.9)',
                          color: '#fff',
                          zIndex: 4,
                        }}
                      >
                        {plot.season}/{crop.seasons}季
                      </span>
                    )}

                    {isMature && !isNeighbor && (
                      <div
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: -22,
                          transform: 'translateX(-50%)',
                          zIndex: 4,
                        }}
                      >
                        <div
                          className="anim-twinkle"
                          style={{
                            background: 'linear-gradient(180deg, #fff6a8 0%, #ffd24d 100%)',
                            color: '#5c2e08',
                            border: '1px solid #b57310',
                            borderRadius: 99,
                            padding: '0px 7px',
                            fontSize: 10,
                            fontWeight: 800,
                            whiteSpace: 'nowrap',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.22)',
                          }}
                        >
                          可收
                        </div>
                      </div>
                    )}

                    {canSteal && (
                      <div
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: -22,
                          transform: 'translateX(-50%)',
                          zIndex: 4,
                        }}
                      >
                        <div
                          className="anim-mature"
                          style={{
                            background: 'linear-gradient(180deg, #ff7a78 0%, #e83230 100%)',
                            color: '#ffffff',
                            border: '1px solid #9e1515',
                            borderRadius: 99,
                            padding: '0px 7px',
                            fontSize: 10,
                            fontWeight: 800,
                            whiteSpace: 'nowrap',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.26)',
                          }}
                        >
                          可偷
                        </div>
                      </div>
                    )}

                    {isNeighbor && isMature && plot.stolenByPlayer && isHovered && (
                      <div
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: -12,
                          transform: 'translateX(-50%)',
                          background: 'rgba(56,30,12,0.78)',
                          color: '#fff2d6',
                          borderRadius: 99,
                          padding: '1px 6px',
                          fontSize: 9,
                          whiteSpace: 'nowrap',
                          zIndex: 4,
                        }}
                      >
                        已顺过
                      </div>
                    )}

                    {plot.withered && !isNeighbor && (
                      <div
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: 16,
                          transform: 'translateX(-50%)',
                          background: 'rgba(58, 32, 12, 0.82)',
                          color: '#ffe5b8',
                          padding: '1px 6px',
                          borderRadius: 99,
                          fontSize: 9,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          zIndex: 3,
                        }}
                      >
                        待翻地
                      </div>
                    )}

                    {!plot.withered && plot.hasDry && (
                      <div className="anim-twinkle" style={{ position: 'absolute', left: ox - 34, top: oy - 6, zIndex: 3 }}>
                        <DryDropSprite size={19} />
                      </div>
                    )}
                    {!plot.withered && plot.hasWeed && (
                      <div style={{ position: 'absolute', left: ox + 14, top: oy - 4, zIndex: 3 }}>
                        <WeedSprite size={22} />
                      </div>
                    )}
                    {!plot.withered && plot.hasBug && (
                      <div className="anim-bug" style={{ position: 'absolute', left: ox + 14, top: oy - 22, zIndex: 3 }}>
                        <BugSprite size={24} />
                      </div>
                    )}

                    {/* 仅悬停或有状态异常时显示极简成长细进度条，平时保持 2009 原版田面清爽 */}
                    {info && !plot.withered && (isHovered || hasIssue) && (
                      <div
                        style={{
                          position: 'absolute',
                          left: ox - 22,
                          top: oy + 12,
                          width: 44,
                          height: 5,
                          background: 'rgba(36, 18, 6, 0.72)',
                          border: '1px solid rgba(255,255,255,0.65)',
                          borderRadius: 99,
                          overflow: 'hidden',
                          zIndex: 4,
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.round(info.progress * 100)}%`,
                            height: '100%',
                            background: info.isMature
                              ? 'linear-gradient(90deg, #ffe58f, #faad14)'
                              : hasIssue
                              ? 'linear-gradient(90deg, #ffc069, #fa8c16)'
                              : 'linear-gradient(90deg, #a6eb7a, #49ba18)',
                          }}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}

          {/* 第 4 排左前方紧密相连的绿色草垄护边（1:1 复刻截图 2 & 截图 3 经典农田前缘） */}
          {frontGrassCurb.map((tile) => (
            <div
              key={`curb-${tile.col}`}
              style={{
                position: 'absolute',
                left: tile.cx - 66,
                top: tile.cy - 39,
                width: 132,
                height: 74,
                zIndex: 18 + (3 + tile.col) * 2,
                pointerEvents: 'none',
              }}
            >
              <SoilTileSprite
                soil="normal"
                unlocked={false}
                hasDry={false}
                isHovered={false}
                isMature={false}
              />
            </div>
          ))}

          {/* ====== 10. 左下角 1:1 复刻：「牧场」暖黄木质左箭头路牌 ====== */}
          <div
            onClick={onOpenPasturePreview}
            title="点击进入 2009 经典 QQ 牧场（养黑白脸小羊、小白兔、收毛换金币！）"
            style={{
              position: 'absolute',
              left: 48,
              top: 382,
              zIndex: 36,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              transition: 'transform 0.12s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            {/* 左指木箭头 */}
            <svg width="46" height="22" viewBox="0 0 46 22" style={{ marginBottom: -2, filter: 'drop-shadow(0 2px 2px rgba(34,62,14,0.3))' }}>
              <polygon
                points="2,11 18,2 18,7 42,7 42,15 18,15 18,20"
                fill="#f2bd57"
                stroke="#8f541a"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            {/* 牧场木牌面 */}
            <div
              style={{
                padding: '5px 13px',
                background: 'linear-gradient(180deg, #f8d27a 0%, #eab24e 55%, #d69334 100%)',
                border: '1.6px solid #8a4e16',
                borderRadius: 3,
                boxShadow: '0 3px 5px rgba(34, 62, 14, 0.34), inset 0 1px 0 rgba(255,248,220,0.8)',
                color: '#73310a',
                fontSize: 17,
                fontWeight: 900,
                fontFamily: '"KaiTi", "STKaiti", "SimSun", serif',
                letterSpacing: 2,
                lineHeight: 1.15,
              }}
            >
              牧场
            </div>
            {/* 木桩底座 */}
            <div
              style={{
                width: 11,
                height: 26,
                background: 'linear-gradient(90deg, #b8732a 0%, #e5a955 55%, #965718 100%)',
                borderLeft: '1.4px solid #784210',
                borderRight: '1.4px solid #784210',
                borderBottom: '1.4px solid #784210',
                marginTop: -1,
              }}
            />
          </div>

          {/* ====== 11. 右下角 1:1 复刻：2009 经典「QQ农场」金色复古徽标 ====== */}
          <div
            style={{
              position: 'absolute',
              right: 16,
              bottom: 12,
              zIndex: 38,
              pointerEvents: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
            }}
          >
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <span
                style={{
                  position: 'absolute',
                  right: 12,
                  top: -16,
                  fontSize: 22,
                  filter: 'drop-shadow(0 2px 2px rgba(60,30,5,0.35))',
                }}
              >
                🌾
              </span>
              <span
                style={{
                  fontSize: 24,
                  fontWeight: 900,
                  fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
                  letterSpacing: 1,
                  background: 'linear-gradient(180deg, #fff6a8 0%, #ffcb3d 48%, #f07b16 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 2px 0 #7a2c08) drop-shadow(0 0 2px #7a2c08)',
                }}
              >
                QQ农场
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ========= 底部极简 2009 淡蓝田园实时提示条 ========= */}
      <div
        style={{
          padding: '6px 14px',
          background: 'linear-gradient(180deg, #ebf7ff 0%, #d4ecfa 100%)',
          borderTop: '1px solid #96c7e6',
          color: '#234a6b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          fontSize: 12,
          minHeight: 33,
          flexWrap: 'wrap',
        }}
      >
        {hoverSummary ? (
          <>
            <span style={{ fontWeight: 800, color: '#1b5a8f' }}>{hoverSummary.title}</span>
            <span style={{ color: '#335d7d' }}>{hoverSummary.detail}</span>
          </>
        ) : (
          <>
            <span style={{ color: '#2b587a', fontWeight: 700 }}>
              💡 点击木牌可改签名、点击小木屋升级庄园、点击狗窝喂粮寻宝、按住左键斜扫田地即可一路连收！
            </span>
            <span style={{ color: '#457091', fontSize: 11 }}>
              园区增益：生长 {Math.round(extraSpeedMult * 100)}% ｜ 产量 {Math.round(extraYieldMult * 100)}%
            </span>
          </>
        )}
      </div>
    </div>
  );
};
