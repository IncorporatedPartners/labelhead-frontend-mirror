import React, { useEffect, useMemo, useState } from 'react';
import { useArtistImage } from '../context/ArtistImageContext';

interface ArtistImageProps {
  artistName: string;
  size?: 'lg' | 'md' | 'sm';
  fallbackImage?: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'auto' | 'high' | 'low';
}

/**
 * Generate a deterministic placeholder image URL for an artist.
 * Uses DiceBear's "shapes" style — always produces a unique, visually interesting image.
 * No blank cards, no initials — every artist gets a real rendered image.
 */
const getPlaceholderUrl = (artistName: string): string => {
  const seed = encodeURIComponent(artistName);
  return `https://api.dicebear.com/7.x/shapes/svg?seed=${seed}&backgroundColor=111111,1a1a1a,222222&shape1Color=00E5FF,2EE6D6,2F9BFF,6366f1&shape2Color=00E5FF,2EE6D6,2F9BFF,6366f1&shape3Color=00E5FF,2EE6D6,2F9BFF,6366f1`;
};

export const ArtistImage: React.FC<ArtistImageProps> = ({
  artistName,
  size = 'md',
  fallbackImage,
  alt,
  className,
  style,
  loading = 'lazy',
  fetchPriority = 'auto',
}) => {
  const resolvedImage = useArtistImage(artistName, size as 'lg' | 'md' | 'sm', fallbackImage);
  const [hasFailed, setHasFailed] = useState(false);
  const [placeholderFailed, setPlaceholderFailed] = useState(false);

  useEffect(() => {
    setHasFailed(false);
    setPlaceholderFailed(false);
  }, [resolvedImage]);

  const shouldRenderImage = useMemo(() => Boolean(resolvedImage) && !hasFailed, [resolvedImage, hasFailed]);

  // Always render an <img> — either the resolved image or a generated placeholder
  const src = shouldRenderImage
    ? resolvedImage!
    : placeholderFailed
      ? undefined
      : getPlaceholderUrl(artistName);

  if (!src) {
    // Absolute last resort — DiceBear CDN is also down
    return (
      <div
        aria-label={alt}
        className={className}
        style={{ ...style, backgroundColor: '#1A1A1A' }}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      loading={loading}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => {
        if (shouldRenderImage) {
          setHasFailed(true);
        } else {
          setPlaceholderFailed(true);
        }
      }}
    />
  );
};
