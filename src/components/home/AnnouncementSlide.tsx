import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trophy, Crown, Sparkles, Rocket, Star, Gift } from 'lucide-react';
import { type Announcement, ANNOUNCEMENT_COLORS } from '../../data/announcements';

interface AnnouncementSlideProps {
  announcement: Announcement;
  glowClass?: string;
}

const IconComponent: React.FC<{ icon: Announcement['icon']; className?: string; color?: string }> = ({
  icon,
  className = 'h-8 w-8',
  color,
}) => {
  const style = color ? { color } : undefined;
  switch (icon) {
    case 'trophy':
      return <Trophy className={className} style={style} />;
    case 'crown':
      return <Crown className={className} style={style} />;
    case 'sparkles':
      return <Sparkles className={className} style={style} />;
    case 'rocket':
      return <Rocket className={className} style={style} />;
    case 'star':
      return <Star className={className} style={style} />;
    case 'gift':
      return <Gift className={className} style={style} />;
    default:
      return <Sparkles className={className} style={style} />;
  }
};

// Animated background pattern component
const AnimatedPattern: React.FC<{ color: string }> = ({ color }) => (
  <div className="absolute inset-0 overflow-hidden opacity-[0.03]">
    <svg className="absolute h-full w-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path
            d="M 40 0 L 0 0 0 40"
            fill="none"
            stroke={color}
            strokeWidth="0.5"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid)" />
    </svg>
  </div>
);

// Glow orb decoration
const GlowOrb: React.FC<{ color: string; position: string; size: string }> = ({
  color,
  position,
  size,
}) => (
  <div
    className={`absolute ${position} ${size} rounded-full blur-[80px] opacity-30`}
    style={{ background: color }}
  />
);

export const AnnouncementSlide: React.FC<AnnouncementSlideProps> = ({
  announcement,
  glowClass = '',
}) => {
  const colors = ANNOUNCEMENT_COLORS[announcement.type] || ANNOUNCEMENT_COLORS.founding_season;
  const accentColor = announcement.accentColor || colors.accent;

  return (
    <div
      className={`relative h-full min-h-[392px] overflow-hidden rounded-[28px] border border-[#222222] ${glowClass}`}
      style={{
        background: announcement.backgroundGradient || 'linear-gradient(135deg, #0D0D0D 0%, #141414 50%, #0D0D0D 100%)',
      }}
    >
      {/* Background image if provided */}
      {announcement.backgroundImage && (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `url(${announcement.backgroundImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      {/* Animated grid pattern */}
      <AnimatedPattern color={accentColor} />

      {/* Decorative glow orbs */}
      <GlowOrb color={accentColor} position="top-[-20%] right-[-10%]" size="w-[400px] h-[400px]" />
      <GlowOrb color={accentColor} position="bottom-[-30%] left-[-10%]" size="w-[300px] h-[300px]" />

      {/* Main gradient overlay for readability */}
      <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(13,13,13,0.85)_0%,rgba(13,13,13,0.6)_50%,rgba(13,13,13,0.85)_100%)]" />

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-8 py-12 text-center">
        {/* Icon with glow ring */}
        {announcement.icon && (
          <div
            className="mb-6 flex h-20 w-20 items-center justify-center rounded-full"
            style={{
              background: colors.glow,
              boxShadow: `0 0 40px ${colors.glow}, inset 0 0 0 1px ${colors.border}`,
            }}
          >
            <IconComponent
              icon={announcement.icon}
              className="h-10 w-10"
              color={accentColor}
            />
          </div>
        )}

        {/* Type label */}
        <div
          className="mb-4 px-4 py-1.5 rounded-full text-[10px] font-[700] uppercase tracking-[0.15em]"
          style={{
            background: colors.glow,
            color: accentColor,
            border: `1px solid ${colors.border}`,
          }}
        >
          {announcement.type.replace('_', ' ')}
        </div>

        {/* Title */}
        <h2
          className="mb-3 text-[32px] font-[800] leading-[1.1] tracking-[-0.03em] md:text-[44px] lg:text-[52px]"
          style={{ color: '#F0F0F0' }}
        >
          {announcement.title}
        </h2>

        {/* Subtitle - large accent text */}
        {announcement.subtitle && (
          <div
            className="mb-4 text-[40px] font-[800] leading-none tracking-[-0.02em] md:text-[56px] lg:text-[72px]"
            style={{
              color: accentColor,
              textShadow: `0 0 40px ${colors.glow}`,
            }}
          >
            {announcement.subtitle}
          </div>
        )}

        {/* Description */}
        {announcement.description && (
          <p className="mb-8 max-w-[480px] text-[14px] leading-[1.7] text-[#888888]">
            {announcement.description}
          </p>
        )}

        {/* CTA Button */}
        {announcement.ctaText && announcement.ctaLink && (
          <Link
            to={announcement.ctaLink}
            className="inline-flex items-center gap-2 rounded-lg px-8 py-3.5 text-[12px] font-[700] uppercase tracking-[0.1em] transition-all duration-200 hover:brightness-110"
            style={{
              background: accentColor,
              color: '#0D0D0D',
              boxShadow: `0 0 24px ${colors.glow}`,
            }}
          >
            {announcement.ctaText}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}

        {/* Decorative accent line */}
        <div
          className="absolute bottom-8 left-1/2 h-[2px] w-16 -translate-x-1/2 rounded-full"
          style={{ background: accentColor, opacity: 0.4 }}
        />
      </div>

      {/* Corner decorations */}
      <div
        className="absolute top-0 left-0 h-24 w-[1px]"
        style={{ background: `linear-gradient(180deg, ${colors.border} 0%, transparent 100%)` }}
      />
      <div
        className="absolute top-0 left-0 h-[1px] w-24"
        style={{ background: `linear-gradient(90deg, ${colors.border} 0%, transparent 100%)` }}
      />
      <div
        className="absolute bottom-0 right-0 h-24 w-[1px]"
        style={{ background: `linear-gradient(0deg, ${colors.border} 0%, transparent 100%)` }}
      />
      <div
        className="absolute bottom-0 right-0 h-[1px] w-24"
        style={{ background: `linear-gradient(270deg, ${colors.border} 0%, transparent 100%)` }}
      />
    </div>
  );
};
