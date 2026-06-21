import type { DirectoryArtist } from '../data/artistConstants';

const ROTATION_WINDOW_HOURS = 4;

const getRotationBlockKey = (timestamp = new Date()) => {
  const year = timestamp.getUTCFullYear();
  const month = String(timestamp.getUTCMonth() + 1).padStart(2, '0');
  const day = String(timestamp.getUTCDate()).padStart(2, '0');
  const block = Math.floor(timestamp.getUTCHours() / ROTATION_WINDOW_HOURS);
  return `${year}-${month}-${day}-${block}`;
};

const hashString = (value: string) => {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }

  return hash;
};

const compareRankedArtists = (
  left: { artist: DirectoryArtist; score: number },
  right: { artist: DirectoryArtist; score: number }
) =>
  right.score - left.score ||
  right.artist.momentum - left.artist.momentum ||
  right.artist.acceleration - left.artist.acceleration ||
  right.artist.monthlyListeners - left.artist.monthlyListeners ||
  left.artist.ownershipPct - right.artist.ownershipPct ||
  left.artist.name.localeCompare(right.artist.name);

interface SelectRotatingArtistsOptions {
  artists: DirectoryArtist[];
  label: string;
  limit: number;
  score: (artist: DirectoryArtist) => number;
  filter?: (artist: DirectoryArtist) => boolean;
  maxPool?: number;
}

export const selectRotatingArtists = ({
  artists,
  label,
  limit,
  score,
  filter = () => true,
  maxPool = limit * 3,
}: SelectRotatingArtistsOptions): DirectoryArtist[] => {
  const rankedArtists = artists
    .filter(filter)
    .map((artist) => ({ artist, score: score(artist) }))
    .filter(({ score: artistScore }) => Number.isFinite(artistScore))
    .sort(compareRankedArtists);

  if (rankedArtists.length <= limit) {
    return rankedArtists.map(({ artist }) => artist);
  }

  const poolSize = Math.min(rankedArtists.length, Math.max(limit, maxPool));
  const candidatePool = rankedArtists.slice(0, poolSize);
  const rotationOffset = hashString(`${label}:${getRotationBlockKey()}`) % candidatePool.length;
  const rotatedPool = candidatePool
    .slice(rotationOffset)
    .concat(candidatePool.slice(0, rotationOffset));

  return rotatedPool
    .slice(0, limit)
    .sort(compareRankedArtists)
    .map(({ artist }) => artist);
};
