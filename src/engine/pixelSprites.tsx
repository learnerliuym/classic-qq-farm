// 2009 经典 QQ 农场 · 商业原画级 Q 版手绘卡通精灵引擎
// 全部使用统一手绘水彩质感透明 PNG 贴图（高清晰抗锯齿渲染，零锯齿、零几何拼凑感）

import React from 'react';
import { DogBreed, HouseStyle, SoilTier } from '../types';

const LINE = '#5a3216';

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
// 1. 2009 经典 QQ 农场原画级作物精灵（全生长阶段 + 成熟原画）
// ==========================================

export function CropSprite({
  cropId,
  stageIndex,
  totalStages,
  withered,
  size = 66,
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
        src="/assets/qq_crop_withered.png"
        alt="枯萎"
        size={Math.round(size * 0.9)}
        className={className}
        style={{ filter: 'drop-shadow(0 3px 2px rgba(60,32,12,0.3))' }}
      />
    );
  }

  // 成熟期：直接渲染 2009 QQ 农场光泽手绘原画作物！
  if (stageIndex >= totalStages - 1) {
    return (
      <ArtImg
        src={`/assets/qq_crop_${cropId}.png`}
        alt={cropId}
        size={size}
        className={className}
        style={{ filter: 'drop-shadow(0 4px 3px rgba(60,32,12,0.34))' }}
      />
    );
  }

  // 阶段 0：柔软小土包种子
  if (stageIndex === 0) {
    return (
      <svg
        width={Math.round(size * 0.65)}
        height={Math.round(size * 0.52)}
        viewBox="0 0 48 38"
        className={className}
        style={{ display: 'block', filter: 'drop-shadow(0 2px 2px rgba(60,32,12,0.28))' }}
      >
        <g stroke={LINE} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M8 30 Q24 14 40 30 Q24 36 8 30 Z" fill="#9c6234" />
          <circle cx="18" cy="25" r="3" fill="#ffe58f" />
          <circle cx="28" cy="23" r="3" fill="#ffe58f" />
          <circle cx="24" cy="29" r="2.8" fill="#ffd666" />
        </g>
      </svg>
    );
  }

  // 阶段 1..4：同画风 2009 手绘嫩绿幼苗自然长大 + 开花点缀
  const ratio = stageIndex / Math.max(1, totalStages - 2);
  const scaleSize = Math.round(size * (0.48 + ratio * 0.44));
  const isFlowering = totalStages >= 6 && stageIndex === totalStages - 2;

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <ArtImg
        src="/assets/qq_crop_growing.png"
        alt="生长中"
        size={scaleSize}
        className={className}
        style={{ filter: 'drop-shadow(0 3px 2px rgba(60,32,12,0.28))' }}
      />
      {isFlowering && (
        <span
          style={{
            position: 'absolute',
            top: -2,
            right: 2,
            width: 11,
            height: 11,
            borderRadius: '50%',
            background: cropId === 'rose' || cropId === 'strawberry' ? '#ffadd2' : '#fff566',
            border: '2px solid #5a3216',
            boxShadow: '10px 6px 0 -1px #fffbe6',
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
      src={`/assets/qq_crop_${cropId}.png`}
      alt={cropId}
      size={size}
      style={{
        height: size,
        objectFit: 'contain',
        filter: 'drop-shadow(0 2px 2px rgba(60,32,12,0.24))',
      }}
    />
  );
}

// ==========================================
// 2. 2009 经典 Q 版农田照料图标（杂草 / 肥毛毛虫 / 亮水滴）
// ==========================================

export function WeedSprite({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ display: 'block', filter: 'drop-shadow(0 2px 1px rgba(40,60,15,0.3))' }}>
      <g stroke={LINE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M16 28 Q8 20 6 10 Q13 14 16 22 Z" fill="#52c41a" />
        <path d="M16 28 Q24 20 26 10 Q19 14 16 22 Z" fill="#389e0d" />
        <path d="M16 28 Q14 14 16 5 Q20 14 16 28 Z" fill="#95de64" />
      </g>
    </svg>
  );
}

export function BugSprite({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 28" style={{ display: 'block', filter: 'drop-shadow(0 2px 1px rgba(40,60,15,0.3))' }}>
      <g stroke={LINE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 10 L7 5 M14 9 L14 4" stroke={LINE} strokeWidth="1.8" />
        <circle cx="28" cy="18" r="5" fill="#73d13d" />
        <circle cx="22" cy="16" r="6" fill="#95de64" />
        <circle cx="15" cy="16" r="6.5" fill="#b7eb8f" />
        <circle cx="10" cy="14" r="6.5" fill="#73d13d" />
        <circle cx="8" cy="13" r="1.7" fill="#ffffff" stroke="none" />
        <circle cx="7.6" cy="13" r="0.9" fill="#222" stroke="none" />
      </g>
    </svg>
  );
}

export function DryDropSprite({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 32" style={{ display: 'block', filter: 'drop-shadow(0 2px 2px rgba(10,60,120,0.3))' }}>
      <path
        d="M14 3 C14 3 4 15 4 21 C4 26.5 8.5 30 14 30 C19.5 30 24 26.5 24 21 C24 15 14 3 14 3 Z"
        fill="#40a9ff"
        stroke="#096dd9"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <ellipse cx="10.5" cy="19" rx="2.5" ry="4" fill="#e6f7ff" />
    </svg>
  );
}

// ==========================================
// 3. 2009 经典 QQ 农场原画级 2.5D 立体农舍（4 套独立手绘原画！）
// ==========================================

export function HouseSprite({
  style,
  size = 196,
  level = 1,
}: {
  style: HouseStyle;
  size?: number;
  level?: number;
}) {
  const src =
    style === 'pumpkin'
      ? '/assets/qq_house_pumpkin.png'
      : level >= 4
      ? '/assets/qq_house_lv5.png'
      : level >= 2
      ? '/assets/qq_house_lv3.png'
      : '/assets/qq_house_lv1.png';

  const filter =
    style === 'windmill'
      ? 'hue-rotate(196deg) saturate(0.95) drop-shadow(0 7px 6px rgba(45,28,12,0.3))'
      : 'drop-shadow(0 7px 6px rgba(45,28,12,0.3))';

  const scaledSize =
    style === 'pumpkin'
      ? Math.round(size * 0.96)
      : level >= 4
      ? Math.round(size * 1.15)
      : level >= 2
      ? Math.round(size * 1.06)
      : size;

  return <ArtImg src={src} alt="农舍" size={scaledSize} style={{ filter }} />;
}

// ==========================================
// 4. 2009 经典 QQ 农场原画级看门狗与红顶狗窝
// ==========================================

export function DogSprite({
  breed,
  size = 132,
  sleeping = false,
  dogLevel = 1,
}: {
  breed: DogBreed;
  size?: number;
  sleeping?: boolean;
  dogLevel?: number;
}) {
  const breedFilter =
    breed === 'husky'
      ? 'saturate(0.32) brightness(1.04) contrast(1.06)'
      : breed === 'corgi'
      ? 'hue-rotate(-10deg) saturate(1.22) brightness(1.03)'
      : '';

  const sleepFilter = sleeping ? 'brightness(0.84) saturate(0.75)' : '';
  const combined = `${breedFilter} ${sleepFilter} drop-shadow(0 5px 4px rgba(45,28,12,0.28))`.trim();

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <ArtImg src="/assets/qq_dog_house.png" alt="看门狗" size={size} style={{ filter: combined }} />
      {dogLevel >= 5 && (
        <span
          style={{
            position: 'absolute',
            left: '14%',
            top: '28%',
            fontSize: 13,
            filter: 'drop-shadow(0 1px 1px #4a2810)',
          }}
        >
          👑
        </span>
      )}
    </div>
  );
}

export function DogHouseSprite({ size = 60 }: { size?: number }) {
  return <ArtImg src="/assets/qq_dog_house.png" alt="狗窝" size={size} />;
}

// ==========================================
// 5. 6 大 2009 经典 QQ 农场原画级庄园设施 + 稻草人
// ==========================================

export function WellSprite({ size = 86 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq_fac_well.png"
      alt="复古水井"
      size={size}
      style={{ filter: 'drop-shadow(0 5px 4px rgba(45,28,12,0.28))' }}
    />
  );
}

export function PondSprite({ size = 188 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq_fac_pond.png"
      alt="荷花小鱼塘"
      size={size}
      style={{ filter: 'drop-shadow(0 4px 3px rgba(36,68,18,0.25))' }}
    />
  );
}

export function ChickenCoopSprite({ size = 128 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq_fac_coop.png"
      alt="散养鸡舍"
      size={size}
      style={{ filter: 'drop-shadow(0 5px 4px rgba(45,28,12,0.28))' }}
    />
  );
}

export function BeehiveSprite({ size = 72 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq_fac_beehive.png"
      alt="阳光蜜蜂箱"
      size={size}
      style={{ filter: 'drop-shadow(0 4px 3px rgba(45,28,12,0.28))' }}
    />
  );
}

export function FlowerArchSprite({ size = 88 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq_fac_arch.png"
      alt="鲜花木拱门"
      size={size}
      style={{ filter: 'drop-shadow(0 4px 3px rgba(45,28,12,0.28))' }}
    />
  );
}

export function LanternSprite({ size = 48, lit = false }: { size?: number; lit?: boolean }) {
  return (
    <ArtImg
      src="/assets/qq_fac_lantern.png"
      alt="祈福石灯"
      size={size}
      style={{
        filter: lit
          ? 'brightness(1.12) drop-shadow(0 0 12px rgba(255,213,79,0.9))'
          : 'drop-shadow(0 3px 2px rgba(45,28,12,0.28))',
      }}
    />
  );
}

export function ScarecrowSprite({ size = 68 }: { size?: number }) {
  return (
    <ArtImg
      src="/assets/qq_scarecrow.png"
      alt="稻草人"
      size={size}
      style={{ filter: 'drop-shadow(0 4px 3px rgba(45,28,12,0.28))' }}
    />
  );
}

// ==========================================
// 6. 2009 经典 QQ 农场原画级 2.5D 立体波浪田垄泥土块贴图
// ==========================================

export function SoilTileSprite({
  soil,
  hasDry,
  isHovered,
  isMature,
}: {
  soil: SoilTier;
  hasDry: boolean;
  isHovered: boolean;
  isMature: boolean;
}) {
  const filters: string[] = [];
  if (hasDry) filters.push('brightness(1.16) saturate(0.72)');
  if (isHovered) filters.push('brightness(1.08) drop-shadow(0 0 6px #fff59d)');
  else if (isMature) filters.push('drop-shadow(0 0 5px rgba(255,213,79,0.85))');
  else filters.push('drop-shadow(0 4px 2px rgba(42,74,16,0.24))');

  return (
    <img
      src={`/assets/qq_soil_${soil}.png`}
      alt={soil}
      draggable={false}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: 132,
        height: 'auto',
        transform: 'translate(-50%, -47%)',
        pointerEvents: 'none',
        filter: filters.join(' '),
        transition: 'filter 0.15s ease',
      }}
    />
  );
}

export function getSoilColors(soil: SoilTier, hasDry: boolean) {
  if (soil === 'red') {
    return { top: hasDry ? '#cf836b' : '#bd523c', furrow: '#9c3b28', border: '#662416', highlight: '#e38068', speck: '#822d1c' };
  }
  if (soil === 'black') {
    return { top: hasDry ? '#786e64' : '#574e46', furrow: '#403831', border: '#2b241f', highlight: '#7d7267', speck: '#362f29' };
  }
  if (soil === 'gold') {
    return { top: hasDry ? '#e8c56b' : '#e0aa24', furrow: '#b88512', border: '#7a5506', highlight: '#fff08a', speck: '#9e6f0a' };
  }
  return { top: hasDry ? '#cfa26d' : '#a86e3b', furrow: '#8a5628', border: '#593314', highlight: '#cc9158', speck: '#75461e' };
}
