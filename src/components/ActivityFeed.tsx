import React from 'react';
import { Activity, TrendingUp, Music, MapPin, Radio, Clock, Zap } from 'lucide-react';
import { ActivityEvent } from '../data/mockData';
import { ArtistImage } from './ArtistImage';

interface ActivityFeedProps {
  events: ActivityEvent[];
  filter?: string;
}

const EventIcon = ({ type }: { type: ActivityEvent['type'] }) => {
  switch (type) {
    case 'momentum': return <TrendingUp className="w-3.5 h-3.5 text-brand-data" />;
    case 'playlist': return <Music className="w-3.5 h-3.5 text-brand-ui" />;
    case 'tour': return <MapPin className="w-3.5 h-3.5 text-amber-400" />;
    case 'release': return <Zap className="w-3.5 h-3.5 text-emerald-400" />;
    case 'media': return <Radio className="w-3.5 h-3.5 text-purple-400" />;
    default: return <Activity className="w-3.5 h-3.5 text-text-metadata" />;
  }
};

export const ActivityFeed: React.FC<ActivityFeedProps> = ({ events }) => {
  return (
    <div className="bg-bg-card border border-white/5 rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-brand-ui" />
          <h2 className="text-[11px] font-bold text-text-primary uppercase tracking-[2px]">Roster Activity Feed</h2>
        </div>
        <div className="flex gap-2">
          {['ALL', 'ROSTER', 'SIGNALS'].map((f) => (
            <button key={f} className={`text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded ${f === 'ALL' ? 'bg-brand-ui/10 text-brand-ui' : 'text-text-metadata hover:text-text-secondary'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>
      
      <div className="divide-y divide-white/5">
        {events.map((event) => (
          <div key={event.id} className="p-4 hover:bg-white/[0.02] transition-colors group">
            <div className="flex items-start gap-4">
              <div className="relative">
                <ArtistImage
                  artistName={event.artistName}
                  fallbackImage={event.artistImage}
                  size="sm"
                  alt={event.artistName}
                  className="w-10 h-10 rounded-lg border border-white/10 grayscale group-hover:grayscale-0 transition-all"
                />
                <div className="absolute -bottom-1 -right-1 bg-bg-card border border-white/10 rounded-md p-1">
                  <EventIcon type={event.type} />
                </div>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <h4 className="text-[13px] font-bold text-text-primary truncate">{event.artistName}</h4>
                  <span className="text-[10px] text-text-metadata flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {event.timestamp}
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary mb-2">{event.message}</p>
                
                <div className="flex items-center gap-3">
                  <span className={`text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/5 text-text-metadata border border-white/5`}>
                    {event.source} Signal
                  </span>
                  {event.value && (
                    <span className={`text-[10px] font-bold ${event.isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {event.value}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <button className="w-full py-3 text-[10px] font-bold text-text-metadata uppercase tracking-[2px] hover:text-text-primary hover:bg-white/[0.02] transition-all border-t border-white/5">
        View Full History
      </button>
    </div>
  );
};
