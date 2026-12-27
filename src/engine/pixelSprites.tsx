// 2009 经典 QQ 农场 · 1:1 原版 Flash 写实颗粒厚涂精灵引擎
// 零粗黑卡通描边，全面对齐 2009 原版 QQ 农场视觉质感

import React from 'react';
import { DogBreed, FarmerAvatarStyle, HouseStyle, SoilTier } from '../types';

function ArtImg({
  src,
  alt,
  size,
  className = '',
  style,
}: {
  src: string;
  alt: string;
  size: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={className}
      style={{
        width: size,
        height: 'auto',
        display: 'block',
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
}

// ==========================================
// 1. 2009 经典 QQ 农场作物精灵（细嫩幼苗 + 复古写实颗粒成熟原画）
// ==========================================

export function CropSprite({
  cropId,
  stageIndex,
  totalStages,
  withered,
  size = 58,
  className = '',
}: {
  cropId: string;
  stageIndex: number;
  totalStages: number;
  withered?: boolean;
  size?: number;
  className?: string;
}) {
  if (withered) {
    return (
      <ArtImg
        src="/assets/qq09_crop_withered.png"
        alt="枯萎"
        size={Math.round(size * 0.88)}
        className={className}
        style={{ filter: 'drop-shadow(0 2px 2px rgba(40,20,6,0.35))' }}
      />
    );
  }

  // 成熟期：2009 柔和写实颗粒成熟作物
  if (stageIndex >= totalStages - 1) {
    return (
      <ArtImg
        src={`/assets/qq09_crop_${cropId}.png`}
        alt={cropId}
        size={size}
        className={className}
        style={{ filter: 'drop-shadow(0 3px 2px rgba(36,16,6,0.38))' }}
      />
    );
  }

  // 阶段 0：小种子土窝
  if (stageIndex === 0) {
    return (
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.36)}
        viewBox="0 0 44 28"
        className={className}
        style={{ display: 'block' }}
      >
        <ellipse cx="22" cy="19" rx="14" ry="6" fill="rgba(48, 22, 8, 0.55)" />
        <ellipse cx="17" cy="17" rx="3.2" ry="2.2" fill="#e8d094" />
        <ellipse cx="25" cy="15.5" rx="3.2" ry="2.2" fill="#dfc27a" />
        <ellipse cx="22" cy="20" rx="2.8" ry="2" fill="#d4b36a" />
      </svg>
    );
  }

  // 阶段 1 & 2：经典 2009 细嫩三叶绿芽（1:1 复刻原版截图里的初生小苗！）
  if (stageIndex === 1 || (totalStages >= 5 && stageIndex === 2)) {
    const sproutSize = stageIndex === 1 ? Math.round(size * 0.54) : Math.round(size * 0.68);
    return (
      <ArtImg
        src="/assets/qq09_crop_sprout.png"
        alt="发芽幼苗"
        size={sproutSize}
        className={className}
        style={{ filter: 'drop-shadow(0 2px 2px rgba(36,16,6,0.32))' }}
      />
    );
  }

  // 中后期成长期：茂盛枝叶 + 淡淡花蕾
  const ratio = stageIndex / Math.max(1, totalStages - 2);
  const scaleSize = Math.round(size * (0.64 + ratio * 0.24));
  const isFlowering = totalStages >= 6 && stageIndex === totalStages - 2;

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <ArtImg
        src="/assets/qq09_crop_growing.png"
        alt="生长期"
        size={scaleSize}
        className={className}
        style={{ filter: 'drop-shadow(0 3px 2px rgba(36,16,6,0.34))' }}
      />
      {isFlowering && (
        <span
          style={{
            position: 'absolute',
            top: 0,
            right: 4,
            width: 9,
            height: 9,
            borderRadius: '50%',
            background:
              cropId === 'rose' || cropId === 'strawberry'
                ? 'radial-gradient(circle, #fff0f6 20%, #f783ac 100%)'
                : 'radial-gradient(circle, #fffbe6 20%, #fadb14 100%)',
            boxShadow: '8px 5px 0 -1px rgba(255,250,210,0.9), 0 1px 2px rgba(40,20,6,0.4)',
          }}
        />
      )}
    </div>
  );
}

/** 商店、仓库、图鉴与飞入动画果实图标 */
export function CropIcon({ cropId, size = 38 }: { cropId: string; size?: number }) {
  return (
    <ArtImg
      src={`/assets/qq09_crop_${cropId}.png`}
      alt={cropId}
      size={size}
      style={{
        height: size,
        objectFit: 'contain',
        filter: 'drop-shadow(0 2px 2px rgba(45,24,10,0.24))',
      }}
    />
  );
}

// ==========================================
// 2. 2009 柔和写实农田照料标识（杂草 / 菜虫 / 干旱水滴）
// ==========================================

