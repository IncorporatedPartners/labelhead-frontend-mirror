// Returns formatted ownership string
export const formatOwnership = (ownership: number | null | undefined): string => {
  if (ownership == null) return '—';
  if (ownership === 0) return '—';
  if (ownership < 1) return '<1%';
  return `${ownership}%`;
};

// Returns color based on ownership saturation
export const ownershipColor = (ownership: number | null | undefined): string => {
  if (ownership == null || ownership === 0) return '#00E5FF'; // cyan — opportunity
  if (ownership < 5)  return '#00E5FF'; // very low — high A&R Alpha potential
  if (ownership < 20) return '#F59E0B'; // medium — amber
  if (ownership < 40) return '#F59E0B'; // getting crowded
  return '#ef4444';                      // saturated — red, low A&R Alpha
};
