// LabelHead Market Page Design System
// Locked CSS values per design spec

// Typography classes
export const marketSectionLabelClass = 'text-[11px] font-[600] uppercase tracking-[0.1em] text-[#888888]';
export const marketMetaClass = 'text-[10px] font-[600] uppercase tracking-[0.08em] text-[#888888]';
export const marketMonoClass = 'font-[600] tabular-nums';

// Hover/glow interaction tiers
export const marketGlowTier1Class =
  'transition-all duration-300 hover:-translate-y-[1px] hover:brightness-[1.02] hover:shadow-[0_10px_28px_rgba(0,229,255,0.045)]';
export const marketGlowTier2Class =
  'transition-all duration-300 hover:-translate-y-[2px] hover:brightness-[1.03] hover:shadow-[0_14px_40px_rgba(0,229,255,0.08)]';
export const marketGlowTier3Class =
  'transition-all duration-300 hover:-translate-y-[1px] hover:brightness-[1.04] hover:shadow-[0_12px_28px_rgba(0,229,255,0.1)]';

// Module container styles (using 0.5px borders)
export const marketModuleClass = `rounded-[22px] bg-[#141414] ${marketGlowTier1Class}`;
export const marketSubtleModuleClass = `rounded-[18px] bg-[#111111] ${marketGlowTier1Class}`;

// 0.5px border style helper (CSS doesn't support 0.5px directly, use box-shadow trick)
export const subtleBorderStyle = (color = '#222222') => ({
  boxShadow: `inset 0 0 0 0.5px ${color}`,
});

// Standard border colors
export const BORDER_COLORS = {
  default: '#222222',
  subtle: '#1A1A1A',
  hover: '#2A2A2A',
  cyan: 'rgba(0,229,255,0.18)',
  cyanStrong: 'rgba(0,229,255,0.28)',
  gold: 'rgba(250,199,117,0.18)',
  goldStrong: 'rgba(250,199,117,0.28)',
  emerald: 'rgba(29,158,117,0.18)',
  red: 'rgba(255,77,77,0.2)',
};

// Hex to RGBA converter
export const hexToRgba = (hex: string, alpha: number) => {
  const normalized = hex.replace('#', '');
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// Staff avatar style with 0.5px border effect
export const staffAvatarStyle = (color: string) => ({
  background: hexToRgba(color, 0.1),
  boxShadow: `inset 0 0 0 0.5px ${hexToRgba(color, 0.26)}`,
});

// Staff section border style
export const staffSectionBorderStyle = (color: string) => ({
  boxShadow: `inset 0 0 0 0.5px ${hexToRgba(color, 0.18)}`,
});

// Card border style with 0.5px borders
export const cardBorderStyle = (borderColor: string) => ({
  boxShadow: `inset 0 0 0 0.5px ${borderColor}`,
});

// Hero card gradient (left dark for text, right shows image)
export const heroGradientOverlay = 'bg-[linear-gradient(90deg,rgba(13,13,13,0.96)_0%,rgba(13,13,13,0.88)_33%,rgba(13,13,13,0.42)_68%,rgba(13,13,13,0.08)_100%)]';
export const heroBottomGradient = 'bg-[linear-gradient(180deg,rgba(20,20,20,0)_0%,rgba(20,20,20,0.08)_58%,rgba(20,20,20,0.72)_100%)]';

// Scout card gradient (bottom up for text overlay)
export const scoutGradientOverlay = 'bg-[linear-gradient(180deg,rgba(13,13,13,0.06)_0%,rgba(13,13,13,0.18)_42%,rgba(13,13,13,0.94)_100%)]';

// Frosted glass badge style
export const frostedBadgeStyle = {
  background: 'rgba(13,13,13,0.7)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
};

// Card dimensions (locked values)
export const CARD_DIMENSIONS = {
  hero: {
    height: 340, // px — tall enough to show artist photos properly
    momentumFontSize: 44, // px
    borderRadius: 24, // px
  },
  scout: {
    height: 270, // px
    borderRadius: 22, // px
  },
  wide: {
    height: 130, // px
    borderRadius: 18, // px
  },
};

// Status badge styles
export const STATUS_BADGE_STYLES = {
  drafted: {
    background: 'rgba(0,229,255,0.08)',
    border: 'rgba(0,229,255,0.18)',
    color: '#00E5FF',
  },
  conflict: {
    background: 'rgba(250,199,117,0.12)',
    border: 'rgba(250,199,117,0.28)',
    color: '#FAC775',
  },
  crowded: {
    background: 'rgba(255,77,77,0.12)',
    border: 'rgba(255,77,77,0.2)',
    color: '#FF4D4D',
  },
  emerging: {
    background: 'rgba(0,229,255,0.1)',
    border: 'rgba(0,229,255,0.18)',
    color: '#00E5FF',
  },
};