export function WeedSprite({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ display: 'block', filter: 'drop-shadow(0 1px 2px rgba(24,48,10,0.45))' }}>
      <path d="M16 29 Q9 20 6 11 Q13 15 16 24 Z" fill="#5da61d" />
      <path d="M16 29 Q24 20 27 11 Q19 15 16 24 Z" fill="#468514" />
      <path d="M16 29 Q14 14 16 5 Q20 14 16 29 Z" fill="#85cc2e" />
    </svg>
  );
}

export function BugSprite({ size = 25 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 28" style={{ display: 'block', filter: 'drop-shadow(0 1px 2px rgba(32,50,12,0.45))' }}>
      <circle cx="28" cy="18" r="4.5" fill="#73b82e" />
      <circle cx="22" cy="16.5" r="5.2" fill="#8cd43c" />
      <circle cx="15.5" cy="16" r="5.8" fill="#a8e354" />
      <circle cx="10" cy="14.5" r="5.6" fill="#7ec234" />
      <circle cx="8" cy="13.5" r="1.4" fill="#ffffff" />
      <circle cx="7.7" cy="13.5" r="0.8" fill="#1d2b0c" />
    </svg>
  );
}

export function DryDropSprite({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 32" style={{ display: 'block', filter: 'drop-shadow(0 1px 2px rgba(10,50,95,0.4))' }}>
      <defs>
        <linearGradient id="qq09Drop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8ce0ff" />
          <stop offset="100%" stopColor="#1b8ee6" />
        </linearGradient>
      </defs>
      <path d="M14 3 C14 3 5 15 5 21 C5 26 9 29.5 14 29.5 C19 29.5 23 26 23 21 C23 15 14 3 14 3 Z" fill="url(#qq09Drop)" />
      <ellipse cx="10.5" cy="19" rx="2.2" ry="3.8" fill="rgba(255,255,255,0.75)" />
    </svg>
  );
}

// ==========================================
// 3. 2009 原版质朴小木屋 & 升级庄园住宅
// ==========================================

export function HouseSprite({
  style,
  size = 194,
  level = 1,
}: {
  style: HouseStyle;
  size?: number;
  level?: number;
}) {
  const src =
    style === 'pumpkin'
      ? '/assets/qq09_house_pumpkin.png'
      : level >= 4
      ? '/assets/qq09_house_lv5.png'
      : level >= 2
      ? '/assets/qq09_house_lv3.png'
      : '/assets/qq09_house_lv1.png';

  const filter =
    style === 'windmill'
      ? 'hue-rotate(196deg) saturate(0.88) drop-shadow(0 6px 5px rgba(34,58,16,0.28))'
      : 'drop-shadow(0 6px 5px rgba(34,58,16,0.28))';

  const scaledSize =
    style === 'pumpkin'
      ? Math.round(size * 0.96)
      : level >= 4
      ? Math.round(size * 1.12)
      : level >= 2
      ? Math.round(size * 1.04)
      : size;

  return <ArtImg src={src} alt="农舍" size={scaledSize} style={{ filter }} />;
}

// ==========================================
// 4. 2009 原版写实牧羊犬 / 柯基 / 哈士奇 & 灰顶小狗窝
// ==========================================

export function DogSprite({
  breed,
  size = 108,
  sleeping = false,
  dogLevel = 1,
}: {
  breed: DogBreed;
  size?: number;
  sleeping?: boolean;
  dogLevel?: number;
}) {
  const src =
    breed === 'corgi'
      ? '/assets/qq09_dog_corgi.png'
      : breed === 'husky'
      ? '/assets/qq09_dog_husky.png'
      : '/assets/qq09_dog_collie.png';

  const sleepFilter = sleeping ? 'brightness(0.86) saturate(0.75)' : '';
  const combined = `${sleepFilter} drop-shadow(0 4px 3px rgba(36,62,14,0.34))`.trim();

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <ArtImg src={src} alt="看门狗" size={size} style={{ filter: combined }} />
      {dogLevel >= 5 && (
        <span
          style={{
            position: 'absolute',
            right: '14%',
            top: -4,
            fontSize: 12,
            filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.45))',
          }}
        >
          👑
        </span>
      )}
    </div>
  );
}

export function DogHouseSprite({ size = 132 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq09_doghouse.png"
      alt="狗窝与食盆"
      size={size}
      style={{ filter: 'drop-shadow(0 3px 3px rgba(34,58,14,0.22))' }}
    />
  );
}

// ==========================================
// 5. 2009 QQ 秀风格农场主人物立绘
// ==========================================

export function FarmerAvatarSprite({
  avatarStyle,
  height = 148,
}: {
  avatarStyle: FarmerAvatarStyle;
  height?: number;
}) {
  if (avatarStyle === 'hidden') return null;
  const src = avatarStyle === 'summer' ? '/assets/qq09_farmer_summer.png' : '/assets/qq09_farmer_male.png';
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 2,
          transform: 'translateX(-50%)',
          width: 44,
          height: 11,
          borderRadius: '50%',
          background: 'rgba(32, 60, 12, 0.34)',
          filter: 'blur(2px)',
        }}
      />
      <img
        src={src}
        alt="农场主"
        draggable={false}
        style={{
          height,
          width: 'auto',
          display: 'block',
          pointerEvents: 'none',
          filter: 'drop-shadow(0 2px 3px rgba(24,42,10,0.28))',
        }}
      />
    </div>
  );
}

