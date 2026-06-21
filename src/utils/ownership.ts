export const getOwnershipColor = (pct: number = 0) => {
  if (pct === 0) return '#00E5FF';   // unsigned — cyan opportunity
  if (pct < 5)   return '#00E5FF';   // very low — high A&R Alpha potential
  if (pct < 20)  return '#F59E0B';   // medium — amber
  if (pct < 40)  return '#F59E0B';   // getting crowded
  return '#ef4444';                   // saturated — red
};
