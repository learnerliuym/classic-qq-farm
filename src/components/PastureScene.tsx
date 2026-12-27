import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  NEST_UPGRADES,
  PASTURE_ANIMALS,
  PASTURE_ANIMAL_MAP,
  PASTURE_QUOTES,
  SHED_UPGRADES,
  pastureExpForNextLevel,
} from '../data/pastureData';
import { formatRemainingTime } from '../engine/farmLogic';
import { getAnimalNextProduceInfo, getPastureCapacity } from '../engine/pastureLogic';
import { PastureAnimal, PastureAnimalType, PastureState, WeatherTheme } from '../types';

interface PastureSceneProps {
  playerName: string;
  coins: number;
  pasture: PastureState;
  weatherTheme: WeatherTheme;
  now: number;
  onCollectAnimal: (animalId: string, clientX: number, clientY: number) => void;
  onCollectAll: () => void;
  onAddFeed: (clientX: number, clientY: number) => void;
  onBuyAnimal: (type: PastureAnimalType) => void;
  onUpgradeShed: () => void;
  onUpgradeNest: () => void;
  onSellProduct: (type: PastureAnimalType, qty: number) => void;
  onSellAllProducts: () => void;
  onBackToFarm: () => void;
}

const STAGE_W = 960;
const STAGE_H = 660;

function resolveSkyTheme(theme: WeatherTheme): 'day' | 'sunset' | 'night' {
  if (theme !== 'auto') return theme;
  const hour = new Date().getHours();
  if (hour >= 17 && hour < 20) return 'sunset';
  if (hour >= 20 || hour < 6) return 'night';
  return 'day';
}