// ==========================================
// 6. 2009 原版鹅卵石蓝水鱼塘、木质签名牌、庄园摆件
// ==========================================

export function PondSprite({ size = 408 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq09_pond.png"
      alt="鹅卵石蓝水鱼塘"
      size={size}
      style={{ filter: 'drop-shadow(0 3px 4px rgba(30,58,14,0.26))' }}
    />
  );
}

export function SignboardSprite({ size = 136 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq09_signboard.png"
      alt="木质公告牌"
      size={size}
      style={{ filter: 'drop-shadow(0 4px 3px rgba(32,58,14,0.28))' }}
    />
  );
}

export function WellSprite({ size = 70 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq09_fac_well.png"
      alt="复古水井"
      size={size}
      style={{ filter: 'drop-shadow(0 4px 3px rgba(36,60,14,0.28))' }}
    />
  );
}

export function ChickenCoopSprite({ size = 114 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq09_fac_coop.png"
      alt="散养鸡舍"
      size={size}
      style={{ filter: 'drop-shadow(0 4px 3px rgba(36,60,14,0.28))' }}
    />
  );
}

export function BeehiveSprite({ size = 66 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq09_fac_beehive.png"
      alt="阳光蜜蜂箱"
      size={size}
      style={{ filter: 'drop-shadow(0 3px 3px rgba(36,60,14,0.26))' }}
    />
  );
}

export function FlowerArchSprite({ size = 86 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq09_fac_arch.png"
      alt="鲜花木拱门"
      size={size}
      style={{ filter: 'drop-shadow(0 3px 3px rgba(36,60,14,0.26))' }}
    />
  );
}

export function LanternSprite({ size = 44, lit = false }: { size?: number; lit?: boolean }) {
  return (
    <ArtImg
      src="/assets/qq09_fac_lantern.png"
      alt="祈福石灯"
      size={size}
      style={{
        filter: lit
          ? 'brightness(1.12) drop-shadow(0 0 10px rgba(255,213,79,0.92))'
          : 'drop-shadow(0 3px 2px rgba(36,60,14,0.28))',
      }}
    />
  );
}

export function ScarecrowSprite({ size = 56 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq09_scarecrow.png"
      alt="稻草人"
      size={size}
      style={{ filter: 'drop-shadow(0 3px 3px rgba(36,60,14,0.28))' }}
    />
  );
}

// ==========================================
// 7. 2009 原版 1:1 紧密拼合枕状湿润泥土块 & 未开垦草垄块
// ==========================================

export function SoilTileSprite({
  soil,
  unlocked = true,
  hasDry,
  isHovered,
  isMature,
}: {
  soil: SoilTier;
  unlocked?: boolean;
  hasDry: boolean;
  isHovered: boolean;
  isMature: boolean;
}) {
  const filters: string[] = [];
  if (unlocked && hasDry) filters.push('brightness(1.22) saturate(0.62) contrast(0.92)');
  if (isHovered) filters.push('brightness(1.12) drop-shadow(0 0 5px rgba(255, 248, 175, 0.9))');
  else if (isMature) filters.push('brightness(1.04) drop-shadow(0 0 4px rgba(255, 224, 110, 0.7))');

  const src = unlocked ? `/assets/qq09_soil_${soil}.png` : '/assets/qq09_soil_grass.png';

  return (
    <img
      src={src}
      alt={unlocked ? soil : 'grass'}
      draggable={false}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: 132,
        height: 74,
        transform: 'translate(-50%, -53%)',
        pointerEvents: 'none',
        filter: filters.join(' ') || 'none',
        transition: 'filter 0.12s ease',
      }}
    />
  );
}

export function getSoilColors(soil: SoilTier, hasDry: boolean) {
  if (soil === 'red') {
    return { top: hasDry ? '#b86c4d' : '#803016', furrow: '#4a1809', border: '#3d1508', highlight: '#a64c26', speck: '#e0d2ba' };
  }
  if (soil === 'black') {
    return { top: hasDry ? '#6b635c' : '#443c36', furrow: '#24201d', border: '#1d1917', highlight: '#695f56', speck: '#d4cfc8' };
  }
  if (soil === 'gold') {
    return { top: hasDry ? '#dbb860' : '#c48d1c', furrow: '#7a510a', border: '#5c3c06', highlight: '#ebbd44', speck: '#fff2c2' };
  }
  return { top: hasDry ? '#ba8f5c' : '#945628', furrow: '#572e12', border: '#47250e', highlight: '#bc7840', speck: '#e3d5bd' };
}
