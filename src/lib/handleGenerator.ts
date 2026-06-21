// Pseudonymous Handle Generator
// Format: adjective-noun-1234

const adjectives = [
  'neon',
  'chrome',
  'velvet',
  'midnight',
  'sonic',
  'electric',
  'cosmic',
  'shadow',
  'crystal',
  'iron',
  'golden',
  'silver',
  'diamond',
  'platinum',
  'static',
  'lunar',
  'solar',
  'stellar',
  'phantom',
  'cipher',
  'echo',
  'pulse',
  'prism',
  'nova',
  'drift',
  'flux',
  'apex',
  'zero',
  'omega',
  'vortex',
];

const nouns = [
  'syndicate',
  'circuit',
  'wave',
  'pulse',
  'signal',
  'frequency',
  'broadcast',
  'imprint',
  'records',
  'sound',
  'label',
  'studio',
  'collective',
  'alliance',
  'network',
  'system',
  'protocol',
  'matrix',
  'grid',
  'sector',
  'vault',
  'archive',
  'echo',
  'cipher',
  'orbit',
  'station',
  'transit',
  'theory',
  'method',
  'machine',
];

/**
 * Generate a random pseudonymous handle
 * Format: adjective-noun-1234
 */
export const generateHandle = (): string => {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 9000) + 1000; // 1000-9999
  return `${adj}-${noun}-${num}`;
};

/**
 * Validate handle format
 * Must be 3-30 chars, lowercase alphanumeric + hyphens
 * Cannot start or end with hyphen
 */
export const validateHandle = (handle: string): { valid: boolean; error?: string } => {
  if (!handle) {
    return { valid: false, error: 'Handle is required' };
  }

  if (handle.length < 3) {
    return { valid: false, error: 'Handle must be at least 3 characters' };
  }

  if (handle.length > 30) {
    return { valid: false, error: 'Handle must be 30 characters or less' };
  }

  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(handle) && handle.length > 2) {
    return { valid: false, error: 'Handle can only contain lowercase letters, numbers, and hyphens' };
  }

  if (/--/.test(handle)) {
    return { valid: false, error: 'Handle cannot contain consecutive hyphens' };
  }

  return { valid: true };
};

/**
 * Normalize handle input (lowercase, trim)
 */
export const normalizeHandle = (input: string): string => {
  return input.toLowerCase().trim().replace(/\s+/g, '-');
};
