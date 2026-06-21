import React from 'react';
import { useArtistMomentumHistory } from '../../hooks/useWindowScoring';

interface MomentumSparklineProps {
  artistId: string;
}

const WIDTH = 48;
const HEIGHT = 16;
const PADDING = 2;

const MomentumSparkline: React.FC<MomentumSparklineProps> = ({ artistId }) => {
  const { data: rawMomentum } = useArtistMomentumHistory(artistId);

  // API returns { artist_id, windows: [...] } — extract the array
  const momentum = Array.isArray(rawMomentum) ? rawMomentum : (rawMomentum as any)?.windows;

  if (!momentum || momentum.length < 3) return null;

  const scores = momentum.map((p: any) => p.composite_score);
  const min = Math.min(...scores);
  const max = Math.max(...scores);
  const range = max - min || 1;

  const points = scores
    .map((score, i) => {
      const x = (i / (scores.length - 1)) * WIDTH;
      const y = HEIGHT - PADDING - ((score - min) / range) * (HEIGHT - PADDING * 2);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      <polyline
        points={points}
        fill="none"
        stroke="rgba(0,229,255,0.6)"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default MomentumSparkline;
