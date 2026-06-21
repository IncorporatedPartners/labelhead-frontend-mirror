import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface OwnerInfo {
  handle: string;
  display_name: string | null;
  avatar_url: string | null;
  tier: string;
}

interface OwnerAvatarStackProps {
  owners: OwnerInfo[];
  /** Max avatars before "+N" overflow chip. Default 6 */
  maxVisible?: number;
  /** Avatar diameter in px. Default 26 */
  size?: number;
  /** Overlap offset in px (how much each avatar slides left). Default size*0.35 */
  overlap?: number;
  /** Show the overlay trigger when overflowed. Default true */
  showViewAll?: boolean;
}

const TIER_COLORS: Record<string, string> = {
  founding: '#00E5FF',
  pro: '#F5A623',
  free: '#888888',
};

const fallbackAvatar = (handle: string) =>
  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(handle)}&backgroundColor=111111&textColor=00E5FF`;

export const OwnerAvatarStack: React.FC<OwnerAvatarStackProps> = ({
  owners,
  maxVisible = 6,
  size = 26,
  overlap,
  showViewAll = true,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [overlayOpen, setOverlayOpen] = useState(false);

  const effectiveOverlap = overlap ?? Math.round(size * 0.35);
  const visible = owners.slice(0, maxVisible);
  const overflowCount = Math.max(0, owners.length - maxVisible);

  if (owners.length === 0) return null;

  // Total width: first avatar full, rest offset
  const stackWidth = size + (visible.length - 1) * (size - effectiveOverlap) + (overflowCount > 0 ? size - effectiveOverlap + 4 : 0);

  return (
    <>
      <div
        className="relative flex items-center"
        style={{ width: stackWidth, height: size }}
      >
        {visible.map((owner, i) => {
          const tierColor = TIER_COLORS[owner.tier] || TIER_COLORS.free;
          const avatarSrc = owner.avatar_url || fallbackAvatar(owner.handle);
          const left = i * (size - effectiveOverlap);

          return (
            <Link
              key={owner.handle}
              to={`/profile/${owner.handle}`}
              className="absolute block rounded-full transition-transform duration-150 hover:scale-110"
              style={{
                left,
                zIndex: visible.length - i, // first avatar on top
                width: size,
                height: size,
              }}
              onClick={(e) => e.stopPropagation()}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div
                className="w-full h-full rounded-full overflow-hidden"
                style={{
                  border: `2px solid #141414`,
                  boxShadow: `0 0 0 1px ${tierColor}44`,
                  background: '#0D0D0D',
                }}
              >
                <img
                  src={avatarSrc}
                  alt=""
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = fallbackAvatar(owner.handle);
                  }}
                />
              </div>

              {/* Hover tooltip */}
              <AnimatePresence>
                {hoveredIndex === i && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap pointer-events-none"
                    style={{
                      bottom: size + 6,
                      zIndex: 50,
                    }}
                  >
                    <div
                      className="rounded-md px-2 py-1 text-[10px] font-[600]"
                      style={{
                        background: '#1A1A1A',
                        border: '1px solid #333',
                        color: '#EAEAEA',
                        fontFamily: "'Cabinet Grotesk', sans-serif",
                      }}
                    >
                      {owner.display_name || `@${owner.handle}`}
                      <div
                        className="text-[8px] font-[500] uppercase tracking-wider mt-0.5"
                        style={{ color: tierColor }}
                      >
                        {owner.tier} label
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Link>
          );
        })}

        {/* Overflow chip: "+3" */}
        {overflowCount > 0 && showViewAll && (
          <button
            className="absolute rounded-full flex items-center justify-center transition-all hover:scale-110 cursor-pointer"
            style={{
              left: visible.length * (size - effectiveOverlap),
              zIndex: 0,
              width: size,
              height: size,
              background: '#1A1A1A',
              border: '2px solid #141414',
              boxShadow: '0 0 0 1px #33333366',
              color: '#00E5FF',
              fontSize: Math.max(9, size * 0.36),
              fontWeight: 800,
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setOverlayOpen(true);
            }}
          >
            +{overflowCount}
          </button>
        )}
      </div>

      {/* Full Owners Overlay */}
      <AnimatePresence>
        {overlayOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 flex items-center justify-center p-4"
            style={{ zIndex: 9999, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}
            onClick={() => setOverlayOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-sm rounded-2xl overflow-hidden"
              style={{ background: '#111111', border: '1px solid #222' }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <div>
                  <div
                    className="text-[11px] font-[700] uppercase tracking-[0.12em]"
                    style={{ color: '#00E5FF' }}
                  >
                    Signed By
                  </div>
                  <div className="text-[13px] font-[500] text-text-metadata mt-0.5">
                    {owners.length} label{owners.length !== 1 ? 's' : ''} on roster this cycle
                  </div>
                </div>
                <button
                  onClick={() => setOverlayOpen(false)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-[#1A1A1A] transition-colors text-text-metadata"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Owner List */}
              <div className="px-3 pb-4 max-h-[400px] overflow-y-auto">
                {owners.map((owner) => {
                  const tierColor = TIER_COLORS[owner.tier] || TIER_COLORS.free;
                  const avatarSrc = owner.avatar_url || fallbackAvatar(owner.handle);

                  return (
                    <Link
                      key={owner.handle}
                      to={`/profile/${owner.handle}`}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-[#1A1A1A] transition-colors"
                      style={{ textDecoration: 'none' }}
                      onClick={() => setOverlayOpen(false)}
                    >
                      <div
                        className="shrink-0 rounded-full overflow-hidden"
                        style={{
                          width: 36,
                          height: 36,
                          border: `2px solid ${tierColor}44`,
                          background: '#0D0D0D',
                        }}
                      >
                        <img
                          src={avatarSrc}
                          alt=""
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = fallbackAvatar(owner.handle);
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div
                          className="truncate text-[13px] font-[600]"
                          style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
                        >
                          {owner.display_name || owner.handle}
                        </div>
                        <div className="text-[10px] text-text-metadata">
                          @{owner.handle}
                        </div>
                      </div>
                      <div
                        className="shrink-0 px-1.5 py-0.5 rounded text-[8px] font-[700] uppercase tracking-wider"
                        style={{
                          color: tierColor,
                          background: `${tierColor}15`,
                          border: `1px solid ${tierColor}25`,
                        }}
                      >
                        {owner.tier}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
