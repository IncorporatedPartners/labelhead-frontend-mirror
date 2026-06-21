// ─────────────────────────────────────────────────────────────────────────────
// Call Record → shareable image (client-side, dependency-free).
//
// The Call Record is LabelHead's organic distribution unit — it travels into feeds
// without us, so the exported image carries the brand at full strength. We render
// with the Canvas 2D API (not a DOM-rasteriser dependency) so we get pixel-exact,
// font-loaded output and a real PNG Blob for download or the Web Share API.
//
// The exported card uses the North Star v3.2 canon surface (#0A0A0A / #F2F0EB /
// #00E5FF, gold for sovereign calls) deliberately: this object represents the brand
// off-platform, where the in-app token system isn't present.
// ─────────────────────────────────────────────────────────────────────────────

import type { ShareCardPayload, TrajectoryPoint } from '../types/competition';

// Portrait, sized for feed/story sharing (4:5). Rendered at 2× for crispness.
const W = 1080;
const H = 1350;
const PAD = 88;

const COLORS = {
  bg: '#0A0A0A',
  panel: '#121212',
  text: '#F2F0EB',
  muted: '#8F8F8F',
  graphite: '#3D3C3A',
  cyan: '#00E5FF',
  gold: '#C8A96A',
  positive: '#00C48C',
};

const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';
const pct = (n: number) => `${Math.round(n * 100)}%`;
/** Null-safe: "—" for null (redraft picks carry null momentum, §2.4) — never 0 in the export. */
const fixed1 = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(1));

/** Ensure brand fonts are loaded so canvas text doesn't fall back mid-render. */
async function ensureFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      (document as Document).fonts.load('700 84px Inter'),
      (document as Document).fonts.load('600 28px Inter'),
      (document as Document).fonts.load('400 28px Inter'),
      (document as Document).fonts.ready,
    ]);
  } catch {
    /* fall back to system sans — acceptable degradation */
  }
}