/** 2009 QQ 牧场标志性绿色八角星形等级徽章（1:1 复刻图 1 左上角！） */
function PastureGreenStarBadge({ level }: { level: number }) {
  return (
    <div style={{ position: 'relative', width: 28, height: 28, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="28" height="28" viewBox="0 0 32 32" style={{ position: 'absolute', inset: 0, filter: 'drop-shadow(0 1px 1px rgba(24,78,12,0.45))' }}>
        <polygon
          points="16,2 20,7 26,6 25,12 30,16 25,20 26,26 20,25 16,30 12,25 6,26 7,20 2,16 7,12 6,6 12,7"
          fill="#80cf28"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          fontSize: 12,
          fontWeight: 900,
          color: '#ffffff',
          textShadow: '0 1px 1px rgba(22,74,8,0.85)',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        {level}
      </span>
    </div>
  );
}

export const PastureScene: React.FC<PastureSceneProps> = ({
  playerName,
  coins,
  pasture,
  weatherTheme,
  now,
  onCollectAnimal,
  onCollectAll,
  onAddFeed,
  onBuyAnimal,
  onUpgradeShed,
  onUpgradeNest,
  onSellProduct,
  onSellAllProducts,
  onBackToFarm,
}) => {
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(1);
  const [hoveredAnimalId, setHoveredAnimalId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<'shop' | 'upgrade' | 'warehouse' | null>(null);

  // 动态漫步位置（纯视觉漫步偏移，不频繁写 localStorage，丝滑自然）
  const [roamPos, setRoamPos] = useState<Record<string, { x: number; y: number; facingLeft: boolean; hopPose: boolean }>>({});

  // 1:1 复刻图 1 的动物头顶云朵冷知识气泡（开场首句默认就是图 1 同款“据说正式把‘年’定为岁之首的是汉朝。”！）
  const [activeBubble, setActiveBubble] = useState<{ animalId: string; text: string }>(() => ({
    animalId: pasture.animals.find((a) => a.type === 'rabbit')?.id || pasture.animals[0]?.id || '',
    text: PASTURE_QUOTES[0],
  }));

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

  // 初始化并让牧场小动物在金黄稻草坪里悠闲漫步
  useEffect(() => {
    setRoamPos((prev) => {
      const next = { ...prev };
      for (const a of pasture.animals) {
        if (!next[a.id]) {
          next[a.id] = { x: a.x, y: a.y, facingLeft: a.facingLeft, hopPose: false };
        }
      }
      return next;
    });
  }, [pasture.animals]);

  useEffect(() => {
    const roamTimer = window.setInterval(() => {
      if (pasture.animals.length === 0) return;
      // 每次随机选 1~2 只小动物迈步溜达
      const pick = pasture.animals[Math.floor(Math.random() * pasture.animals.length)];
      if (!pick) return;
      setRoamPos((prev) => {
        const cur = prev[pick.id] || { x: pick.x, y: pick.y, facingLeft: pick.facingLeft, hopPose: false };
        const dx = (Math.random() - 0.5) * 14;
        const dy = (Math.random() - 0.5) * 9;
        // 严格限制在金黄稻草圆形空地内部 (x: 26..74, y: 44..81)
        const nx = Math.max(26, Math.min(74, cur.x + dx));
        const ny = Math.max(44, Math.min(81, cur.y + dy));
        return {
          ...prev,
          [pick.id]: {
            x: nx,
            y: ny,
            facingLeft: dx < -0.5 ? true : dx > 0.5 ? false : cur.facingLeft,
            hopPose: Math.random() < 0.35,
          },
        };
      });
    }, 3400);

    const quoteTimer = window.setInterval(() => {
      if (pasture.animals.length === 0) return;
      const pick = pasture.animals[Math.floor(Math.random() * pasture.animals.length)];
      const quote = PASTURE_QUOTES[Math.floor(Math.random() * PASTURE_QUOTES.length)];
      setActiveBubble({ animalId: pick.id, text: quote });
    }, 7500);

    return () => {
      window.clearInterval(roamTimer);
      window.clearInterval(quoteTimer);
    };
  }, [pasture.animals]);

  const sky = resolveSkyTheme(weatherTheme);
  const cap = getPastureCapacity(pasture);
  const nextExp = pastureExpForNextLevel(pasture.level);
  const expPct = Math.min(100, Math.round((pasture.exp / Math.max(1, nextExp)) * 100));

  const totalReadyProducts = useMemo(
    () => pasture.animals.reduce((sum, a) => sum + a.readyProducts, 0),
    [pasture.animals]
  );

  const totalWarehouseItems = useMemo(
    () => Object.values(pasture.products || {}).reduce((sum, n) => sum + (n || 0), 0),
    [pasture.products]
  );

  const totalWarehouseValue = useMemo(() => {
    let val = 0;
    for (const [k, qty] of Object.entries(pasture.products || {})) {
      const cfg = PASTURE_ANIMAL_MAP[k as PastureAnimalType];
      if (cfg && qty > 0) val += qty * cfg.productSellPrice;
    }
    return val;
  }, [pasture.products]);

  const sortedAnimals = useMemo(() => {
    return [...pasture.animals].sort((a, b) => {
      const ya = roamPos[a.id]?.y ?? a.y;
      const yb = roamPos[b.id]?.y ?? b.y;
      return ya - yb;
    });
  }, [pasture.animals, roamPos]);

  const hoveredAnimal: PastureAnimal | null = hoveredAnimalId
    ? pasture.animals.find((a) => a.id === hoveredAnimalId) || null
    : null;

  const ambientFilter =
    sky === 'night'
      ? 'brightness(0.6) saturate(0.9) hue-rotate(12deg)'
      : sky === 'sunset'
      ? 'sepia(0.2) saturate(1.12) brightness(0.96)'
      : 'none';

  const shedCfg = SHED_UPGRADES[Math.min(SHED_UPGRADES.length - 1, Math.max(0, pasture.shedLevel - 1))];
  const nextShedCfg = SHED_UPGRADES[pasture.shedLevel] || null;
  const nestCfg = NEST_UPGRADES[Math.min(NEST_UPGRADES.length - 1, Math.max(0, pasture.nestLevel - 1))];
  const nextNestCfg = NEST_UPGRADES[pasture.nestLevel] || null;

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 8,
        border: '1.5px solid #7ab5dc',
        overflow: 'hidden',
        boxShadow: '0 6px 20px rgba(24, 72, 114, 0.22)',
        background: '#7cc946',
      }}
    >
      {/* ========= 1:1 复刻 2009 经典 QQ 牧场大舞台 ========= */}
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
          {/* 1. 1:1 复刻图 1 的 2009 QQ 牧场原版全景底图（弧形白栅栏、盖棚、盖窝、小磨坊、金黄稻草坪、锯齿草丛、农场路牌、QQ牧场角标） */}
          <img
            src="/assets/qq09_pasture_bg.jpg"
            alt="2009 经典 QQ 牧场"
            draggable={false}
            style={{
              position: 'absolute',
              inset: 0,
              width: STAGE_W,
              height: STAGE_H,
              objectFit: 'fill',
              filter: ambientFilter,
              transition: 'filter 0.5s ease',
              pointerEvents: 'none',
            }}
          />

          {/* 2. 左上角 1:1 复刻图 1 的半透明冰蓝玻璃牧场玩家栏（绿色经验条 + 绿色八角星等级 + 橙红金币） */}
          <div
            style={{
              position: 'absolute',
              left: 16,
              top: 14,
              zIndex: 45,
            }}
          >
            <div className="qq09-hud-card" style={{ minWidth: 266 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 3,
                  border: '2px solid rgba(255,255,255,0.95)',
                  boxShadow: '0 1px 3px rgba(24, 68, 102, 0.35)',
                  overflow: 'hidden',
                  flexShrink: 0,
                  background: 'linear-gradient(180deg, #b8e3f8 0%, #83c2ea 100%)',
                  position: 'relative',
                }}
              >
                <img
                  src="/assets/qq09_farmer_male.png"
                  alt="牧场主头像"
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
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#1f4463',
                    textShadow: '0 1px 0 rgba(255,255,255,0.9)',
                  }}
                >
                  {playerName}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  {/* 2009 QQ 牧场标志性翠绿胶囊经验条 */}
                  <div
                    style={{
                      position: 'relative',
                      width: 112,
                      height: 14,
                      borderRadius: 99,
                      background: 'linear-gradient(180deg, #e5f5d6 0%, #f7fff0 100%)',
                      border: '1.5px solid #ffffff',
                      boxShadow: 'inset 0 1px 2px rgba(28,84,14,0.28), 0 1px 2px rgba(20,70,12,0.2)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(8, expPct)}%`,
                        height: '100%',
                        borderRadius: 99,
                        background: 'linear-gradient(180deg, #98e645 0%, #61bd1a 55%, #469c0d 100%)',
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
                        color: '#214510',
                        textShadow: '0 0 3px #ffffff, 0 0 2px #ffffff',
                        fontFamily: 'Arial, sans-serif',
                      }}
                    >
                      {pasture.exp} / {nextExp}
                    </span>
                  </div>

                  <PastureGreenStarBadge level={pasture.level} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11 }}>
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
                  <span style={{ color: '#2b7a1e', fontWeight: 800, textShadow: '0 1px 0 rgba(255,255,255,0.85)' }}>
                    棚 {cap.shedUsed}/{cap.shedMax} · 窝 {cap.nestUsed}/{cap.nestMax}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 右上角快捷状态徽章 */}
          <div
            style={{
              position: 'absolute',
              right: 14,
              top: 14,
              zIndex: 42,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <button
              className="pixel-btn pixel-btn-green"
              style={{ padding: '4px 10px', fontSize: 11 }}
              onClick={() => setModalTab('shop')}
            >
              🐑 买幼仔
            </button>
            <button
              className="pixel-btn"
              style={{ padding: '4px 10px', fontSize: 11 }}
              onClick={() => setModalTab('warehouse')}
            >
              🧺 牧场仓库 ({totalWarehouseItems})
            </button>
          </div>

          {/* 3. 左上「盖棚」原画热区（精准覆盖图 1 的茅草大棚与「盖棚」木牌） */}
          <div
            onClick={() => setModalTab('upgrade')}
            title={`点击扩建「盖棚」（当前 Lv.${pasture.shedLevel} ${shedCfg.name}，容量 ${cap.shedUsed}/${cap.shedMax}）`}
            style={{
              position: 'absolute',
              left: '14%',
              top: '25%',
              width: '17%',
              height: '23%',
              zIndex: 25,
              cursor: 'pointer',
              borderRadius: 12,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 6,
                bottom: 0,
                padding: '1px 7px',
                borderRadius: 99,
                background: 'rgba(255, 250, 224, 0.88)',
                border: '1px solid #b57b2a',
                color: '#5c310a',
                fontSize: 10,
                fontWeight: 800,
                boxShadow: '0 1px 3px rgba(0,0,0,0.18)',
              }}
            >
              Lv.{pasture.shedLevel} ({cap.shedUsed}/{cap.shedMax})
            </div>
          </div>

          {/* 4. 右上「盖窝」原画热区（精准覆盖图 1 的人字稻草窝与「盖窝」木牌） */}
          <div
            onClick={() => setModalTab('upgrade')}
            title={`点击扩建「盖窝」（当前 Lv.${pasture.nestLevel} ${nestCfg.name}，容量 ${cap.nestUsed}/${cap.nestMax}）`}
            style={{
              position: 'absolute',
              left: '64%',
              top: '25%',
              width: '18%',
              height: '23%',
              zIndex: 25,
              cursor: 'pointer',
              borderRadius: 12,
            }}
          >
            <div
              style={{
                position: 'absolute',
                right: 4,
                bottom: 0,
                padding: '1px 7px',
                borderRadius: 99,
                background: 'rgba(255, 250, 224, 0.88)',
                border: '1px solid #b57b2a',
                color: '#5c310a',
                fontSize: 10,
                fontWeight: 800,
                boxShadow: '0 1px 3px rgba(0,0,0,0.18)',
              }}
            >
              Lv.{pasture.nestLevel} ({cap.nestUsed}/{cap.nestMax})
            </div>
          </div>

          {/* 5. 左侧「小磨坊 / 饲料机」交互热区（点击一键添牧草，提速 +35%！） */}
          <div
            onClick={(e) => onAddFeed(e.clientX, e.clientY)}
            title={`点击小磨坊添牧草（25金币补满牧草，动物产速 +35%，当前储备 ${pasture.feedStock}%）`}
            style={{
              position: 'absolute',
              left: '15.5%',
              top: '50%',
              width: '9.5%',
              height: '16%',
              zIndex: 26,
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: '50%',
                bottom: -14,
                transform: 'translateX(-50%)',
                padding: '1px 7px',
                borderRadius: 99,
                background: pasture.feedStock < 30 ? 'rgba(255, 232, 200, 0.95)' : 'rgba(240, 252, 224, 0.9)',
                border: pasture.feedStock < 30 ? '1px solid #d46b08' : '1px solid #6db828',
                color: pasture.feedStock < 30 ? '#ad4e00' : '#2d6b10',
                fontSize: 10,
                fontWeight: 800,
                whiteSpace: 'nowrap',
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              }}
            >
              🌾 牧草 {pasture.feedStock}%
            </div>
          </div>

          {/* 6. 左下角「→ 农场」木牌原画热区（点击秒切回 2009 QQ 农场！） */}
          <div
            onClick={onBackToFarm}
            title="点击返回 2009 经典 QQ 农场种菜偷菜！"
            style={{
              position: 'absolute',
              left: '15.5%',
              top: '72%',
              width: '9.5%',
              height: '16%',
              zIndex: 42,
              cursor: 'pointer',
              borderRadius: 8,
              transition: 'box-shadow 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(255, 240, 145, 0.85)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = 'none';
            }}
          />

          {/* 7. 漫步在金黄稻草坪上的 2009 经典萌宠（黑白脸小绵羊、小白兔、小母鸡、大奶牛） + 云朵冷知识气泡！ */}
          {sortedAnimals.map((animal) => {
            const cfg = PASTURE_ANIMAL_MAP[animal.type];
            if (!cfg) return null;
            const pos = roamPos[animal.id] || {
              x: animal.x,
              y: animal.y,
              facingLeft: animal.facingLeft,
              hopPose: false,
            };
            const isSpeaking = activeBubble.animalId === animal.id;
            const hasReady = animal.readyProducts > 0;
            const isHovered = hoveredAnimalId === animal.id;
            const spriteSrc =
              animal.type === 'rabbit' && pos.hopPose && cfg.altSpriteUrl
                ? cfg.altSpriteUrl
                : cfg.spriteUrl;

            return (
              <div
                key={animal.id}
                onMouseEnter={() => setHoveredAnimalId(animal.id)}
                onMouseLeave={() => {
                  if (hoveredAnimalId === animal.id) setHoveredAnimalId(null);
                }}
                onClick={(e) => {
                  // 点击动物：有产出立即收获，顺便换一句冷知识卖萌！
                  const quote = PASTURE_QUOTES[Math.floor(Math.random() * PASTURE_QUOTES.length)];
                  setActiveBubble({ animalId: animal.id, text: quote });
                  onCollectAnimal(animal.id, e.clientX, e.clientY);
                }}
                style={{
                  position: 'absolute',
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  transform: 'translate(-50%, -62%)',
                  zIndex: Math.round(pos.y) + (isSpeaking ? 25 : 0) + (isHovered ? 5 : 0),
                  cursor: 'pointer',
                  transition: 'left 2.8s ease-in-out, top 2.8s ease-in-out',
                }}
              >
                {/* 1:1 复刻图 1 的蓬松白色云朵冷知识气泡！ */}
                {isSpeaking && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      bottom: hasReady ? '136%' : '106%',
                      transform: 'translateX(-35%)',
                      minWidth: 168,
                      maxWidth: 215,
                      padding: '8px 13px',
                      borderRadius: 24,
                      background: 'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(232,244,252,0.95) 100%)',
                      border: '2px solid rgba(190, 218, 236, 0.9)',
                      boxShadow: '0 4px 10px rgba(48, 66, 20, 0.22), inset 0 2px 0 #ffffff',
                      color: '#3c4952',
                      fontSize: 11,
                      fontWeight: 700,
                      lineHeight: 1.4,
                      textAlign: 'center',
                      pointerEvents: 'none',
                      zIndex: 40,
                    }}
                  >
                    {activeBubble.text}
                    {/* 两个可爱的小云朵思考圆点（1:1 复刻图 1！） */}
                    <span
                      style={{
                        position: 'absolute',
                        left: '34%',
                        bottom: -9,
                        width: 9,
                        height: 9,
                        borderRadius: '50%',
                        background: 'rgba(248, 252, 255, 0.96)',
                        border: '1.5px solid rgba(190, 218, 236, 0.9)',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        left: '30%',
                        bottom: -16,
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: 'rgba(248, 252, 255, 0.95)',
                        border: '1.5px solid rgba(190, 218, 236, 0.9)',
                      }}
                    />
                  </div>
                )}

                {/* 可收获副产品浮标 */}
                {hasReady && (
                  <div
                    className="anim-mature"
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: -22,
                      transform: 'translateX(-50%)',
                      padding: '1px 7px',
                      borderRadius: 99,
                      background: 'linear-gradient(180deg, #fff6a8 0%, #ffd24d 100%)',
                      border: '1px solid #b57310',
                      color: '#5c2e08',
                      fontSize: 10,
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.22)',
                      pointerEvents: 'none',
                      zIndex: 5,
                    }}
                  >
                    {cfg.productIcon} 收×{animal.readyProducts}
                  </div>
                )}

                {/* 动物本体（带自然阴影与轻盈呼吸） */}
                <div className={animal.type === 'rabbit' ? 'anim-dog' : ''}>
                  <img
                    src={spriteSrc}
                    alt={cfg.name}
                    draggable={false}
                    style={{
                      width: cfg.displayWidth,
                      height: 'auto',
                      display: 'block',
                      transform: pos.facingLeft ? 'scaleX(-1)' : 'none',
                      filter: isHovered
                        ? 'brightness(1.08) drop-shadow(0 4px 4px rgba(72,58,12,0.42))'
                        : 'drop-shadow(0 4px 3px rgba(72,58,12,0.34))',
                      transition: 'filter 0.12s ease',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========= 牧场底部实时情报条 ========= */}
      <div
        style={{
          padding: '6px 14px',
          background: 'linear-gradient(180deg, #eef9e4 0%, #daf0c8 100%)',
          borderTop: '1px solid #9ec979',
          color: '#2b5216',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          fontSize: 12,
          minHeight: 33,
          flexWrap: 'wrap',
        }}
      >
        {hoveredAnimal ? (
          (() => {
            const cfg = PASTURE_ANIMAL_MAP[hoveredAnimal.type];
            const info = getAnimalNextProduceInfo(hoveredAnimal, pasture.feedStock > 0, now);
            return (
              <>
                <span style={{ fontWeight: 800, color: '#26610c' }}>
                  {cfg.productIcon} {cfg.name}（{cfg.habitat === 'shed' ? '棚动物' : '窝动物'}）
                </span>
                <span>
                  {hoveredAnimal.readyProducts > 0
                    ? `✨ 已有 ${hoveredAnimal.readyProducts} 份「${cfg.productName}」待收（点击立即收获！）`
                    : `距离下批产出：${formatRemainingTime(info.remainingMs)} ｜ 单价 ${cfg.productSellPrice} 金币`}
                </span>
              </>
            );
          })()
        ) : (
          <>
            <span style={{ fontWeight: 700 }}>
              🐑 点击小动物可收毛/蛋/奶并听它讲冷笑话，点左侧小磨坊添草提速，点左下「农场」木牌随时回农田！
            </span>
            <span style={{ fontSize: 11, color: '#3f6e24' }}>
              牧草状态：{pasture.feedStock > 0 ? '充足（产速 +35%）' : '已空（点小磨坊补草）'}
            </span>
          </>
        )}
      </div>

      {/* ========= 牧场底部经典操作栏 ========= */}
      <div
        className="wood-bar"
        style={{
          margin: '8px 10px 10px',
          padding: '8px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button className="pixel-btn pixel-btn-green" onClick={onCollectAll}>
            ✨ 一键收产 {totalReadyProducts > 0 ? `(${totalReadyProducts})` : ''}
          </button>
          <button className="pixel-btn" onClick={(e) => onAddFeed(e.clientX, e.clientY)}>
            🌾 磨坊添草 (25G)
          </button>
          <button className="pixel-btn" onClick={() => setModalTab('shop')}>
            🛒 买小羊/小兔
          </button>
          <button className="pixel-btn" onClick={() => setModalTab('upgrade')}>
            🔨 盖棚 / 盖窝
          </button>
          <button className="pixel-btn" onClick={() => setModalTab('warehouse')}>
            🧺 牧场仓库 ({totalWarehouseItems})
          </button>
        </div>

        <button className="pixel-btn pixel-btn-blue" onClick={onBackToFarm}>
          🌾 返回 QQ 农场
        </button>
      </div>

      {/* ========= 牧场内置弹窗（商店 / 盖棚盖窝 / 牧场仓库） ========= */}
      {modalTab && (
        <div
          onClick={() => setModalTab(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(18, 42, 64, 0.45)',
            zIndex: 9000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="wood-box"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 620, maxHeight: '85vh', overflowY: 'auto', padding: 16 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className={`pixel-btn ${modalTab === 'shop' ? 'pixel-btn-active' : ''}`}
                  onClick={() => setModalTab('shop')}
                >
                  🐑 牧场商店
                </button>
                <button
                  className={`pixel-btn ${modalTab === 'upgrade' ? 'pixel-btn-active' : ''}`}
                  onClick={() => setModalTab('upgrade')}
                >
                  🔨 盖棚 / 盖窝
                </button>
                <button
                  className={`pixel-btn ${modalTab === 'warehouse' ? 'pixel-btn-active' : ''}`}
                  onClick={() => setModalTab('warehouse')}
                >
                  🧺 牧场仓库 ({totalWarehouseItems})
                </button>
              </div>
              <button className="pixel-btn" onClick={() => setModalTab(null)}>
                ✕ 关闭
              </button>
            </div>

            {modalTab === 'shop' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 12, color: '#396280' }}>
                  当前金币：<strong style={{ color: '#e8551a' }}>{coins.toLocaleString()} G</strong> ｜ 棚位：
                  <strong>
                    {cap.shedUsed}/{cap.shedMax}
                  </strong>{' '}
                  ｜ 窝位：
                  <strong>
                    {cap.nestUsed}/{cap.nestMax}
                  </strong>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                  {PASTURE_ANIMALS.map((a) => {
                    const isShed = a.habitat === 'shed';
                    const hasSlot = isShed ? cap.shedUsed < cap.shedMax : cap.nestUsed < cap.nestMax;
                    const unlocked = pasture.level >= a.unlockLevel;
                    const canBuy = unlocked && hasSlot && coins >= a.buyPrice;
                    return (
                      <div
                        key={a.id}
                        style={{
                          padding: 10,
                          borderRadius: 8,
                          border: '1px solid #b5d6ec',
                          background: '#ffffff',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={a.spriteUrl}
                            alt={a.name}
                            style={{ width: 52, height: 48, objectFit: 'contain' }}
                          />
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 14, color: '#1f4463' }}>{a.name}</div>
                            <div style={{ fontSize: 11, color: '#537b99' }}>
                              {isShed ? '棚动物' : '窝动物'} · 产 {a.productName}（{a.productSellPrice}G/个）
                            </div>
                            <div style={{ fontSize: 11, color: '#2b8a3e' }}>
                              约 {a.produceMinutes} 分钟/批（每次 {a.batchYield} 个）
                            </div>
                          </div>
                        </div>
                        <div style={{ fontSize: 11, color: '#5b7285', lineHeight: 1.4 }}>{a.description}</div>
                        <button
                          className={`pixel-btn ${canBuy ? 'pixel-btn-green' : ''}`}
                          disabled={!canBuy}
                          onClick={() => onBuyAnimal(a.id)}
                        >
                          {!unlocked
                            ? `需牧场 Lv.${a.unlockLevel}`
                            : !hasSlot
                            ? `${isShed ? '棚' : '窝'}位已满，请先扩建`
                            : `领养幼仔 (${a.buyPrice}G)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {modalTab === 'upgrade' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                {/* 盖棚 */}
                <div style={{ padding: 12, borderRadius: 8, border: '1px solid #b5d6ec', background: '#fff' }}>
                  <div style={{ fontWeight: 900, fontSize: 15, color: '#1f4463', marginBottom: 4 }}>
                    🛖 盖棚（养羊 / 奶牛）
                  </div>
                  <div style={{ fontSize: 12, color: '#456b87', marginBottom: 8 }}>
                    当前：Lv.{pasture.shedLevel} {shedCfg.name}（上限 {shedCfg.capacity} 只）
                  </div>
                  {nextShedCfg ? (
                    <>
                      <div style={{ fontSize: 12, color: '#2d7a1d', marginBottom: 10 }}>
                        下一级：Lv.{nextShedCfg.level} {nextShedCfg.name} → 容量提升至{' '}
                        <strong>{nextShedCfg.capacity} 只</strong>
                        <br />
                        条件：牧场 Lv.{nextShedCfg.minPastureLevel} + {nextShedCfg.cost} 金币
                      </div>
                      <button
                        className="pixel-btn pixel-btn-green"
                        style={{ width: '100%' }}
                        disabled={pasture.level < nextShedCfg.minPastureLevel || coins < nextShedCfg.cost}
                        onClick={onUpgradeShed}
                      >
                        立即扩建大棚 ({nextShedCfg.cost}G)
                      </button>
                    </>
                  ) : (
                    <div style={{ fontSize: 12, color: '#d48806', fontWeight: 800 }}>🎉 已升至最高级皇家金顶牧棚！</div>
                  )}
                </div>

                {/* 盖窝 */}
                <div style={{ padding: 12, borderRadius: 8, border: '1px solid #b5d6ec', background: '#fff' }}>
                  <div style={{ fontWeight: 900, fontSize: 15, color: '#1f4463', marginBottom: 4 }}>
                    🏠 盖窝（养兔 / 母鸡）
                  </div>
                  <div style={{ fontSize: 12, color: '#456b87', marginBottom: 8 }}>
                    当前：Lv.{pasture.nestLevel} {nestCfg.name}（上限 {nestCfg.capacity} 只）
                  </div>
                  {nextNestCfg ? (
                    <>
                      <div style={{ fontSize: 12, color: '#2d7a1d', marginBottom: 10 }}>
                        下一级：Lv.{nextNestCfg.level} {nextNestCfg.name} → 容量提升至{' '}
                        <strong>{nextNestCfg.capacity} 只</strong>
                        <br />
                        条件：牧场 Lv.{nextNestCfg.minPastureLevel} + {nextNestCfg.cost} 金币
                      </div>
                      <button
                        className="pixel-btn pixel-btn-green"
                        style={{ width: '100%' }}
                        disabled={pasture.level < nextNestCfg.minPastureLevel || coins < nextNestCfg.cost}
                        onClick={onUpgradeNest}
                      >
                        立即扩建暖窝 ({nextNestCfg.cost}G)
                      </button>
                    </>
                  ) : (
                    <div style={{ fontSize: 12, color: '#d48806', fontWeight: 800 }}>🎉 已升至最高级童话金稻草窝！</div>
                  )}
                </div>
              </div>
            )}

            {modalTab === 'warehouse' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, color: '#3a6280' }}>
                    牧场副产品总价值：<strong style={{ color: '#e8551a' }}>{totalWarehouseValue.toLocaleString()} 金币</strong>（与农场金币实时互通）
                  </span>
                  <button
                    className="pixel-btn pixel-btn-green"
                    disabled={totalWarehouseItems === 0}
                    onClick={onSellAllProducts}
                  >
                    💰 一键全卖 (+{totalWarehouseValue}G)
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                  {PASTURE_ANIMALS.map((a) => {
                    const qty = pasture.products?.[a.id] || 0;
                    return (
                      <div
                        key={a.id}
                        style={{
                          padding: 10,
                          borderRadius: 8,
                          border: '1px solid #b5d6ec',
                          background: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13, color: '#1f4463' }}>
                            {a.productIcon} {a.productName} ×{qty}
                          </div>
                          <div style={{ fontSize: 11, color: '#587e9c' }}>单价 {a.productSellPrice} 金币</div>
                        </div>
                        <button
                          className="pixel-btn"
                          disabled={qty <= 0}
                          onClick={() => onSellProduct(a.id, qty)}
                        >
                          卖出 (+{qty * a.productSellPrice}G)
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
