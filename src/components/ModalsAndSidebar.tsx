// 庄园建设、萌宠小屋、商店、仓库、日志与图鉴弹窗套件
import React, { useState } from 'react';
import {
  CROP_MAP,
  CROPS,
  DOG_BREEDS,
  DOG_FOODS,
  FARM_ZONES,
  FERTILIZER_CONFIG,
  HOUSE_STYLES,
  HOUSE_UPGRADES,
  MANOR_FACILITIES,
  dogExpForNextLevel,
} from '../data/gameData';
import { formatRemainingTime, getManorBonuses, getPlotGrowthInfo } from '../engine/farmLogic';
import {
  BeehiveSprite,
  ChickenCoopSprite,
  CropIcon,
  DogSprite,
  FlowerArchSprite,
  HouseSprite,
  LanternSprite,
  PondSprite,
  WellSprite,
} from '../engine/pixelSprites';
import {
  DogBreed,
  DogFoodType,
  FarmZoneId,
  FertilizerType,
  GameState,
  HouseStyle,
  ManorFacilityId,
  NeighborFarm,
} from '../types';

// ==========================================
// 右侧经典 NPC 好友邻居列表
// ==========================================

export const NeighborSidebar: React.FC<{
  neighbors: NeighborFarm[];
  activeNeighborId: string | null;
  now: number;
  onSelectHome: () => void;
  onSelectNeighbor: (id: string) => void;
}> = ({ neighbors, activeNeighborId, now, onSelectHome, onSelectNeighbor }) => {
  return (
    <div className="wood-box neighbor-sidebar" style={{ padding: 12 }}>
      <div
        className="retro-title"
        style={{
          fontSize: 15,
          color: '#1e5078',
          borderBottom: '1.5px solid #b8d8ee',
          paddingBottom: 6,
          marginBottom: 9,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span>👥 好友农场</span>
        {activeNeighborId && (
          <button
            className="pixel-btn pixel-btn-green"
            style={{ padding: '2px 7px', fontSize: 11 }}
            onClick={onSelectHome}
          >
            回家
          </button>
        )}
      </div>

      <div className="neighbor-list-grid">
        {neighbors.map((nb) => {
          let stealable = 0;
          let helpable = 0;
          for (const p of nb.plots) {
            if (!p.unlocked || !p.cropId || p.withered) continue;
            const info = getPlotGrowthInfo(p, now);
            if (info.isMature && !p.stolenByPlayer) stealable++;
            if (p.hasDry || p.hasWeed || p.hasBug) helpable++;
          }

          const isActive = activeNeighborId === nb.id;

          return (
            <button
              key={nb.id}
              onClick={() => onSelectNeighbor(nb.id)}
              style={{
                textAlign: 'left',
                padding: '7px 8px',
                borderRadius: 6,
                border: isActive ? '1.5px solid #3698e8' : '1px solid #b5d6ec',
                background: isActive
                  ? 'linear-gradient(180deg, #e8f6ff 0%, #cce9fc 100%)'
                  : 'linear-gradient(180deg, #ffffff 0%, #f1f8fe 100%)',
                boxShadow: isActive ? '0 2px 6px rgba(34, 122, 194, 0.2)' : '0 1px 3px rgba(34, 88, 130, 0.08)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 4,
                  background: nb.avatarColor,
                  border: '1.5px solid #ffffff',
                  boxShadow: '0 1px 3px rgba(24,62,95,0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: 15,
                  flexShrink: 0,
                  textShadow: '0 1px 2px rgba(0,0,0,0.45)',
                }}
              >
                {nb.name[0]}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontWeight: 800, fontSize: 13, color: '#1f4463' }}>
                    {nb.name}
                  </span>
                  <span style={{ fontSize: 10, color: '#5882a3' }}>{nb.title}</span>
                </div>
                <div style={{ display: 'flex', gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
                  {stealable > 0 ? (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: 4,
                        background: '#ff4d4f',
                        color: '#fff',
                      }}
                    >
                      🖐️ {stealable}熟菜可偷
                    </span>
                  ) : (
                    <span style={{ fontSize: 10, color: '#8d6e63' }}>暂无熟菜</span>
                  )}
                  {helpable > 0 && (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: 4,
                        background: '#1890ff',
                        color: '#fff',
                      }}
                    >
                      💧 {helpable}可帮忙
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 10,
          padding: 8,
          borderRadius: 5,
          background: 'rgba(138, 84, 38, 0.12)',
          fontSize: 11,
          color: '#5c3a1d',
          lineHeight: 1.5,
        }}
      >
        💡 <b>庄园致富提示：</b>
        攒金币升级农舍、布置鱼塘鸡舍、买下「樱花梯田」和「金秋海湾」分农场，收益滚雪球！
      </div>
    </div>
  );
};

// ==========================================
// 通用复古木质弹窗容器
// ==========================================

const ModalFrame: React.FC<{
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: number;
}> = ({ title, onClose, children, width = 700 }) => (
  <div
    onClick={onClose}
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(18, 10, 4, 0.65)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    }}
  >
    <div
      className="wood-box"
      onClick={(e) => e.stopPropagation()}
      style={{
        width: '100%',
        maxWidth: width,
        maxHeight: '88vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        className="wood-bar"
        style={{
          borderRadius: 0,
          border: 'none',
          borderBottom: '4px solid #3a200e',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span className="retro-title" style={{ fontSize: 19 }}>
          {title}
        </span>
        <button className="pixel-btn pixel-btn-red" style={{ padding: '3px 10px' }} onClick={onClose}>
          ✕ 关闭
        </button>
      </div>
      <div style={{ padding: 14, overflowY: 'auto', flex: 1 }}>{children}</div>
    </div>
  </div>
);

// ==========================================
// 🏰 庄园建设与分农场扩张弹窗（升级房子 / 摆件设施 / 开辟新农场）
// ==========================================

function renderFacilityPreview(id: ManorFacilityId) {
  switch (id) {
    case 'well':
      return <WellSprite size={46} />;
    case 'pond':
      return <PondSprite size={74} />;
    case 'beehive':
      return <BeehiveSprite size={44} />;
    case 'arch':
      return <FlowerArchSprite size={52} />;
    case 'coop':
      return <ChickenCoopSprite size={62} />;
    case 'lantern':
      return <LanternSprite size={38} lit />;
  }
}

export const ManorModal: React.FC<{
  state: GameState;
  initialTab?: 'house' | 'facilities' | 'zones';
  onClose: () => void;
  onUpgradeHouse: () => void;
  onBuyFacility: (id: ManorFacilityId) => void;
  onBuyOrEnterZone: (zoneId: FarmZoneId) => void;
}> = ({
  state,
  initialTab = 'house',
  onClose,
  onUpgradeHouse,
  onBuyFacility,
  onBuyOrEnterZone,
}) => {
  const [tab, setTab] = useState<'house' | 'facilities' | 'zones'>(initialTab);
  const bonuses = getManorBonuses(state, state.activeZoneId);
  const currentHouse = HOUSE_UPGRADES[state.manor.houseLevel - 1];
  const nextHouse = HOUSE_UPGRADES[state.manor.houseLevel] || null;

  return (
    <ModalFrame title={`🏰 庄园建设中心 · 💰 ${state.coins.toLocaleString()} 金币`} onClose={onClose} width={760}>
      {/* 当前庄园总加成概览 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
          marginBottom: 12,
        }}
      >
        {[
          ['💰 卖菜溢价', `+${Math.round((bonuses.sellMult - 1) * 100)}%`],
          ['🌾 产量加成', `+${Math.round((bonuses.yieldMult - 1) * 100)}%`],
          ['⚡ 生长提速', `+${Math.round((bonuses.speedMult - 1) * 100)}%`],
          ['⭐ 经验加成', `+${Math.round((bonuses.expMult - 1) * 100)}%`],
        ].map(([label, val]) => (
          <div
            key={label}
            style={{
              padding: '6px 8px',
              borderRadius: 6,
              background: '#fff3cd',
              border: '2px solid #8a5426',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 11, color: '#6d4c41' }}>{label}</div>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#2e7d32' }}>{val}</div>
          </div>
        ))}
      </div>

      {/* 标签切换 */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        <button
          className={`pixel-btn ${tab === 'house' ? 'pixel-btn-active' : ''}`}
          onClick={() => setTab('house')}
        >
          🏠 升级庄园农舍 (Lv.{state.manor.houseLevel}/5)
        </button>
        <button
          className={`pixel-btn ${tab === 'facilities' ? 'pixel-btn-active' : ''}`}
          onClick={() => setTab('facilities')}
        >
          🎡 庄园景观摆件 ({state.manor.facilities.length}/{MANOR_FACILITIES.length})
        </button>
        <button
          className={`pixel-btn ${tab === 'zones' ? 'pixel-btn-active' : ''}`}
          onClick={() => setTab('zones')}
        >
          🗺️ 开辟分农场 ({FARM_ZONES.filter((z) => state.zones[z.id]?.unlocked).length}/{FARM_ZONES.length})
        </button>
      </div>

      {/* 标签 1：升级农舍 */}
      {tab === 'house' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              padding: 14,
              borderRadius: 8,
              border: '3px solid #8a5426',
              background: '#fffaf0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-around',
              flexWrap: 'wrap',
              gap: 16,
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#795548', marginBottom: 6 }}>
                当前建筑：Lv.{currentHouse.level} {currentHouse.name}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <HouseSprite style={state.decorations.houseStyle} level={currentHouse.level} size={130} />
              </div>
              <div style={{ fontSize: 11, color: '#5d4037', marginTop: 6 }}>{currentHouse.desc}</div>
            </div>

            {nextHouse ? (
              <>
                <div style={{ fontSize: 28, fontWeight: 900, color: '#d48806' }}>➜</div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#2e7d32', marginBottom: 6 }}>
                    下一级：Lv.{nextHouse.level} {nextHouse.name}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <HouseSprite style={state.decorations.houseStyle} level={nextHouse.level} size={136} />
                  </div>
                  <div style={{ fontSize: 11, color: '#2e7d32', fontWeight: 700, marginTop: 6 }}>
                    {nextHouse.desc}
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <button
                      className="pixel-btn pixel-btn-green"
                      disabled={state.level < nextHouse.unlockLevel || state.coins < nextHouse.cost}
                      onClick={onUpgradeHouse}
                    >
                      {state.level < nextHouse.unlockLevel
                        ? `🔒 需农场 Lv.${nextHouse.unlockLevel}`
                        : `🔨 花费 ${nextHouse.cost}G 扩建升级！`}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ fontSize: 16, fontWeight: 900, color: '#d48806' }}>
                👑 恭喜！你的农舍已进化为终极梦幻城堡！
              </div>
            )}
          </div>

          {/* 完整进化路线图 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
            {HOUSE_UPGRADES.map((h) => {
              const reached = state.manor.houseLevel >= h.level;
              return (
                <div
                  key={h.level}
                  style={{
                    padding: 8,
                    borderRadius: 6,
                    border: reached ? '2px solid #48a82e' : '2px dashed #b59461',
                    background: reached ? '#f0f9eb' : '#efe3c8',
                    textAlign: 'center',
                    fontSize: 11,
                  }}
                >
                  <div style={{ fontWeight: 800 }}>Lv.{h.level}</div>
                  <div style={{ fontWeight: 700, margin: '2px 0' }}>{h.name}</div>
                  <div style={{ fontSize: 10, color: '#5d4037' }}>
                    卖价+{Math.round(h.sellBonus * 100)}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 标签 2：庄园景观摆件 */}
      {tab === 'facilities' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 10 }}>
          {MANOR_FACILITIES.map((fac) => {
            const owned = state.manor.facilities.includes(fac.id);
            const locked = state.level < fac.unlockLevel;
            return (
              <div
                key={fac.id}
                style={{
                  padding: 10,
                  borderRadius: 6,
                  border: owned ? '3px solid #48a82e' : '3px solid #8a5426',
                  background: owned ? '#f1faec' : '#fffaf0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 6,
                    background: '#dcedc8',
                    border: '2px solid #5c3a1d',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {renderFacilityPreview(fac.id)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>
                    {fac.icon} {fac.name}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#2e7d32', margin: '2px 0' }}>
                    ✨ {fac.effectText}
                  </div>
                  <div style={{ fontSize: 11, color: '#795548', marginBottom: 6 }}>{fac.desc}</div>
                  {owned ? (
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#2e7d32' }}>
                      ✅ 已建造并摆放在 2.5D 庄园草坪上
                    </span>
                  ) : locked ? (
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#b71c1c' }}>
                      🔒 需要农场 Lv.{fac.unlockLevel} 解锁
                    </span>
                  ) : (
                    <button
                      className="pixel-btn pixel-btn-green"
                      style={{ padding: '3px 10px', fontSize: 12 }}
                      disabled={state.coins < fac.cost}
                      onClick={() => onBuyFacility(fac.id)}
                    >
                      🔨 建造 ({fac.cost}G)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 标签 3：开辟分农场 */}
      {tab === 'zones' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {FARM_ZONES.map((z) => {
            const zoneState = state.zones[z.id];
            const unlocked = Boolean(zoneState?.unlocked);
            const isCurrent = state.activeZoneId === z.id;
            const lockedByLevel = state.level < z.unlockLevel;

            return (
              <div
                key={z.id}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: isCurrent ? '3px solid #48a82e' : '3px solid #8a5426',
                  background: unlocked ? '#fffaf0' : '#efe3c8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ fontWeight: 900, fontSize: 16 }}>
                    {z.icon} {z.name}
                    {isCurrent && (
                      <span
                        style={{
                          marginLeft: 8,
                          fontSize: 11,
                          padding: '1px 6px',
                          borderRadius: 4,
                          background: '#48a82e',
                          color: '#fff',
                        }}
                      >
                        当前所在
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#d48806', margin: '3px 0' }}>
                    ✨ {z.perkText}
                  </div>
                  <div style={{ fontSize: 12, color: '#6d4c41' }}>{z.desc}</div>
                </div>

                <div>
                  {unlocked ? (
                    <button
                      className={`pixel-btn ${isCurrent ? 'pixel-btn-active' : 'pixel-btn-blue'}`}
                      onClick={() => {
                        onBuyOrEnterZone(z.id);
                        onClose();
                      }}
                    >
                      {isCurrent ? '✓ 正在此农场' : '🚜 前往该农场'}
                    </button>
                  ) : lockedByLevel ? (
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#b71c1c' }}>
                      🔒 需要 Lv.{z.unlockLevel} 解锁购置
                    </span>
                  ) : (
                    <button
                      className="pixel-btn pixel-btn-green"
                      disabled={state.coins < z.cost}
                      onClick={() => onBuyOrEnterZone(z.id)}
                    >
                      💰 花费 {z.cost}G 开辟新农场！
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalFrame>
  );
};

// ==========================================
// 🐶 爱犬养成、喂食与寻宝小屋弹窗
// ==========================================

export const DogModal: React.FC<{
  state: GameState;
  now: number;
  onClose: () => void;
  onFeedDog: (food: DogFoodType) => void;
  onPetDogInteractive: () => void;
  onRenameDog: (name: string) => void;
}> = ({ state, now, onClose, onFeedDog, onPetDogInteractive, onRenameDog }) => {
  const [petNameInput, setPetNameInput] = useState(state.dog.name);
  const breedInfo = DOG_BREEDS[state.dog.breed];
  const fedRemainingMs = Math.max(0, state.dog.fedUntil - now);
  const nextDogExp = dogExpForNextLevel(state.dog.level || 1);
  const expPct = Math.min(100, Math.round(((state.dog.exp || 0) / nextDogExp) * 100));
  const catchRate = Math.min(98, Math.round((breedInfo.catchBonus + ((state.dog.level || 1) - 1) * 0.02) * 100));
  const canPetNow = now - (state.dog.lastPetAt || 0) >= 60_000;

  return (
    <ModalFrame title={`🐶 萌宠小屋 · Lv.${state.dog.level} ${state.dog.name}`} onClose={onClose} width={660}>
      {/* 狗狗属性名片 */}
      <div
        style={{
          padding: 14,
          borderRadius: 8,
          border: '3px solid #8a5426',
          background: '#fffaf0',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          marginBottom: 14,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 8,
            background: '#dcedc8',
            border: '3px solid #5c3a1d',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div className="anim-dog">
            <DogSprite
              breed={state.dog.breed}
              size={76}
              sleeping={fedRemainingMs <= 0}
              dogLevel={state.dog.level || 1}
            />
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 900, fontSize: 17 }}>
              {state.dog.name}（{breedInfo.name}）
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                padding: '2px 7px',
                borderRadius: 99,
                background: '#ffb300',
                color: '#3a200e',
              }}
            >
              Lv.{state.dog.level || 1} / 10
            </span>
          </div>

          <div style={{ fontSize: 12, color: '#5d4037', margin: '6px 0' }}>
            ❤️ 心情：{state.dog.mood ?? 80}/100 ｜ 🛡️ 抓偷率：{catchRate}% ｜ ⏱️ 看家剩余：
            <b>{fedRemainingMs > 0 ? formatRemainingTime(fedRemainingMs) : '饿肚子啦'}</b>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 11, color: '#795548' }}>成长经验</span>
            <div style={{ flex: 1, height: 10, background: '#e0d2b5', borderRadius: 4, overflow: 'hidden', border: '1px solid #8a5426' }}>
              <div style={{ width: `${expPct}%`, height: '100%', background: '#ff9800' }} />
            </div>
            <span style={{ fontSize: 11, color: '#795548' }}>
              {state.dog.exp || 0}/{nextDogExp}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              className="pixel-btn pixel-btn-blue"
              style={{ padding: '4px 10px', fontSize: 12 }}
              disabled={!canPetNow}
              onClick={onPetDogInteractive}
            >
              {canPetNow ? '🤚 摸头撸狗 (+12心情 +15狗经验)' : '🥰 刚撸过，开心摇尾巴中~'}
            </button>
            <span style={{ fontSize: 11, color: '#8d6e63' }}>
              已抓贼 {state.dog.caughtCount} 次 ｜ 寻宝 {state.dog.treasureCount || 0} 次
            </span>
          </div>
        </div>
      </div>

      {/* 购买/投喂 3 档狗狗美食 */}
      <h4 style={{ margin: '0 0 8px', color: '#4a2c16' }}>
        🍽️ 投喂美味口粮（有库存优先用库存，没库存直接花金币现买现喂！）
      </h4>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
        {(['bone', 'steak', 'feast'] as DogFoodType[]).map((ft) => {
          const cfg = DOG_FOODS[ft];
          const stock = state.inventory.dogFoods[ft] || 0;
          return (
            <div
              key={ft}
              style={{
                padding: 10,
                borderRadius: 6,
                border: ft === 'feast' ? '3px solid #d48806' : '3px solid #8a5426',
                background: ft === 'feast' ? '#fff9e6' : '#fffaf0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: 14 }}>
                  {cfg.icon} {cfg.name}{' '}
                  <span style={{ fontSize: 12, color: '#2e7d32' }}>（背包 {stock} 份）</span>
                </div>
                <div style={{ fontSize: 11, color: '#6d4c41', marginTop: 2 }}>{cfg.desc}</div>
              </div>
              <button
                className="pixel-btn pixel-btn-green"
                disabled={stock <= 0 && state.coins < cfg.price}
                onClick={() => onFeedDog(ft)}
              >
                {stock > 0 ? `喂食 (消耗库存)` : `花 ${cfg.price}G 现买现喂`}
              </button>
            </div>
          );
        })}
      </div>

      {/* 给狗狗改名 & 提示 */}
      <div
        style={{
          padding: 10,
          borderRadius: 6,
          background: '#fffaf0',
          border: '2px solid #c9a46c',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 700 }}>爱犬昵称：</span>
          <input
            value={petNameInput}
            onChange={(e) => setPetNameInput(e.target.value)}
            maxLength={10}
            style={{
              padding: '3px 8px',
              border: '2px solid #8a5426',
              borderRadius: 4,
              fontSize: 12,
              width: 110,
            }}
          />
          <button
            className="pixel-btn"
            style={{ padding: '3px 8px', fontSize: 12 }}
            onClick={() => onRenameDog(petNameInput.trim() || '大黄')}
          >
            改名
          </button>
        </div>
        <span style={{ fontSize: 11, color: '#795548' }}>
          ✨ Lv.3 戴小红围巾，Lv.5 戴小皇冠！吃饱后会定期自动出门寻宝！
        </span>
      </div>
    </ModalFrame>
  );
};

// ==========================================
// 商店弹窗（种子 / 化肥与狗狗口粮 / 外观与犬种）
// ==========================================

export const ShopModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onBuySeed: (cropId: string, qty: number) => void;
  onBuyFertilizer: (type: FertilizerType, qty: number) => void;
  onBuyDogFood: (type: DogFoodType, qty: number) => void;
  onBuyOrEquipHouse: (style: HouseStyle) => void;
  onBuyOrEquipDog: (breed: DogBreed) => void;
}> = ({
  state,
  onClose,
  onBuySeed,
  onBuyFertilizer,
  onBuyDogFood,
  onBuyOrEquipHouse,
  onBuyOrEquipDog,
}) => {
  const [tab, setTab] = useState<'seeds' | 'items' | 'decor'>('seeds');

  return (
    <ModalFrame title={`🏪 复古农场商店 · 💰 ${state.coins.toLocaleString()} 金币`} onClose={onClose} width={740}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <button
          className={`pixel-btn ${tab === 'seeds' ? 'pixel-btn-active' : ''}`}
          onClick={() => setTab('seeds')}
        >
          🌱 经典种子
        </button>
        <button
          className={`pixel-btn ${tab === 'items' ? 'pixel-btn-active' : ''}`}
          onClick={() => setTab('items')}
        >
          🧪 化肥与狗狗美食
        </button>
        <button
          className={`pixel-btn ${tab === 'decor' ? 'pixel-btn-active' : ''}`}
          onClick={() => setTab('decor')}
        >
          🎨 农舍风格与犬种
        </button>
      </div>

      {tab === 'seeds' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 10 }}>
          {CROPS.map((crop) => {
            const locked = state.level < crop.unlockLevel;
            const owned = state.inventory.seeds[crop.id] || 0;
            const estIncome = crop.baseYield * crop.sellPrice * crop.seasons;

            return (
              <div
                key={crop.id}
                style={{
                  padding: 10,
                  borderRadius: 6,
                  border: '3px solid #8a5426',
                  background: locked ? '#e8dac0' : '#fffaf0',
                  opacity: locked ? 0.72 : 1,
                  display: 'flex',
                  gap: 10,
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 6,
                    background: '#e8f5e9',
                    border: '2px solid #5c3a1d',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CropIcon cropId={crop.id} size={42} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 800, fontSize: 14 }}>
                      {crop.name}
                      {crop.seasons > 1 && (
                        <span style={{ marginLeft: 5, fontSize: 11, color: '#c2185b' }}>[2季]</span>
                      )}
                    </span>
                    <span style={{ fontSize: 11, color: '#6d4c41' }}>已有 {owned}</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#5d4037', margin: '3px 0' }}>
                    ⏱️ {crop.growMinutes}分钟 ｜ 预计收 ~{estIncome}G ｜ +{crop.exp}经验
                  </div>
                  <div style={{ fontSize: 11, color: '#8d6e63', marginBottom: 6 }}>
                    {crop.description}
                  </div>
                  {locked ? (
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#b71c1c' }}>
                      🔒 需要 Lv.{crop.unlockLevel} 解锁
                    </span>
                  ) : (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="pixel-btn pixel-btn-green"
                        style={{ padding: '3px 8px', fontSize: 12 }}
                        disabled={state.coins < crop.seedPrice}
                        onClick={() => onBuySeed(crop.id, 1)}
                      >
                        买1 ({crop.seedPrice}G)
                      </button>
                      <button
                        className="pixel-btn"
                        style={{ padding: '3px 8px', fontSize: 12 }}
                        disabled={state.coins < crop.seedPrice * 5}
                        onClick={() => onBuySeed(crop.id, 5)}
                      >
                        买5 ({crop.seedPrice * 5}G)
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'items' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(['normal', 'organic', 'super'] as FertilizerType[]).map((ft) => {
            const cfg = FERTILIZER_CONFIG[ft];
            const owned = state.inventory.fertilizers[ft] || 0;
            return (
              <div
                key={ft}
                style={{
                  padding: 12,
                  borderRadius: 6,
                  border: '3px solid #8a5426',
                  background: '#fffaf0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    🧪 {cfg.name} <span style={{ fontSize: 12, color: '#2e7d32' }}>（已有 {owned} 包）</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#6d4c41', marginTop: 3 }}>{cfg.desc}</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="pixel-btn pixel-btn-green"
                    disabled={state.coins < cfg.price}
                    onClick={() => onBuyFertilizer(ft, 1)}
                  >
                    买1 ({cfg.price}G)
                  </button>
                  <button
                    className="pixel-btn"
                    disabled={state.coins < cfg.price * 3}
                    onClick={() => onBuyFertilizer(ft, 3)}
                  >
                    买3 ({cfg.price * 3}G)
                  </button>
                </div>
              </div>
            );
          })}

          {(['bone', 'steak', 'feast'] as DogFoodType[]).map((ft) => {
            const cfg = DOG_FOODS[ft];
            const owned = state.inventory.dogFoods[ft] || 0;
            return (
              <div
                key={ft}
                style={{
                  padding: 12,
                  borderRadius: 6,
                  border: '3px solid #8a5426',
                  background: '#fffaf0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    {cfg.icon} {cfg.name}{' '}
                    <span style={{ fontSize: 12, color: '#2e7d32' }}>（已有 {owned} 份）</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#6d4c41', marginTop: 3 }}>{cfg.desc}</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="pixel-btn pixel-btn-green"
                    disabled={state.coins < cfg.price}
                    onClick={() => onBuyDogFood(ft, 1)}
                  >
                    买1 ({cfg.price}G)
                  </button>
                  <button
                    className="pixel-btn"
                    disabled={state.coins < cfg.price * 3}
                    onClick={() => onBuyDogFood(ft, 3)}
                  >
                    买3 ({cfg.price * 3}G)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'decor' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h4 style={{ margin: '0 0 8px', color: '#4a2c16' }}>
              🎨 农舍外观配色（随农舍等级 Lv.{state.manor.houseLevel} 同步呈现！）
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {(['classic', 'windmill', 'pumpkin'] as HouseStyle[]).map((style) => {
                const cfg = HOUSE_STYLES[style];
                const unlocked = state.decorations.unlockedHouses.includes(style);
                const equipped = state.decorations.houseStyle === style;
                return (
                  <div
                    key={style}
                    style={{
                      padding: 10,
                      borderRadius: 6,
                      border: equipped ? '3px solid #48a82e' : '3px solid #8a5426',
                      background: '#fffaf0',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <HouseSprite style={style} level={state.manor.houseLevel} size={92} />
                    <div style={{ fontWeight: 800, fontSize: 13 }}>{cfg.name}</div>
                    <div style={{ fontSize: 11, color: '#795548', minHeight: 30 }}>{cfg.desc}</div>
                    <button
                      className={`pixel-btn ${equipped ? 'pixel-btn-active' : 'pixel-btn-green'}`}
                      disabled={!unlocked && state.coins < cfg.price}
                      onClick={() => onBuyOrEquipHouse(style)}
                    >
                      {equipped ? '✓ 使用中' : unlocked ? '换上' : `购买 ${cfg.price}G`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 style={{ margin: '0 0 8px', color: '#4a2c16' }}>🐶 领养看门犬种</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {(['yellow', 'corgi', 'husky'] as DogBreed[]).map((breed) => {
                const cfg = DOG_BREEDS[breed];
                const unlocked = state.decorations.unlockedDogs.includes(breed);
                const equipped = state.dog.breed === breed;
                return (
                  <div
                    key={breed}
                    style={{
                      padding: 10,
                      borderRadius: 6,
                      border: equipped ? '3px solid #48a82e' : '3px solid #8a5426',
                      background: '#fffaf0',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <DogSprite breed={breed} size={58} dogLevel={state.dog.level} />
                    <div style={{ fontWeight: 800, fontSize: 13 }}>
                      {cfg.name}（基础抓偷 {Math.round(cfg.catchBonus * 100)}%）
                    </div>
                    <div style={{ fontSize: 11, color: '#795548', minHeight: 32 }}>{cfg.desc}</div>
                    <button
                      className={`pixel-btn ${equipped ? 'pixel-btn-active' : 'pixel-btn-green'}`}
                      disabled={!unlocked && state.coins < cfg.price}
                      onClick={() => onBuyOrEquipDog(breed)}
                    >
                      {equipped ? '✓ 看家中' : unlocked ? '换它看家' : `领养 ${cfg.price}G`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </ModalFrame>
  );
};

// ==========================================
// 仓库弹窗（应用庄园农舍/石灯卖价溢价！）
// ==========================================

export const BarnModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onSellFruit: (cropId: string, qty: number) => void;
  onSellAllUnlocked: () => void;
  onToggleLockFruit: (cropId: string) => void;
}> = ({ state, onClose, onSellFruit, onSellAllUnlocked, onToggleLockFruit }) => {
  const bonuses = getManorBonuses(state, state.activeZoneId);
  const fruitEntries = Object.entries(state.inventory.fruits).filter(([, qty]) => qty > 0);
  const getUnitPrice = (cropId: string) =>
    Math.round((CROP_MAP[cropId]?.sellPrice || 0) * bonuses.sellMult);

  const totalSellableValue = fruitEntries.reduce((sum, [id, qty]) => {
    if (state.inventory.lockedFruits[id]) return sum;
    return sum + getUnitPrice(id) * qty;
  }, 0);

  return (
    <ModalFrame title="🧺 我的丰收仓库" onClose={onClose} width={660}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
          padding: '8px 12px',
          borderRadius: 6,
          background: '#fff3cd',
          border: '2px solid #8a5426',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700 }}>
          可一键出售总价值：
          <span style={{ color: '#d48806', fontSize: 16 }}>💰 {totalSellableValue} 金币</span>
          {bonuses.sellMult > 1 && (
            <span style={{ marginLeft: 8, fontSize: 11, color: '#2e7d32' }}>
              （含庄园卖价 +{Math.round((bonuses.sellMult - 1) * 100)}%）
            </span>
          )}
        </div>
        <button
          className="pixel-btn pixel-btn-green"
          disabled={totalSellableValue <= 0}
          onClick={onSellAllUnlocked}
        >
          💰 一键全部卖出
        </button>
      </div>

      {fruitEntries.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '36px 0', color: '#8d6e63', fontSize: 14 }}>
          仓库里暂时还没有果实，快去田里收菜或去邻居家顺两根吧！
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 10 }}>
          {fruitEntries.map(([cropId, qty]) => {
            const crop = CROP_MAP[cropId];
            if (!crop) return null;
            const unitPrice = getUnitPrice(cropId);
            const locked = Boolean(state.inventory.lockedFruits[cropId]);
            return (
              <div
                key={cropId}
                style={{
                  padding: 10,
                  borderRadius: 6,
                  border: '3px solid #8a5426',
                  background: '#fffaf0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <CropIcon cropId={cropId} size={42} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>
                    {crop.name} × {qty}
                  </div>
                  <div style={{ fontSize: 11, color: '#6d4c41' }}>
                    单价 {unitPrice}G ｜ 共 {unitPrice * qty}G
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <button
                      className="pixel-btn"
                      style={{ padding: '2px 7px', fontSize: 11 }}
                      onClick={() => onToggleLockFruit(cropId)}
                    >
                      {locked ? '🔒 已锁定' : '🔓 锁定'}
                    </button>
                    <button
                      className="pixel-btn pixel-btn-green"
                      style={{ padding: '2px 8px', fontSize: 11 }}
                      disabled={locked}
                      onClick={() => onSellFruit(cropId, qty)}
                    >
                      全卖 ({unitPrice * qty}G)
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalFrame>
  );
};

// ==========================================
// 农场动态日志弹窗
// ==========================================

export const LogModal: React.FC<{
  state: GameState;
  onClose: () => void;
}> = ({ state, onClose }) => (
  <ModalFrame title="📜 农场动态留言板" onClose={onClose} width={600}>
    {state.logs.length === 0 ? (
      <div style={{ textAlign: 'center', padding: 30, color: '#8d6e63' }}>暂无动态</div>
    ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {state.logs.map((log) => (
          <div
            key={log.id}
            style={{
              padding: '8px 10px',
              borderRadius: 6,
              border: '2px solid #c9a46c',
              background: '#fffaf0',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              fontSize: 13,
            }}
          >
            <span style={{ fontSize: 17 }}>{log.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ color: '#3a200e', lineHeight: 1.45 }}>{log.text}</div>
              <div style={{ fontSize: 11, color: '#9c7c58', marginTop: 2 }}>
                {new Date(log.timestamp).toLocaleString()}
              </div>
            </div>
          </div>
        ))}
      </div>
    )}
  </ModalFrame>
);

// ==========================================
// 图鉴 & 存档设置弹窗
// ==========================================

export const AlmanacModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onRenameFarm: (name: string) => void;
  onImportSave: (json: string) => void;
  onResetGame: () => void;
}> = ({ state, onClose, onRenameFarm, onImportSave, onResetGame }) => {
  const [farmNameInput, setFarmNameInput] = useState(state.farmName);
  const [importText, setImportText] = useState('');
  const [copied, setCopied] = useState(false);

  const exportSave = () => {
    const str = JSON.stringify(state);
    navigator.clipboard?.writeText(str).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <ModalFrame title="📖 作物图鉴与农场设置" onClose={onClose} width={680}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 8,
          marginBottom: 14,
        }}
      >
        {[
          ['🌾 累计收获', `${state.stats.totalHarvested}`],
          ['💰 累计收入', `${state.stats.totalEarned}G`],
          ['🖐️ 偷菜战绩', `${state.stats.totalStolenFromNeighbors}`],
          ['🥚 拾土鸡蛋', `${state.stats.totalEggsCollected || 0}`],
          ['🐶 抓贼/寻宝', `${state.dog.caughtCount}/${state.dog.treasureCount || 0}`],
        ].map(([label, val]) => (
          <div
            key={label}
            style={{
              padding: 8,
              borderRadius: 6,
              background: '#fffaf0',
              border: '2px solid #8a5426',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 11, color: '#795548' }}>{label}</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#3a200e', marginTop: 2 }}>{val}</div>
          </div>
        ))}
      </div>

      <h4 style={{ margin: '0 0 8px', color: '#4a2c16' }}>
        🌱 复古作物图鉴（{state.stats.discoveredCrops.length} / {CROPS.length}）
      </h4>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 8,
          marginBottom: 18,
        }}
      >
        {CROPS.map((crop) => {
          const found = state.stats.discoveredCrops.includes(crop.id);
          return (
            <div
              key={crop.id}
              style={{
                padding: 8,
                borderRadius: 6,
                border: '2px solid #8a5426',
                background: found ? '#fffaf0' : '#dfd2b5',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <div style={{ filter: found ? 'none' : 'brightness(0.15) opacity(0.5)' }}>
                <CropIcon cropId={crop.id} size={36} />
              </div>
              <div style={{ fontSize: 12, fontWeight: 700 }}>{found ? crop.name : '???'}</div>
              <div style={{ fontSize: 10, color: '#795548' }}>{crop.growMinutes}分钟</div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          padding: 12,
          borderRadius: 6,
          background: '#fffaf0',
          border: '2px solid #8a5426',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>农场名称：</span>
          <input
            value={farmNameInput}
            onChange={(e) => setFarmNameInput(e.target.value)}
            maxLength={16}
            style={{
              padding: '4px 8px',
              border: '2px solid #8a5426',
              borderRadius: 4,
              fontSize: 13,
              background: '#fff',
            }}
          />
          <button
            className="pixel-btn pixel-btn-green"
            onClick={() => onRenameFarm(farmNameInput.trim() || '阳光像素小农庄')}
          >
            保存名字
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="pixel-btn pixel-btn-blue" onClick={exportSave}>
            {copied ? '✅ 已复制存档 JSON！' : '📤 复制导出存档'}
          </button>
          <button
            className="pixel-btn pixel-btn-red"
            onClick={() => {
              if (window.confirm('确定要清空存档、重新开始新农场吗？')) {
                onResetGame();
              }
            }}
          >
            🔄 重置农场
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="粘贴存档 JSON 字符串可恢复进度..."
            style={{
              flex: 1,
              padding: '4px 8px',
              border: '2px solid #8a5426',
              borderRadius: 4,
              fontSize: 12,
            }}
          />
          <button
            className="pixel-btn"
            disabled={!importText.trim()}
            onClick={() => {
              onImportSave(importText.trim());
              setImportText('');
            }}
          >
            📥 导入存档
          </button>
        </div>
      </div>
    </ModalFrame>
  );
};
