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
  DogSprite,
  DryDropSprite,
  FlowerArchSprite,
  HouseSprite,
  LanternSprite,
  PondSprite,
  ScarecrowSprite,
  SoilTileSprite,
  WeedSprite,
  WellSprite,
} from '../engine/pixelSprites';
import {
  DogBreed,
  DogState,
  FarmZoneId,
  FertilizerType,
  HouseStyle,
  ManorFacilityId,
  PlotState,
  ToolType,
  WeatherTheme,
} from '../types';

interface FarmSceneProps {
  farmTitle: string;
  subtitle?: string;
  zoneId: FarmZoneId;
  plots: PlotState[];
  isNeighbor: boolean;
  houseStyle: HouseStyle;
  houseLevel: number;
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
  playerCoins: number;
  now: number;
  onPlotAction: (plotIndex: number, clientX: number, clientY: number) => void;
  onPetDog: (clientX: number, clientY: number) => void;
  onOpenDogPanel: () => void;
  onOpenManorPanel: () => void;
  onCollectEggs: (clientX: number, clientY: number) => void;
  onBackHome?: () => void;
}

const STAGE_W = 960;
const STAGE_H = 540;

// 与 2009 QQ 农场原画级 2.5D 立体泥土块贴图严丝合缝的等距网格
const TW = 58;
const TH = 31;
const SX = 64;
const SY = 34;
const ORIGIN_X = 382;
const ORIGIN_Y = 230;
const LINE = '#5a3216';

function getIsoCenter(index: number): { cx: number; cy: number; row: number; col: number } {
  const row = Math.floor(index / 6);
  const col = index % 6;
  return {
    row,
    col,
    cx: ORIGIN_X + (col - row) * SX,
    cy: ORIGIN_Y + (col + row) * SY,
  };
}

function resolveSkyTheme(theme: WeatherTheme): 'day' | 'sunset' | 'night' {
  if (theme !== 'auto') return theme;
  const hour = new Date().getHours();
  if (hour >= 17 && hour < 20) return 'sunset';
  if (hour >= 20 || hour < 6) return 'night';
  return 'day';
}

