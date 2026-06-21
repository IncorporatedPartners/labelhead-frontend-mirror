import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export interface TourStep {
  id: string;
  targetSelector: string;
  heading: string;
  body: string;
  scrollTo: boolean;
  desktopPosition: 'above' | 'below' | 'left' | 'right' | 'auto';
  /** Navigate to this route before showing this step */
  navigateBefore?: string;
  /** Navigation to perform when Next is clicked, before advancing */
  navigateOnNext?: string;
  /** Custom label for the Next button */
  nextLabel?: string;
  /** Whether this is the final step */
  isFinal?: boolean;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'prize-pool-banner',
    targetSelector: '[data-tour="prize-pool-banner"]',
    heading: 'Three competitions. One roster.',
    body: 'The clock is always running. Sign five artists and compete across every tier simultaneously — daily, weekly, all season. The most accurate label wins.',
    scrollTo: true,
    desktopPosition: 'auto',
    navigateBefore: '/home',
  },
  {
    id: 'hero-carousel',
    targetSelector: '[data-tour="hero-carousel"]',
    heading: 'The competition is already running.',
    body: "These are the artists everyone's watching right now. The standings are live. Every other label is already making calls.",
    scrollTo: true,
    desktopPosition: 'auto',
  },
  {
    id: 'staff-section',
    targetSelector: '[data-tour="staff-section"]',
    heading: 'Your staff has been working.',
    body: 'Jordan tracks early streaming signals. Malik monitors the press. They surface what\'s worth signing before the market prices it in.',
    scrollTo: true,
    desktopPosition: 'auto',
    navigateBefore: '/market',
  },
  {
    id: 'jordan-tip',
    targetSelector: '[data-tour="jordan-tip"]',
    heading: 'Jordan flagged this one.',
    body: "The research is done. Whether you sign is on you.",
    scrollTo: true,
    desktopPosition: 'auto',
  },
  {
    id: 'artist-hero',
    targetSelector: '[data-tour="artist-hero"]',
    heading: 'Everything you need to make the call.',
    body: "The numbers, the trajectory, what the press is saying. No excuses after this.",
    scrollTo: true,
    desktopPosition: 'auto',
    navigateBefore: '/artists/drake',
  },
  {
    id: 'momentum-drivers',
    targetSelector: '[data-tour="momentum-drivers"]',
    heading: 'Momentum, decoded.',
    body: "Acceleration tracks the climb. Cultural Gravity tracks the noise. Longevity tracks whether it sticks. Together: Momentum — the number this entire competition runs on.",
    scrollTo: true,
    desktopPosition: 'auto',
  },
  {
    id: 'momentum-motion-bridge',
    targetSelector: '[data-tour="momentum-motion-bridge"]',
    heading: 'Momentum measures the artist. Motion measures the label.',
    body: "Multiply Momentum by your A&R Alpha — how early, how different your pick was — and you get Motion. Motion is what actually lands you on the leaderboard.",
    scrollTo: true,
    desktopPosition: 'auto',
  },
  {
    id: 'narrative-events',
    targetSelector: '[data-tour="narrative-events"]',
    heading: 'What the culture is saying.',
    body: "An interview, a feature, a feud — this is the raw material behind Cultural Gravity. Read it before you sign.",
    scrollTo: true,
    desktopPosition: 'auto',
  },
  {
    id: 'add-to-roster-btn',
    targetSelector: '[data-tour="add-to-roster-btn"]',
    heading: "Sign them. You're on record.",
    body: "Everything you've read ends here. The standings are public. Your record is permanent.",
    scrollTo: true,
    desktopPosition: 'auto',
  },
  {
    id: 'leaderboard-link',
    targetSelector: '[data-tour="leaderboard-link"]',
    heading: "The standings don't lie.",
    body: "Every label's Motion is public. Every call is on record. You either had it or you didn't.",
    scrollTo: false,
    desktopPosition: 'auto',
    nextLabel: 'Start competing',
    isFinal: true,
  },
];

export interface UseTourReturn {
  active: boolean;
  step: number;
  currentStep: TourStep | null;
  totalSteps: number;
  startTour: () => void;
  endTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  skipTour: () => void;
}

export function useTour(): UseTourReturn {
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const hasCheckedRef = useRef(false);

  const totalSteps = TOUR_STEPS.length;
  const currentStep = active ? TOUR_STEPS[step] ?? null : null;

  // Navigate to the required page when step changes
  useEffect(() => {
    if (!active || !currentStep?.navigateBefore) return;
    if (location.pathname !== currentStep.navigateBefore) {
      navigate(currentStep.navigateBefore);
    }
  }, [active, step, currentStep, location.pathname, navigate]);

  // Check onboarding status on mount — localStorage is the primary guard,
  // Supabase is a secondary sync. Tour only auto-starts if neither says completed.
  useEffect(() => {
    if (!user || hasCheckedRef.current) return;
    hasCheckedRef.current = true;

    // Fast path: localStorage already marked complete — don't even query
    const localKey = `lh_onboarding_done_${user.id}`;
    if (localStorage.getItem(localKey) === '1') return;

    (async () => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('onboarding_completed')
          .eq('id', user.id)
          .single();

        // If the query failed (column missing, network error, etc.) — do NOT start tour
        if (error) return;

        if (data?.onboarding_completed) {
          // Sync localStorage so future refreshes skip the query
          localStorage.setItem(localKey, '1');
        } else {
          setActive(true);
          setStep(0);
        }
      } catch {
        // Column may not exist yet — don't auto-start tour on error
      }
    })();
  }, [user]);

  const markComplete = useCallback(async () => {
    if (!user) return;

    // Always set localStorage so refreshes never re-trigger
    localStorage.setItem(`lh_onboarding_done_${user.id}`, '1');

    try {
      await supabase
        .from('users')
        .update({
          onboarding_completed: true,
          onboarding_completed_at: new Date().toISOString(),
        } as Record<string, unknown>)
        .eq('id', user.id);
    } catch {
      // Silently fail — localStorage is the primary guard
    }
  }, [user]);

  const endTour = useCallback(() => {
    setActive(false);
    setStep(0);
    markComplete();
  }, [markComplete]);

  const skipTour = useCallback(() => {
    endTour();
  }, [endTour]);

  const nextStep = useCallback(() => {
    const current = TOUR_STEPS[step];
    if (!current) return;

    if (current.isFinal) {
      endTour();
      if (current.navigateOnNext) {
        navigate(current.navigateOnNext);
      }
      return;
    }

    if (current.navigateOnNext) {
      navigate(current.navigateOnNext);
    }

    setStep((s) => Math.min(s + 1, totalSteps - 1));
  }, [step, totalSteps, navigate, endTour]);

  const prevStep = useCallback(() => {
    setStep((s) => Math.max(s - 1, 0));
  }, []);

  const startTour = useCallback(() => {
    setStep(0);
    setActive(true);
    // Navigate to the first step's page if needed
    const firstStep = TOUR_STEPS[0];
    if (firstStep?.navigateBefore && location.pathname !== firstStep.navigateBefore) {
      navigate(firstStep.navigateBefore);
    }
  }, [location.pathname, navigate]);

  return {
    active,
    step,
    currentStep,
    totalSteps,
    startTour,
    endTour,
    nextStep,
    prevStep,
    skipTour,
  };
}
