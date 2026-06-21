import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const CYCLE: Array<'dark' | 'light' | 'system'> = ['dark', 'light', 'system'];
const ICONS = { dark: Moon, light: Sun, system: Monitor };
const LABELS = { dark: 'Dark', light: 'Light', system: 'System' };

export const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { theme, setTheme } = useTheme();

  const next = () => {
    const idx = CYCLE.indexOf(theme);
    setTheme(CYCLE[(idx + 1) % CYCLE.length]);
  };

  const Icon = ICONS[theme];

  return (
    <button
      onClick={next}
      aria-label={`Theme: ${LABELS[theme]}. Click to change.`}
      title={`Theme: ${LABELS[theme]}`}
      className={`flex items-center justify-center h-8 w-8 rounded-lg border border-border-default bg-bg-card
        text-text-metadata hover:text-text-heading hover:border-border-hover
        transition-colors active:scale-95 ${className}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
};
