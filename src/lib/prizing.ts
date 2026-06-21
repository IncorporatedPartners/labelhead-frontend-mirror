// Flip to true ONLY when the Founding Season sponsor is contractually confirmed.
export const SPONSOR_CONFIRMED = false;

// Figures live here and ONLY here. Never hardcode a prize $ anywhere else.
export const PRIZE_FIGURES = {
  daily: 500,
  cycle: 2500,
  season: 25000,
  seasonActiveTotal: 28000,
} as const;

export const PRIZE_GATE_COPY = "Prize amount announced after sponsor confirmation.";

// Returns the figure string when confirmed, else null (caller renders mechanism + gate copy).
export function prizeFigure(key: keyof typeof PRIZE_FIGURES): string | null {
  return SPONSOR_CONFIRMED ? `$${PRIZE_FIGURES[key].toLocaleString("en-US")}` : null;
}
