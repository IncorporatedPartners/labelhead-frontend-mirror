import React from 'react';
import { Calendar, Music, MapPin, Radio, Zap, Lock, Star, ChevronRight } from 'lucide-react';
import { CalendarEvent } from '../data/mockData';

interface CalendarWidgetProps {
  events: CalendarEvent[];
}

const EventIcon = ({ type }: { type: CalendarEvent['type'] }) => {
  switch (type) {
    case 'release': return <Music className="w-3.5 h-3.5 text-emerald-400" />;
    case 'tour': return <MapPin className="w-3.5 h-3.5 text-brand-data" />;
    case 'festival': return <Zap className="w-3.5 h-3.5 text-amber-400" />;
    case 'media': return <Radio className="w-3.5 h-3.5 text-purple-400" />;
    case 'advanced': return <Star className="w-3.5 h-3.5 text-brand-ui" />;
    default: return <Calendar className="w-3.5 h-3.5 text-text-metadata" />;
  }
};

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({ events }) => {
  return (
    <div className="bg-bg-card border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-brand-ui" />
          <h2 className="text-[11px] font-bold text-text-primary uppercase tracking-[2px]">Upcoming Artist Events</h2>
        </div>
        <button className="text-text-metadata hover:text-brand-ui transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      
      <div className="divide-y divide-white/5">
        {events.map((event) => (
          <div key={event.id} className={`p-4 hover:bg-white/[0.02] transition-colors group relative ${event.isAdvanced ? 'bg-brand-ui/[0.02]' : ''}`}>
            {event.isAdvanced && (
              <div className="absolute top-0 left-0 w-0.5 h-full bg-brand-ui shadow-[0_0_8px_rgba(30,211,198,0.4)]" />
            )}
            
            <div className="flex items-start gap-4">
              <div className="flex flex-col items-center justify-center w-12 h-12 rounded-xl bg-bg-elevated border border-white/5 group-hover:border-brand-ui/30 transition-all">
                <span className="text-[10px] font-bold text-text-metadata uppercase">{event.date.split(' ')[0]}</span>
                <span className="text-[14px] font-bold text-text-primary">{event.date.split(' ')[1]}</span>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <h4 className="text-[13px] font-bold text-text-primary truncate font-sans">{event.artistName}</h4>
                  <EventIcon type={event.type} />
                </div>
                <p className="text-[11px] text-text-secondary mb-1">{event.title}</p>
                
                {event.isAdvanced ? (
                  <div className="flex items-center gap-1.5 mt-2 p-1.5 rounded bg-brand-ui/5 border border-brand-ui/10">
                    <Zap className="w-2.5 h-2.5 text-brand-ui" />
                    <span className="text-[9px] font-bold text-brand-ui uppercase tracking-widest">Advanced Insight</span>
                  </div>
                ) : (
                  <span className="text-[9px] font-bold uppercase tracking-widest text-text-metadata">
                    {event.type}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="p-4 bg-bg-elevated/50 border-t border-white/5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Lock className="w-3 h-3 text-text-metadata" />
            <span className="text-[9px] font-bold text-text-metadata uppercase tracking-widest">Enhanced Calendar</span>
          </div>
          <span className="text-[9px] font-bold text-brand-ui uppercase tracking-widest">Upgrade</span>
        </div>
        <p className="text-[10px] text-text-metadata leading-tight">
          Unlock festival lineup leaks, studio session activity, and collaboration rumors.
        </p>
      </div>
    </div>
  );
};