/** Largest font size (≤ max) at which `text` fits `maxWidth`. Never truncates. */
function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  max: number,
  min: number,
  weight: number,
): number {
  let size = max;
  while (size > min) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

function drawTrajectory(
  ctx: CanvasRenderingContext2D,
  points: TrajectoryPoint[],
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
) {
  if (points.length < 2) return;
  const n = points.length;
  const xAt = (i: number) => x + (i / (n - 1)) * w;

  // Null-tolerant: ownership is permanently null for pre-capture cycles (§2.4). Draw
  // a series only across its non-null points; never produce NaN or a broken line.
  const line = (
    pairs: Array<[number, number]>,
    color: string,
    width: number,
    dash: number[],
  ) => {
    if (pairs.length < 2) return;
    const vals = pairs.map(([, v]) => v);
    const min = Math.min(...vals);
    const span = Math.max(...vals) - min || 1;
    const yAt = (v: number) => y + h - ((v - min) / span) * h;
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    pairs.forEach(([i, v], k) => (k === 0 ? ctx.moveTo(xAt(i), yAt(v)) : ctx.lineTo(xAt(i), yAt(v))));
    ctx.stroke();
    // End dot at the last drawn point
    const [li, lv] = pairs[pairs.length - 1];
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(xAt(li), yAt(lv), width + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Momentum (muted, dashed) behind; ownership (accent, solid, non-null only) in front.
  line(points.map((p, i) => [i, p.momentum] as [number, number]), COLORS.graphite, 4, [8, 8]);
  line(
    points
      .map((p, i) => [i, p.ownership] as [number, number | null])
      .filter((pair): pair is [number, number] => pair[1] !== null),
    accent,
    6,
    [],
  );
}

/** Draw the full Call Record onto a fresh canvas. */
export async function renderCallRecordCanvas(
  card: ShareCardPayload,
  trajectory: TrajectoryPoint[],
): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  const accent = card.accent === 'sovereign' ? COLORS.gold : COLORS.cyan;

  // Background
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);

  // Top meta row
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.muted;
  ctx.font = `600 24px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(card.imprintName.toUpperCase(), PAD, PAD + 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.graphite;
  ctx.fillText('EST. FOUNDING SEASON 2026', W - PAD, PAD + 10);

  // Accent hairline
  ctx.fillStyle = accent;
  ctx.fillRect(PAD, PAD + 34, 64, 4);

  // Eyebrow
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText('THE CALL', PAD, PAD + 118);

  // Artist name (never truncated — shrink to fit, wrap to two lines if needed)
  const maxW = W - PAD * 2;
  let nameSize = fitFontSize(ctx, card.artistName, maxW, 96, 52, 700);
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 ${nameSize}px ${FONT}`;
  let nameY = PAD + 210;
  if (ctx.measureText(card.artistName).width > maxW) {
    // two-line wrap on last space
    const words = card.artistName.split(' ');
    let l1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
    let l2 = words.slice(Math.ceil(words.length / 2)).join(' ');
    nameSize = Math.min(nameSize, 72);
    ctx.font = `700 ${nameSize}px ${FONT}`;
    ctx.fillText(l1, PAD, nameY);
    ctx.fillText(l2, PAD, nameY + nameSize + 6);
    nameY += nameSize + 6;
  } else {
    ctx.fillText(card.artistName, PAD, nameY);
  }

  // Headline
  ctx.fillStyle = COLORS.muted;
  const headSize = fitFontSize(ctx, card.headline, maxW, 30, 22, 500);
  ctx.font = `500 ${headSize}px ${FONT}`;
  ctx.fillText(card.headline, PAD, nameY + 64);

  // Trajectory block
  const chartY = nameY + 120;
  const chartH = 300;
  ctx.strokeStyle = COLORS.graphite;
  ctx.lineWidth = 1;
  ctx.strokeRect(PAD, chartY, maxW, chartH);
  // chart labels
  ctx.fillStyle = COLORS.muted;
  ctx.font = `600 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.fillText('OWNERSHIP', PAD + 16, chartY + 30);
  ctx.fillStyle = COLORS.graphite;
  ctx.fillText('MOMENTUM', PAD + 180, chartY + 30);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(`CYCLE ${card.cycleAtPick} → NOW`, W - PAD - 16, chartY + 30);
  drawTrajectory(ctx, trajectory, PAD + 24, chartY + 56, maxW - 48, chartH - 96, accent);

  // Stat grid (3 columns)
  const gridY = chartY + chartH + 70;
  const colW = maxW / 3;
  const stat = (
    i: number,
    label: string,
    value: string,
    valueColor: string,
  ) => {
    const cx = PAD + colW * i + 4;
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.muted;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText(label, cx, gridY);
    ctx.fillStyle = valueColor;
    ctx.font = `700 46px ${FONT}`;
    ctx.fillText(value, cx, gridY + 56);
  };
  stat(0, 'OWNERSHIP AT PICK', `${pct(card.ownershipAtPick)} → ${pct(card.ownershipCurrent)}`, COLORS.text);
  stat(1, 'A&R ALPHA CAPTURED', `${card.alphaCaptured.toFixed(2)}×`, accent);
  stat(2, 'MOMENTUM', `${fixed1(card.momentumAtPick)} → ${fixed1(card.momentumCurrent)}`, COLORS.text);

  // Footer wordmark + tagline
  ctx.fillStyle = COLORS.graphite;
  ctx.fillRect(PAD, H - PAD - 64, maxW, 1);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('LABELHEAD', PAD, H - PAD - 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.muted;
  ctx.font = `400 20px ${FONT}`;
  ctx.fillText('Momentum measures the artist. Motion measures the label.', W - PAD, H - PAD - 18);

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  );
}

/** Render + trigger a PNG download of the Call Record. */
export async function downloadCallRecord(
  card: ShareCardPayload,
  trajectory: TrajectoryPoint[],
): Promise<void> {
  const canvas = await renderCallRecordCanvas(card, trajectory);
  const blob = await canvasToBlob(canvas);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `labelhead-call-${card.artistName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Share via the Web Share API (file) where supported; resolves false if unavailable. */
export async function shareCallRecord(
  card: ShareCardPayload,
  trajectory: TrajectoryPoint[],
): Promise<boolean> {
  const canvas = await renderCallRecordCanvas(card, trajectory);
  const blob = await canvasToBlob(canvas);
  const file = new File([blob], 'labelhead-call.png', { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text: card.headline });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
