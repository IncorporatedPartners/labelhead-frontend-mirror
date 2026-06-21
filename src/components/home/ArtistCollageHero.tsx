import React from 'react';
import { ArtistImage } from '../ArtistImage';
import { useTheme } from '../../context/ThemeContext';

// Top recognizable artists for the collage — chosen for name recognition
// so even before real photos load, the names alone communicate "hip-hop artists"
const COLLAGE_ARTISTS = [
  { name: 'Drake',            offset: 24 },
  { name: 'Travis Scott',     offset: -8 },
  { name: 'Kendrick Lamar',   offset: -24 },
  { name: 'Future',           offset: -8 },
  { name: 'SZA',              offset: 24 },
];

// Center artist is largest — creates a pyramid depth effect
const SIZES = [130, 154, 178, 154, 130];

// z-indices peak at center
const Z_INDICES = [10, 20, 30, 20, 10];

export const ArtistCollageHero: React.FC = () => {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';

  const borderColor = isLight ? '#FFFFFF' : '#141414';
  const nameChipBg = isLight ? 'rgba(255,255,255,0.92)' : 'rgba(13,13,13,0.88)';
  const nameChipText = isLight ? '#0F0F0F' : '#F0F0F0';
  const gradientFrom = isLight ? 'rgba(255,255,255,1)' : 'rgba(20,20,20,1)';
  const gradientMid = isLight ? 'rgba(255,255,255,0)' : 'rgba(20,20,20,0)';

  return (
    <>
      {/* ── Desktop collage: right panel, lg+ only ── */}
      <div
        className="hidden lg:flex items-center justify-center"
        style={{ height: '100%' }}
        aria-hidden="true"
      >
        <div
          className="relative flex items-center"
          style={{ paddingTop: 32, paddingBottom: 40 }}
        >
          {COLLAGE_ARTISTS.map(({ name, offset }, i) => {
            const size = SIZES[i];
            const z = Z_INDICES[i];
            const overlap = size * 0.3;

            return (
              <div
                key={name}
                style={{
                  position: 'relative',
                  width: size,
                  height: size + 34,
                  marginLeft: i === 0 ? 0 : -overlap,
                  zIndex: z,
                  transform: `translateY(${offset}px)`,
                  flexShrink: 0,
                }}
              >
                {/* Circle photo */}
                <div
                  style={{
                    width: size,
                    height: size,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: `2.5px solid ${borderColor}`,
                    boxShadow: isLight
                      ? '0 4px 16px rgba(0,0,0,0.12)'
                      : '0 6px 24px rgba(0,0,0,0.6)',
                    transition: 'transform 300ms cubic-bezier(0.23,1,0.32,1)',
                  }}
                >
                  <ArtistImage
                    artistName={name}
                    size={size >= 100 ? 'lg' : 'md'}
                    alt={name}
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                {/* Name chip */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: nameChipBg,
                    color: nameChipText,
                    fontSize: 9,
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    whiteSpace: 'nowrap',
                    padding: '2px 7px',
                    borderRadius: 99,
                    backdropFilter: 'blur(8px)',
                    border: isLight
                      ? '1px solid rgba(0,0,0,0.08)'
                      : '1px solid rgba(255,255,255,0.1)',
                  }}
                >
                  {name}
                </div>
              </div>
            );
          })}

          {/* Left fade */}
          <div
            className="absolute inset-y-0 left-0 w-10 pointer-events-none"
            style={{
              background: `linear-gradient(to right, ${gradientFrom}, ${gradientMid})`,
              zIndex: 50,
            }}
          />
          {/* Right fade */}
          <div
            className="absolute inset-y-0 right-0 w-8 pointer-events-none"
            style={{
              background: `linear-gradient(to left, ${gradientFrom}, ${gradientMid})`,
              zIndex: 50,
            }}
          />
        </div>
      </div>

      {/* ── Mobile strip: shown below headline on <lg ── */}
      <div className="lg:hidden relative mt-4 mb-1 overflow-hidden" aria-hidden="true">
        <div className="flex items-center gap-0 overflow-x-auto scrollbar-none pb-1">
          {COLLAGE_ARTISTS.map(({ name }, i) => (
            <div
              key={name}
              style={{
                position: 'relative',
                width: 72,
                height: 72 + 26,
                marginLeft: i === 0 ? 4 : -20,
                flexShrink: 0,
                zIndex: COLLAGE_ARTISTS.length - i,
              }}
            >
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: `2px solid ${borderColor}`,
                  boxShadow: isLight
                    ? '0 2px 8px rgba(0,0,0,0.1)'
                    : '0 3px 12px rgba(0,0,0,0.5)',
                }}
              >
                <ArtistImage
                  artistName={name}
                  size="sm"
                  alt={name}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: nameChipBg,
                  color: nameChipText,
                  fontSize: 8,
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                  whiteSpace: 'nowrap',
                  padding: '1px 5px',
                  borderRadius: 99,
                  backdropFilter: 'blur(8px)',
                  border: isLight
                    ? '1px solid rgba(0,0,0,0.06)'
                    : '1px solid rgba(255,255,255,0.08)',
                }}
              >
                {name}
              </div>
            </div>
          ))}
          <span
            style={{
              marginLeft: 8,
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--color-text-dim)',
              whiteSpace: 'nowrap',
              alignSelf: 'flex-start',
              paddingTop: 16,
            }}
          >
            + 500 more
          </span>
        </div>
        {/* Right fade on mobile */}
        <div
          className="absolute inset-y-0 right-0 w-12 pointer-events-none"
          style={{
            background: `linear-gradient(to left, ${gradientFrom}, ${gradientMid})`,
          }}
        />
      </div>
    </>
  );
};
