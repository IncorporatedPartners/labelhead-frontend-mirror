import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { type ArtistSignal, type StaffDisagreement } from '../../data/staffBriefing';
import { ArtistDetailDrawer } from './ArtistDetailDrawer';
import { marketSectionLabelClass, marketGlowTier3Class } from './designSystem';

interface StaffSubscriptions {
  ar: boolean;
  an: boolean;
}

interface ArtistPortalsSectionProps {
  signals: ArtistSignal[];
  disagreements: StaffDisagreement[];
  onDraft: (artist: ArtistSignal) => void;
  staffSubscriptions?: StaffSubscriptions;
}

const TAG_LABELS: Record<string, string> = {
  EMERGING: 'EMERGING',
  EARLY_DISCOVERY: 'EARLY DISC.',
  CROWDED: 'CROWDED',
  ANALYST_SIGNAL: 'SIGNAL',
};

// ─── Portal row ──────────────────────────────────────────────────────────────

const PortalRow: React.FC<{ artist: ArtistSignal; onClick: () => void }> = ({
  artist,
  onClick,
}) => {
  const isCrowded = artist.tag === 'CROWDED';
  const isSigned = artist.signStatus === 'signed';

  return (
    <div
      className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 group ${marketGlowTier3Class}`}
      onClick={onClick}
      style={{ background: '#111118', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.05)' }}
    >
      {/* Artist photo */}
      <div
        className="h-10 w-10 shrink-0 overflow-hidden rounded-full"
        style={{ border: '0.5px solid rgba(255,255,255,0.08)' }}
      >
        {artist.imageUrl ? (
          <img
            src={artist.imageUrl}
            alt={artist.name}
            className="h-full w-full object-cover"
            style={{ objectPosition: artist.imageFocus }}
          />
        ) : (
          <div className="h-full w-full" style={{ background: '#1E1E28' }} />
        )}
      </div>

      {/* Name + signal source */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className="text-[13px] font-[600]"
            style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
          >
            {artist.name}
          </span>
          <span
            className="rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-[0.06em]"
            style={{
              background: isCrowded ? 'rgba(255,71,87,0.1)' : 'rgba(0,229,200,0.07)',
              border: `0.5px solid ${isCrowded ? 'rgba(255,71,87,0.22)' : 'rgba(0,229,200,0.22)'}`,
              color: isCrowded ? '#FF4757' : '#00E5C8',
            }}
          >
            {TAG_LABELS[artist.tag]}
          </span>
          {isSigned && (
            <span
              className="text-[8px] font-[600] uppercase tracking-[0.06em]"
              style={{ color: '#00E5C8' }}
            >
              ✓ On roster
            </span>
          )}
        </div>
        <div className="mt-0.5 text-[11px]" style={{ color: 'rgba(234,234,234,0.35)' }}>
          {artist.signalSource}
        </div>
      </div>

      {/* Momentum + chevron */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="text-right">
          <div
            className="text-[15px] font-[700] tabular-nums"
            style={{ color: artist.momentumScore > 0 ? '#00E5C8' : '#FF4757' }}
          >
            {(artist.momentumScore ?? 0).toFixed(1)}
          </div>
          <div
            className="text-[9px] uppercase tracking-[0.06em]"
            style={{ color: 'rgba(234,234,234,0.22)' }}
          >
            momentum
          </div>
        </div>
        <ChevronRight
          className="h-4 w-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          style={{ color: 'rgba(234,234,234,0.45)' }}
        />
      </div>
    </div>
  );
};

// ─── Section ─────────────────────────────────────────────────────────────────

export const ArtistPortalsSection: React.FC<ArtistPortalsSectionProps> = ({
  signals,
  disagreements,
  onDraft,
  staffSubscriptions = { ar: true, an: true },
}) => {
  const [selectedArtist, setSelectedArtist] = useState<ArtistSignal | null>(null);

  const handleSignFromDrawer = (artistId: string) => {
    const artist = signals.find((s) => s.id === artistId);
    if (artist) onDraft(artist);
  };

  const selectedDisagreement = selectedArtist
    ? disagreements.find((d) => d.artistId === selectedArtist.id)
    : undefined;

  return (
    <section className="relative space-y-4">
      {/* Header */}
      <div>
        <div className={marketSectionLabelClass}>Artist Portals</div>
        <p className="mt-1 text-[12px]" style={{ color: 'rgba(234,234,234,0.35)' }}>
          {signals.length} signals this cycle — click any artist to open their intel portal
        </p>
      </div>

      {/* List */}
      <div className="space-y-1.5">
        {signals.map((artist) => (
          <PortalRow
            key={artist.id}
            artist={artist}
            onClick={() => setSelectedArtist(artist)}
          />
        ))}
      </div>

      {/* Drawer */}
      <ArtistDetailDrawer
        artist={selectedArtist}
        onClose={() => setSelectedArtist(null)}
        onDraft={handleSignFromDrawer}
        disagreement={selectedDisagreement}
        staffSubscriptions={staffSubscriptions}
      />
    </section>
  );
};
