import React from 'react';
import type { RarityTier } from '../../types/legacy';
import { RARITY_DISPLAY, RARITY_COLORS } from '../../types/legacy';

interface RarityLabelProps {
  tier: RarityTier;
  className?: string;
  /** When true, renders the label in the tier's accent color instead of muted white */
  colored?: boolean;
}

export const RarityLabel: React.FC<RarityLabelProps> = ({ tier, className = '', colored = false }) => (
  <span
    className={`font-sans text-[10px] font-[600] uppercase tracking-[0.12em] ${className}`}
    style={{ color: colored ? RARITY_COLORS[tier] : 'rgba(242, 240, 235, 0.5)' }}
  >
    {RARITY_DISPLAY[tier]}
  </span>
);