export const FarmScene: React.FC<FarmSceneProps> = ({
  farmTitle,
  subtitle,
  zoneId,
  plots,
  isNeighbor,
  houseStyle,
  houseLevel = 1,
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
  playerCoins,
  now,
  onPlotAction,
  onPetDog,
  onOpenDogPanel,
  onOpenManorPanel,
  onCollectEggs,
  onBackHome,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const draggingRef = useRef(false);
  const lastDraggedPlotRef = useRef<number | null>(null);

  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(1);

  useEffect(() => {
    const el = stageWrapperRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth || STAGE_W;
      setScale(Math.min(1.18, w / STAGE_W));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const sky = resolveSkyTheme(weatherTheme);
  const activeZone: FarmZoneId = isNeighbor ? 'sunny' : zoneId;
  const bgUrl = `/assets/qq_bg_${activeZone}.jpg`;

  const dogBreed: DogBreed = isNeighbor
    ? neighborDogBreed || 'yellow'
    : dog?.breed || 'yellow';

  const dogFed = isNeighbor ? true : (dog?.fedUntil || 0) > now;
  const dogRemainingMs = !isNeighbor && dog ? Math.max(0, dog.fedUntil - now) : 0;
  const houseCfg = HOUSE_UPGRADES[Math.min(HOUSE_UPGRADES.length - 1, Math.max(0, houseLevel - 1))];

  const hoveredPlot = hoveredIndex !== null ? plots[hoveredIndex] : null;

  const hoverSummary = useMemo(() => {
    if (!hoveredPlot) return null;
    if (!hoveredPlot.unlocked) {
      if (isNeighbor) return { title: `第 ${hoveredPlot.index + 1} 块荒地`, detail: '邻居尚未开垦这块土地' };
      const rule = getPlotUnlockInfo(hoveredPlot.index);
      const canUnlock = playerLevel >= rule.level && playerCoins >= rule.cost;
      return {
        title: `未开垦草地 (#${hoveredPlot.index + 1})`,
        detail: `开垦条件：Lv.${rule.level} 且 ${rule.cost} 金币 ${canUnlock ? '· 点击立即开垦！' : '（暂未满足）'}`,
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
            ? '邻居这块地目前空着'
            : `土地加成：${soil.desc} ｜ 选「播种」点击种下 ${CROP_MAP[selectedSeedId]?.name || '种子'}`,
      };
    }

    const crop = CROP_MAP[hoveredPlot.cropId];
    if (hoveredPlot.withered) {
      return {
        title: `#${hoveredPlot.index + 1} 已枯萎 · ${crop.name}`,
        detail: isNeighbor ? '已收获枯萎的土地' : '使用「铲子」或「收获手」即可翻地重种（+3 经验）',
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
            ? '这块菜你本季已经顺过啦，给邻居留点吧~'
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
      const pa = getIsoCenter(a.index);
      const pb = getIsoCenter(b.index);
      const depthDiff = pa.row + pa.col - (pb.row + pb.col);
      return depthDiff !== 0 ? depthDiff : pa.col - pb.col;
    });
  }, [plots]);

  const handleMouseUpGlobal = () => {
    draggingRef.current = false;
    lastDraggedPlotRef.current = null;
  };

  // 柔和圆润 2.5D 原木斜栅栏
  const backRightFencePosts = useMemo(() => {
    const posts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      posts.push({
        x: ORIGIN_X - 20 + t * (6 * SX + 22),
        y: ORIGIN_Y - 40 + t * (6 * SY + 12),
      });
    }
    return posts;
  }, []);

  const backLeftFencePosts = useMemo(() => {
    const posts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      posts.push({
        x: ORIGIN_X - 20 - t * (3 * SX + 18),
        y: ORIGIN_Y - 40 + t * (3 * SY + 12),
      });
    }
    return posts;
  }, []);

  const hasFac = (id: ManorFacilityId) => !isNeighbor && Array.isArray(facilities) && facilities.includes(id);
  const isLit = sky === 'sunset' || sky === 'night';

  const ambientBgFilter =
    sky === 'night'
      ? 'brightness(0.58) saturate(0.9) hue-rotate(14deg)'
      : sky === 'sunset'
      ? 'sepia(0.24) saturate(1.16) brightness(0.96)'
      : 'none';

  return (
    <div
      onMouseUp={handleMouseUpGlobal}
      onMouseLeave={handleMouseUpGlobal}
      style={{
        position: 'relative',
        borderRadius: 16,
        border: '4px solid #6b3e1b',
        overflow: 'hidden',
        boxShadow: '0 8px 20px rgba(42, 24, 8, 0.28), inset 0 2px 0 rgba(255,255,255,0.4)',
        background: '#7cc946',
      }}
    >
      {/* 邻居拜访横幅 */}
      {isNeighbor && (
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 40,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '6px 16px',
            background: 'linear-gradient(180deg, #8c5327 0%, #6b3b18 100%)',
            border: '3px solid #ffe082',
            borderRadius: 99,
            color: '#fffdf2',
            boxShadow: '0 4px 10px rgba(0,0,0,0.32)',
            whiteSpace: 'nowrap',
            maxWidth: '94%',
          }}
        >
          <span style={{ fontWeight: 800, fontSize: 13 }}>正在串门：{farmTitle}</span>
          {subtitle && (
            <span style={{ fontSize: 11, color: '#ffe58f', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {subtitle}
            </span>
          )}
          {onBackHome && (
            <button
              className="pixel-btn pixel-btn-green"
              style={{ padding: '3px 12px', fontSize: 12 }}
              onClick={onBackHome}
            >
              回我家
            </button>
          )}
        </div>
      )}

      {/* ========= 2009 经典 QQ 农场商业原画级 2.5D 大舞台 ========= */}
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
          {/* ====== 1. 2009 QQ 农场商业手绘原画全景底图 ====== */}
          <img
            src={bgUrl}
            alt="2009 QQ 农场田园风景"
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

          {/* 夕阳/星夜柔和氛围光罩 */}
          {sky === 'sunset' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(255,130,60,0.22) 0%, rgba(255,190,110,0.08) 60%, transparent 100%)',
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
                background: 'linear-gradient(180deg, rgba(16,28,68,0.42) 0%, rgba(18,32,70,0.2) 100%)',
                pointerEvents: 'none',
                zIndex: 2,
              }}
            />
          )}

          {/* 樱花梯田飘落花瓣 */}
          {activeZone === 'sakura' && (
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 35, overflow: 'hidden' }}>
              {[
                { left: 140, delay: '0s', dur: '7s' },
                { left: 300, delay: '-2.2s', dur: '8.5s' },
                { left: 470, delay: '-4.1s', dur: '6.8s' },
                { left: 630, delay: '-1.5s', dur: '9s' },
                { left: 790, delay: '-3.4s', dur: '7.5s' },
              ].map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: p.left,
                    top: 30,
                    width: 9,
                    height: 6,
                    borderRadius: '50% 50% 50% 0',
                    background: idx % 2 === 0 ? '#ff85c0' : '#ffd6e7',
                    animation: `petalFall ${p.dur} linear infinite`,
                    animationDelay: p.delay,
                  }}
                />
              ))}
            </div>
          )}

          {/* ====== 2. 柔和圆润 2.5D 原木后景篱笆 ====== */}
          <svg
            width={STAGE_W}
            height={STAGE_H}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}
          >
            {[backLeftFencePosts, backRightFencePosts].map((fence, fIdx) => (
              <g key={fIdx} stroke={LINE} strokeLinejoin="round" strokeLinecap="round">
                <line
                  x1={fence[0].x}
                  y1={fence[0].y - 16}
                  x2={fence[fence.length - 1].x}
                  y2={fence[fence.length - 1].y - 16}
                  stroke={LINE}
                  strokeWidth="8.5"
                />
                <line
                  x1={fence[0].x}
                  y1={fence[0].y - 16}
                  x2={fence[fence.length - 1].x}
                  y2={fence[fence.length - 1].y - 16}
                  stroke="#d99b56"
                  strokeWidth="4.2"
                />
                <line
                  x1={fence[0].x}
                  y1={fence[0].y - 6}
                  x2={fence[fence.length - 1].x}
                  y2={fence[fence.length - 1].y - 6}
                  stroke={LINE}
                  strokeWidth="8"
                />
                <line
                  x1={fence[0].x}
                  y1={fence[0].y - 6}
                  x2={fence[fence.length - 1].x}
                  y2={fence[fence.length - 1].y - 6}
                  stroke="#c98642"
                  strokeWidth="3.8"
                />
                {fence.map((pt, idx) => (
                  <g key={idx}>
                    <ellipse cx={pt.x} cy={pt.y + 3} rx="6" ry="3" fill="rgba(42,74,16,0.2)" stroke="none" />
                    <rect
                      x={pt.x - 4.5}
                      y={pt.y - 25}
                      width="9"
                      height="27"
                      rx="4"
                      fill="#c98642"
                      stroke={LINE}
                      strokeWidth="2"
                    />
                    <line x1={pt.x - 1.5} y1={pt.y - 21} x2={pt.x - 1.5} y2={pt.y - 2} stroke="#f0c486" strokeWidth="1.8" />
                  </g>
                ))}
              </g>
            ))}
          </svg>

          {/* ====== 3. 2009 QQ 农场原画级 2.5D 立体农舍 ====== */}
          <div
            style={{
              position: 'absolute',
              left: 102,
              top: houseLevel >= 4 ? 14 : houseLevel >= 2 ? 28 : 42,
              zIndex: 8,
              cursor: isNeighbor ? 'default' : 'pointer',
            }}
            onClick={() => {
              if (!isNeighbor) onOpenManorPanel();
            }}
            title={isNeighbor ? '邻居的农舍' : `点击升级农舍（当前 Lv.${houseLevel} ${houseCfg.name}）`}
          >
            <div
              style={{
                position: 'absolute',
                left: 18,
                right: 18,
                bottom: 4,
                height: 22,
                borderRadius: '50%',
                background: 'rgba(42, 74, 16, 0.24)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: '62%',
                top: 2,
                width: 11,
                height: 11,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.8)',
                animation: 'smokeRise 3s ease-out infinite',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: '64%',
                top: 8,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.68)',
                animation: 'smokeRise 3s ease-out infinite 1.5s',
              }}
            />
            <HouseSprite style={houseStyle} size={196} level={isNeighbor ? 1 : houseLevel} />
            {!isNeighbor && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  bottom: 2,
                  transform: 'translateX(-50%)',
                  padding: '2px 10px',
                  fontSize: 11,
                  fontWeight: 800,
                  background: 'linear-gradient(180deg, #ffecb3 0%, #f5c35b 100%)',
                  color: '#5a3216',
                  border: '2px solid #5a3216',
                  borderRadius: 99,
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.22)',
                }}
              >
                Lv.{houseLevel} {houseCfg.name}
              </div>
            )}
          </div>

          {/* 圆润木质农场铭牌 */}
          <div
            style={{
              position: 'absolute',
              left: 318,
              top: 88,
              zIndex: 7,
              pointerEvents: 'none',
              padding: '5px 12px',
              background: 'linear-gradient(180deg, #b87a42 0%, #8a5325 100%)',
              border: '3px solid #5a3216',
              borderRadius: 10,
              color: '#fffdf2',
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.35), 0 4px 6px rgba(0,0,0,0.22)',
            }}
          >
            <div className="retro-title" style={{ fontSize: 15, lineHeight: 1.15 }}>
              {farmTitle}
            </div>
            <div style={{ fontSize: 10, color: '#fff1b8', marginTop: 1 }}>
              {isNeighbor ? '串门顺菜中' : FARM_ZONE_MAP[zoneId].shortName}
            </div>
          </div>

          {/* ====== 4. 6 大 2009 经典原画级庄园摆件 ====== */}
          {hasFac('well') && (
            <div style={{ position: 'absolute', left: 472, top: 82, zIndex: 8, pointerEvents: 'none' }} title="复古石砌水井：干旱率 -40%">
              <WellSprite size={92} />
            </div>
          )}

          {hasFac('arch') && (
            <div style={{ position: 'absolute', left: 256, top: 154, zIndex: 9, pointerEvents: 'none' }} title="鲜花木拱门：经验 +12%">
              <FlowerArchSprite size={88} />
            </div>
          )}

          {hasFac('beehive') && (
            <div className="anim-sway" style={{ position: 'absolute', left: 794, top: 204, zIndex: 12, pointerEvents: 'none' }} title="阳光蜜蜂箱：生长提速 +8%">
              <BeehiveSprite size={74} />
            </div>
          )}

          {hasFac('coop') && (
            <div
              style={{ position: 'absolute', left: 52, top: 320, zIndex: 22, cursor: 'pointer' }}
              onClick={(e) => onCollectEggs(e.clientX, e.clientY)}
              title="欢乐散养鸡舍：点击拾取土鸡蛋换金币！"
            >
              {coopEggsReady > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: -20,
                    transform: 'translateX(-50%)',
                  }}
                >
                  <div
                    className="anim-mature"
                    style={{
                      background: 'linear-gradient(180deg, #fff59d 0%, #ffd54f 100%)',
                      color: '#5a3216',
                      border: '2px solid #5a3216',
                      borderRadius: 99,
                      padding: '2px 9px',
                      fontSize: 11,
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                      boxShadow: '0 3px 6px rgba(0,0,0,0.25)',
                    }}
                  >
                    收鸡蛋 ×{coopEggsReady}
                  </div>
                </div>
              )}
              <ChickenCoopSprite size={134} />
            </div>
          )}

          {hasFac('pond') && (
            <div style={{ position: 'absolute', right: 26, top: 374, zIndex: 24, pointerEvents: 'none' }} title="荷花小鱼塘：全庄园产量 +8%">
              <PondSprite size={196} />
            </div>
          )}

          {hasFac('lantern') && (
            <>
              <div style={{ position: 'absolute', left: 186, top: 416, zIndex: 26, pointerEvents: 'none' }}>
                <LanternSprite size={48} lit={isLit} />
              </div>
              <div style={{ position: 'absolute', left: 682, top: 446, zIndex: 26, pointerEvents: 'none' }}>
                <LanternSprite size={48} lit={isLit} />
              </div>
            </>
          )}

          {/* ====== 5. 右上草坡：2009 原画级笑眯眯大黄狗与狗窝 ====== */}
          <div
            style={{
              position: 'absolute',
              left: 604,
              top: 90,
              zIndex: 10,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              cursor: 'pointer',
            }}
            onClick={(e) => onPetDog(e.clientX, e.clientY)}
            title={isNeighbor ? '邻居家的看门狗' : '点击撸狗，或点下方按钮喂食寻宝'}
          >
            <div
              style={{
                marginBottom: 2,
                padding: '2px 10px',
                fontSize: 11,
                fontWeight: 800,
                background: '#fffdf2',
                color: '#5a3216',
                border: '2px solid #5a3216',
                borderRadius: 99,
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
              }}
            >
              {isNeighbor
                ? `看门狗 · 警觉 ${Math.round((neighborDogAlertness || 0.25) * 100)}%`
                : dogFed
                ? `Lv.${dog?.level || 1} ${dog?.name} · ${formatRemainingTime(dogRemainingMs)}`
                : `${dog?.name} 饿了，快投喂！`}
            </div>
            <div className={dogFed ? 'anim-dog' : ''}>
              <DogSprite
                breed={dogBreed}
                size={134}
                sleeping={!dogFed}
                dogLevel={isNeighbor ? 1 : dog?.level || 1}
              />
            </div>
            {!isNeighbor && (
              <button
                className="pixel-btn pixel-btn-green"
                style={{ padding: '2px 10px', fontSize: 11, marginTop: -8 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDogPanel();
                }}
              >
                喂食 / 寻宝
              </button>
            )}
          </div>

          {/* 经典微笑卡通稻草人 */}
          <div
            style={{
              position: 'absolute',
              left: hasFac('coop') ? 168 : 96,
              top: hasFac('coop') ? 268 : 268,
              zIndex: 18,
              pointerEvents: 'none',
            }}
          >
            <ScarecrowSprite size={62} />
          </div>

          {/* ====== 6. 核心：18 块 2009 经典原画级 2.5D 立体波浪田垄农田 ====== */}
          {sortedPlots.map((plot) => {
            const { cx, cy, row, col } = getIsoCenter(plot.index);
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
            const oy = 36;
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
                  height: 86,
                  zIndex: 10 + (row + col) * 2 + (isHovered ? 1 : 0),
                  pointerEvents: 'none',
                  transform: isHovered ? 'translateY(-3px)' : 'none',
                  transition: 'transform 0.12s ease',
                }}
              >
                {/* 已解锁地块：直接铺上 2009 原画级 2.5D 立体波浪泥土块贴图！ */}
                {plot.unlocked && (
                  <SoilTileSprite
                    soil={plot.soil}
                    hasDry={plot.hasDry}
                    isHovered={isHovered}
                    isMature={isMature}
                  />
                )}

                {/* 精确 2.5D 菱形点击热区 + 未开垦虚线轮廓 */}
                <svg
                  width={132}
                  height={86}
                  viewBox="0 0 132 86"
                  style={{ overflow: 'visible', display: 'block', position: 'relative', zIndex: 1 }}
                >
                  {!plot.unlocked && (
                    <polygon
                      points={topPts}
                      fill={
                        canUnlockNow
                          ? 'rgba(255, 245, 130, 0.28)'
                          : isHovered
                          ? 'rgba(255, 255, 255, 0.18)'
                          : 'rgba(56, 110, 24, 0.14)'
                      }
                      stroke={canUnlockNow ? '#ffe58f' : 'rgba(90, 50, 22, 0.34)'}
                      strokeWidth={canUnlockNow ? 2.5 : 1.6}
                      strokeDasharray="5 4"
                      strokeLinejoin="round"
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

                {plot.unlocked && plot.soil !== 'normal' && (
                  <span
                    style={{
                      position: 'absolute',
                      left: ox - 44,
                      top: oy - 6,
                      fontSize: 9,
                      fontWeight: 900,
                      padding: '1px 5px',
                      borderRadius: 99,
                      background: 'rgba(90, 50, 22, 0.85)',
                      color:
                        plot.soil === 'gold'
                          ? '#ffe58f'
                          : plot.soil === 'black'
                          ? '#e6e6e6'
                          : '#ffbb96',
                      zIndex: 2,
                    }}
                  >
                    {plot.soil === 'red' ? '红' : plot.soil === 'black' ? '黑' : '金'}
                  </span>
                )}

                {!plot.unlocked && !isNeighbor && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 22,
                      transform: 'translateX(-50%)',
                      textAlign: 'center',
                      padding: canUnlockNow ? '2px 8px' : '1px 6px',
                      borderRadius: 99,
                      background: canUnlockNow
                        ? 'linear-gradient(180deg, #fff59d 0%, #ffd54f 100%)'
                        : 'rgba(90, 50, 22, 0.65)',
                      color: canUnlockNow ? '#5a3216' : '#fff6e0',
                      border: canUnlockNow ? '2px solid #5a3216' : '1px solid rgba(90,50,22,0.5)',
                      fontSize: 9,
                      fontWeight: 800,
                      lineHeight: 1.25,
                      whiteSpace: 'nowrap',
                      boxShadow: canUnlockNow ? '0 2px 4px rgba(0,0,0,0.22)' : 'none',
                      zIndex: 2,
                    }}
                  >
                    {canUnlockNow ? `开垦 ${unlockRule.cost}G` : `Lv.${unlockRule.level}·${unlockRule.cost}G`}
                  </div>
                )}

                {plot.unlocked && !crop && isHovered && !isNeighbor && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 22,
                      transform: 'translateX(-50%)',
                      fontSize: 10,
                      fontWeight: 800,
                      color: '#fffdf2',
                      background: 'rgba(90, 50, 22, 0.88)',
                      border: '1.5px solid #ffe082',
                      padding: '1px 8px',
                      borderRadius: 99,
                      whiteSpace: 'nowrap',
                      zIndex: 2,
                    }}
                  >
                    {selectedTool === 'seed' ? '点击播种' : selectedTool === 'upgrade' ? '点击升土' : '空地'}
                  </div>
                )}

                {/* 站在 2.5D 原画泥土块上的 2009 经典光泽作物 */}
                {plot.unlocked && crop && (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        left: '50%',
                        bottom: 40,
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
                          size={66}
                        />
                      </div>
                    </div>

                    {crop.seasons > 1 && !plot.withered && (
                      <span
                        style={{
                          position: 'absolute',
                          left: ox + 16,
                          top: oy - 34,
                          fontSize: 9,
                          fontWeight: 800,
                          padding: '1px 5px',
                          borderRadius: 99,
                          background: '#eb2f96',
                          color: '#fff',
                          border: '1.5px solid #5a3216',
                          zIndex: 3,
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
                          top: -30,
                          transform: 'translateX(-50%)',
                          zIndex: 4,
                        }}
                      >
                        <div
                          className="anim-twinkle"
                          style={{
                            background: 'linear-gradient(180deg, #fff59d 0%, #ffd54f 100%)',
                            color: '#5a3216',
                            border: '2px solid #5a3216',
                            borderRadius: 99,
                            padding: '1px 8px',
                            fontSize: 10,
                            fontWeight: 900,
                            whiteSpace: 'nowrap',
                            boxShadow: '0 2px 5px rgba(0,0,0,0.25)',
                          }}
                        >
                          可收获
                        </div>
                      </div>
                    )}

                    {canSteal && (
                      <div
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: -30,
                          transform: 'translateX(-50%)',
                          zIndex: 4,
                        }}
                      >
                        <div
                          className="anim-mature"
                          style={{
                            background: 'linear-gradient(180deg, #ff7875 0%, #f5222d 100%)',
                            color: '#ffffff',
                            border: '2px solid #5a3216',
                            borderRadius: 99,
                            padding: '1px 8px',
                            fontSize: 10,
                            fontWeight: 900,
                            whiteSpace: 'nowrap',
                            boxShadow: '0 2px 5px rgba(0,0,0,0.28)',
                          }}
                        >
                          可偷菜
                        </div>
                      </div>
                    )}

                    {isNeighbor && isMature && plot.stolenByPlayer && (
                      <div
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: -14,
                          transform: 'translateX(-50%)',
                          background: 'rgba(90,50,22,0.75)',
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
                          top: 14,
                          transform: 'translateX(-50%)',
                          background: 'rgba(90, 50, 22, 0.88)',
                          color: '#ffe5b8',
                          border: '1.5px solid #3a1f0c',
                          padding: '1px 7px',
                          borderRadius: 99,
                          fontSize: 9,
                          fontWeight: 800,
                          whiteSpace: 'nowrap',
                          zIndex: 3,
                        }}
                      >
                        待翻地
                      </div>
                    )}

                    {!plot.withered && plot.hasDry && (
                      <div className="anim-twinkle" style={{ position: 'absolute', left: ox - 36, top: oy - 6, zIndex: 3 }}>
                        <DryDropSprite size={20} />
                      </div>
                    )}
                    {!plot.withered && plot.hasWeed && (
                      <div style={{ position: 'absolute', left: ox + 14, top: oy - 4, zIndex: 3 }}>
                        <WeedSprite size={24} />
                      </div>
                    )}
                    {!plot.withered && plot.hasBug && (
                      <div className="anim-bug" style={{ position: 'absolute', left: ox + 14, top: oy - 24, zIndex: 3 }}>
                        <BugSprite size={26} />
                      </div>
                    )}

                    {info && !plot.withered && (
                      <div
                        style={{
                          position: 'absolute',
                          left: ox - 23,
                          top: oy + 12,
                          width: 46,
                          height: 6,
                          background: 'rgba(58, 32, 12, 0.72)',
                          border: '1.5px solid #4a2810',
                          borderRadius: 99,
                          overflow: 'hidden',
                          zIndex: 3,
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
                              : 'linear-gradient(90deg, #b7eb8f, #52c41a)',
                            transition: 'width 0.4s linear',
                          }}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ========= 底部圆润经典田园情报栏 ========= */}
      <div
        style={{
          padding: '8px 16px',
          background: 'linear-gradient(180deg, #7d4a22 0%, #5c3314 100%)',
          borderTop: '3px solid #4a260c',
          color: '#fffdf2',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          fontSize: 12,
          minHeight: 38,
          flexWrap: 'wrap',
        }}
      >
        {hoverSummary ? (
          <>
            <span style={{ fontWeight: 800, color: '#ffe58f' }}>{hoverSummary.title}</span>
            <span style={{ color: '#fff2d6' }}>{hoverSummary.detail}</span>
          </>
        ) : (
          <>
            <span style={{ color: '#ffe58f', fontWeight: 700 }}>
              点击农舍可扩建庄园、点击狗狗喂食寻宝，按住鼠标左键斜扫田地即可一路连收！
            </span>
            <span style={{ color: '#f5e1bd', fontSize: 11 }}>
              当前园区加成：生长 {Math.round(extraSpeedMult * 100)}% ｜ 产量 {Math.round(extraYieldMult * 100)}%
            </span>
          </>
        )}
      </div>
    </div>
  );
};
