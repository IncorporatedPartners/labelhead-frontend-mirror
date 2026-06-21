// Helper utilities for artist deep linking

/**
 * Generate a URL-friendly slug from an artist name
 */
export const generateArtistSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

/**
 * Get the profile URL for an artist
 */
export const getArtistProfileUrl = (artistName: string): string => {
  return `/artists/${generateArtistSlug(artistName)}`;
};

/**
 * Get the profile URL from an artist object with a name property
 */
export const getArtistProfileUrlFromArtist = (artist: { name: string }): string => {
  return getArtistProfileUrl(artist.name);
};
