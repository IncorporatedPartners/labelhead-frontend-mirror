import React, { createContext, useContext } from 'react';
import { useTour, type UseTourReturn } from '../hooks/useTour';
import { OnboardingTour } from '../components/OnboardingTour';

const TourContext = createContext<UseTourReturn | null>(null);

export const TourProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const tour = useTour();

  return (
    <TourContext.Provider value={tour}>
      {children}
      <OnboardingTour
        active={tour.active}
        step={tour.step}
        currentStep={tour.currentStep}
        totalSteps={tour.totalSteps}
        onNext={tour.nextStep}
        onPrev={tour.prevStep}
        onSkip={tour.skipTour}
      />
    </TourContext.Provider>
  );
};

export function useTourContext(): UseTourReturn {
  const ctx = useContext(TourContext);
  if (!ctx) {
    throw new Error('useTourContext must be used within a TourProvider');
  }
  return ctx;
}
