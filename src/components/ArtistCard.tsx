import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Clock, Info, TrendingUp, Zap } from 'lucide-react';
import { Sparkline } from './Sparkline';
import { Artist } from '../data/mockData';
import { ArtistImage } from './ArtistImage';
import { getOwnershipColor } from '../utils/ownership';
import { formatOwnership, ownershipColor as ownershipColorUtil } from '../utils/format';

interface ArtistCardProps {
  artist: Artist;
  featured?: boolean;
  onSign?: (id: string) => void;
  onOpen?: (artist: Artist) => void;
  href?: string; // Optional link to artist profile
}

export const ArtistCard: React.FC<ArtistCardProps> = ({ artist, featured = false, onSign, onOpen, href }) => {
  const [signState, setDraftState] = useState<'available' | 'queued' | 'drafted' | 'locked'>('available');
  const [showDiscoveryFeedback, setShowDiscoveryFeedback] = useState(false);

  useEffect(() => {
    if (artist.sign_state === 'Signed') setDraftState('drafted');
    else if (artist.sign_state === 'In Queue') setDraftState('queued');
    else if (artist.sign_state === 'Locked') setDraftState('locked');
    else setDraftState('available');
  }, [artist.sign_state]);

  const isDeclining = artist.momentum_score < 0;
  const dataAccent = '#27A6FF';
  const momentumColor = isDeclining ? '#FF4757' : dataAccent;
  const ownershipColor = getOwnershipColor(artist.ownership_percentage || 0);

  const handleSign = () => {
    if (signState !== 'available') return;
    if ((artist.ownership_percentage || 0) < 10 && (artist.lead_time_window || 0) > 10) {
      setShowDiscoveryFeedback(true);
      setTimeout(() => setShowDiscoveryFeedback(false), 3000);
    }
    setDraftState('queued');
    onSign?.(artist.id);
    setTimeout(() => setDraftState('drafted'), 2000);
  };

  const handleOpen = () => onOpen?.(artist);

  const getButtonConfig = () => {
    switch (signState) {
      case 'queued':
        return { text: 'IN QUEUE', className: 'bg-[#2C2C2C] text-[#A7A7A7] border border-white/5 cursor-wait' };
      case 'drafted':
        return { text: 'DRAFTED', className: 'bg-zinc-900/50 text-text-metadata border border-white/5 cursor-not-allowed', disabled: true };
      case 'locked':
        return { text: 'LOCKED', className: 'bg-black text-text-metadata border border-white/5 cursor-not-allowed', disabled: true };
      default:
        return { text: 'SIGN ARTIST', className: 'bg-brand-ui text-black hover:shadow-[0_0_18px_rgba(30,211,198,0.35)] hover:-translate-y-0.5' };
    }
  };

  const buttonConfig = getButtonConfig();

  const getDiscoveryStatus = (pct: number = 0) => {
    if (pct < 10) return { label: 'EARLY DISCOVERY', color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/20' };
    if (pct < 30) return { label: 'EMERGING', color: 'text-brand-data', bg: 'bg-brand-data/10', border: 'border-brand-data/20' };
    return { label: 'CROWDED', color: 'text-text-metadata', bg: 'bg-white/5', border: 'border-white/10' };
  };

  const discovery = getDiscoveryStatus(artist.ownership_percentage);

  const SignalTag = ({ type }: { type: 'Analyst' | 'A&R' | 'Press' }) => {
    const colors = {
      Analyst: 'text-brand-data bg-brand-data/10 border-brand-data/20',
      'A&R': 'text-brand-ui bg-brand-ui/10 border-brand-ui/20',
      Press: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
    };
    return <span className={`rounded border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${colors[type]}`}>{type} SIGNAL</span>;
  };

  if (featured) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={handleOpen}
        className={`relative h-[320px] overflow-hidden rounded-[24px] border ${isDeclining ? 'border-rose-500/20' : 'border-[#222222]'} bg-bg-card transition-all duration-300 hover:-translate-y-[1px] hover:border-[#2A2A2A] hover:brightness-[1.02] hover:shadow-[0_10px_28px_rgba(0,229,255,0.045)] group`}
        style={{ cursor: onOpen ? 'pointer' : 'default' }}
      >
        <div className="absolute inset-0 flex">
          <div className="relative w-1/2">
            <ArtistImage
              artistName={artist.name}
              fallbackImage={artist.image}
              size="lg"
              alt={artist.name}
              className="h-full w-full object-cover grayscale opacity-40 transition-all duration-700 group-hover:grayscale-0 group-hover:opacity-60"
              style={{ objectPosition: 'center 30%' }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-bg-card/10 via-bg-card/88 to-bg-card" />
          </div>
          <div className="w-1/2 bg-bg-card" />
        </div>

        <div className="relative z-10 flex h-full flex-col justify-between p-9">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="mb-3 flex items-center gap-3">
                <span className={`rounded border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[2px] ${discovery.bg} ${discovery.color} ${discovery.border}`}>{discovery.label}</span>
                <span className="text-[10px] uppercase tracking-widest text-text-metadata">ID: {artist.id}</span>
              </div>
              <h2 className="mb-5 text-[40px] font-[800] leading-[0.98] tracking-tight text-text-primary">{artist.name}</h2>
              {artist.intelligence_signal && (
                <div className="inline-flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2">
                  <SignalTag type={artist.intelligence_signal.type} />
                  <span className="text-[12px] italic text-text-secondary">"{artist.intelligence_signal.text}"</span>
                </div>
              )}
              <div className="mt-9 grid grid-cols-4 gap-10">
                <div>
                  <div className="mb-1 text-[9px] uppercase tracking-[2px] text-text-metadata">Baseline</div>
                  <div className="text-[16px] font-bold tabular-nums text-text-primary">{artist.baseline_streams}</div>
                </div>
                <div>
                  <div className="mb-1 text-[9px] uppercase tracking-[2px] text-text-metadata">Projected</div>
                  <div className="text-[16px] font-bold tabular-nums text-brand-data">{artist.projected_streams}</div>
                </div>
                <div>
                  <div className="mb-1 text-[9px] uppercase tracking-[2px] text-text-metadata">Ownership</div>
                  <div className="text-[16px] font-bold tabular-nums" style={{ color: ownershipColorUtil(artist.ownership_percentage) }}>{formatOwnership(artist.ownership_percentage)}</div>
                </div>
                <div>
                  <div className="mb-1 text-[9px] uppercase tracking-[2px] text-text-metadata">Multiplier</div>
                  <div className="text-[16px] font-bold tabular-nums text-brand-data">{artist.potential_multiplier}x</div>
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-[64px] font-[800] leading-[0.8] tracking-[-0.05em] tabular-nums" style={{ color: momentumColor }}>
                {artist.momentum_score > 0 ? '+' : ''}{Number(artist.momentum_score).toFixed(1)}
              </div>
              <div className="mt-3 text-[10px] font-bold uppercase tracking-[4px] text-text-metadata">MOMENTUM</div>
            </div>
          </div>

          <div className="flex items-end justify-between">
            <div className="mr-16 -mb-4 flex-1">
              <Sparkline data={artist.sparkline_data} color={momentumColor} height={80} opacity={0.5} />
            </div>

            <div className="flex flex-col items-end gap-4">
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <div className="mb-1 text-[9px] uppercase tracking-[2px] text-text-metadata">Lead Time Window</div>
                  <div className="text-[14px] font-bold text-text-primary">{artist.lead_time_window} DAYS</div>
                </div>
                <div className="text-right">
                  <div className="mb-1 text-[9px] uppercase tracking-[2px] text-text-metadata">Multiplier</div>
                  <div className="text-[14px] font-bold text-brand-data">{artist.potential_multiplier}X</div>
                </div>
              </div>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  handleSign();
                }}
                disabled={buttonConfig.disabled}
                className={`flex min-w-[180px] items-center justify-center rounded-xl px-10 py-3.5 font-sans text-[12px] font-[800] uppercase tracking-[2px] transition-all active:scale-95 ${buttonConfig.className}`}
              >
                <AnimatePresence mode="wait">
                  <motion.span key={buttonConfig.text} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    {buttonConfig.text}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {showDiscoveryFeedback && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-brand-ui/10 backdrop-blur-sm"
            >
              <div className="flex flex-col items-center gap-2">
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-ui shadow-[0_0_40px_rgba(30,211,198,0.6)]"
                >
                  <Zap className="h-8 w-8 text-black" />
                </motion.div>
                <span className="text-xl font-bold uppercase tracking-[4px] text-brand-ui">Early Discovery</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={handleOpen}
      className={`relative h-[300px] overflow-hidden rounded-[22px] border ${isDeclining ? 'border-rose-500/20' : 'border-[#222222]'} bg-bg-card transition-all duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[2px] hover:border-[#2A2A2A] hover:brightness-[1.03] hover:shadow-[0_14px_40px_rgba(0,229,255,0.08)] group`}
      style={{ cursor: onOpen ? 'pointer' : 'default', transformStyle: 'preserve-3d' }}
    >
      <div className="absolute inset-0">
        <ArtistImage
          artistName={artist.name}
          fallbackImage={artist.image}
          size="md"
          alt={artist.name}
          className="h-full w-full object-cover opacity-20 grayscale transition-all duration-500 group-hover:opacity-12"
          style={{ objectPosition: 'center 30%' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-card via-bg-card/90 to-transparent" />
      </div>

      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-center gap-5 bg-bg-elevated/98 p-6 opacity-0 transition-opacity duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100">
        <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[3px] text-brand-data">
          <Activity className="h-4 w-4" /> INTELLIGENCE TERMINAL
        </div>
        {artist.hover_stats ? (
          <div className="space-y-3">
            {[
              { label: 'TikTok Velocity', value: artist.hover_stats.tiktok_velocity },
              { label: 'Spotify Saves', value: artist.hover_stats.spotify_save_rate },
              { label: 'Follower Growth', value: artist.hover_stats.follower_growth },
            ].map((stat) => (
              <div key={stat.label} className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="text-[11px] uppercase tracking-widest text-text-metadata">{stat.label}</span>
                <span className={`text-[14px] font-bold ${stat.value.startsWith('-') ? 'text-rose-400' : 'text-text-primary'}`}>{stat.value}</span>
              </div>
            ))}
            <div className="flex items-center gap-2 pt-2 text-[10px] uppercase tracking-widest text-text-metadata">
              <Info className="h-3 w-3" /> Data refreshed 14m ago
            </div>
          </div>
        ) : (
          <div className="text-center text-[11px] uppercase tracking-widest text-text-metadata">No intelligence data available</div>
        )}
      </div>

      <div className="relative z-10 flex h-full flex-col justify-between p-7">
        <div className="flex items-start justify-between">
          <div className="max-w-[70%]">
            <div className="mb-2 flex items-center gap-2">
              <span className={`rounded-[4px] border px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-widest ${discovery.bg} ${discovery.color} ${discovery.border}`}>
                {discovery.label}
              </span>
            </div>
            <h3 className="text-[22px] font-[800] leading-[1.1] tracking-tight text-text-primary transition-colors group-hover:text-brand-ui">{artist.name}</h3>
            {artist.intelligence_signal && (
              <div className="mt-3 inline-flex items-center gap-2 rounded border border-white/10 bg-white/5 px-2 py-1">
                <Zap className="h-3 w-3 text-brand-ui" />
                <span className="max-w-[140px] truncate text-[10px] italic text-text-metadata">"{artist.intelligence_signal.text}"</span>
              </div>
            )}
          </div>

          <div className="text-right">
            <div className="text-[36px] font-[800] leading-[0.8] tracking-[-0.04em] tabular-nums" style={{ color: momentumColor }}>
              {artist.momentum_score > 0 ? '+' : ''}{Number(artist.momentum_score).toFixed(1)}
            </div>
            <div className="mt-2.5 text-[9px] font-bold uppercase tracking-[3px] text-text-metadata">MOMENTUM</div>
          </div>
        </div>

        <div className="mt-auto mb-6 grid grid-cols-2 gap-5">
          <div className="space-y-2.5">
            <div className="text-[10px] uppercase tracking-wider text-text-metadata">
              Baseline: <span className="font-bold text-text-primary">{artist.baseline_streams}</span>
            </div>
            <div className="text-[10px] uppercase tracking-wider text-text-metadata">
              Projected: <span className="font-bold text-brand-data">{artist.projected_streams}</span>
            </div>
          </div>

          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-end gap-2">
              <span className="text-[10px] uppercase tracking-widest text-text-metadata">Ownership</span>
              <span className="text-[14px] font-bold" style={{ color: ownershipColorUtil(artist.ownership_percentage) }}>{formatOwnership(artist.ownership_percentage)}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
              <div className={`h-full rounded-full ${discovery.color.replace('text-', 'bg-')}`} style={{ width: `${artist.ownership_percentage || 0}%` }} />
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between border-t border-white/5 pt-5">
          <div>
            <div className="mb-2 flex w-fit items-center gap-2 rounded border border-brand-data/20 bg-brand-data/10 px-2 py-1">
              <Clock className="h-3 w-3 text-brand-data" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-data">{artist.lead_time_window}D WINDOW</span>
            </div>
            <div className="text-[13px] font-bold text-text-primary">{artist.potential_multiplier}X MULTIPLIER</div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[9px] uppercase tracking-widest text-text-metadata">
              <TrendingUp className="h-3 w-3" /> Signing Velocity: <span className="text-brand-ui">+{artist.sign_velocity || 0} labels today</span>
            </div>
          </div>

          <button
            onClick={(event) => {
              event.stopPropagation();
              handleSign();
            }}
            disabled={buttonConfig.disabled}
            className={`flex min-w-[110px] items-center justify-center rounded-xl px-6 py-3 font-sans text-[11px] font-[800] uppercase tracking-[2px] transition-all active:scale-95 ${buttonConfig.className}`}
          >
            {buttonConfig.text === 'SIGN ARTIST' ? 'SIGN' : buttonConfig.text}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showDiscoveryFeedback && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-brand-ui/10 backdrop-blur-sm"
          >
            <div className="flex flex-col items-center gap-2">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-ui shadow-[0_0_30px_rgba(30,211,198,0.6)]"
              >
                <Zap className="h-6 w-6 text-black" />
              </motion.div>
              <span className="text-sm font-bold uppercase tracking-[2px] text-brand-ui">Early Discovery</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
