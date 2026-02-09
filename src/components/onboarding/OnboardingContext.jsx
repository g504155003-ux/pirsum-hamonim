import React, { createContext, useContext, useState, useEffect } from 'react';

const OnboardingContext = createContext();

export const useOnboarding = () => useContext(OnboardingContext);

export const OnboardingProvider = ({ children }) => {
  const [seenFeatures, setSeenFeatures] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('onboarding_seen')) || [];
    } catch { return []; }
  });
  const [activeTour, setActiveTour] = useState(null); 
  // activeTour structure: { id: string, steps: Array<{ target: string, title: string, content: string, placement?: string }>, currentStepIndex: number }

  const markAsSeen = (featureId) => {
    if (!seenFeatures.includes(featureId)) {
      const newSeen = [...seenFeatures, featureId];
      setSeenFeatures(newSeen);
      localStorage.setItem('onboarding_seen', JSON.stringify(newSeen));
    }
  };

  const startTour = (tourId, steps) => {
    if (seenFeatures.includes(tourId)) return;
    setActiveTour({ id: tourId, steps, currentStepIndex: 0 });
  };

  const nextStep = () => {
    if (!activeTour) return;
    if (activeTour.currentStepIndex < activeTour.steps.length - 1) {
      setActiveTour(prev => ({ ...prev, currentStepIndex: prev.currentStepIndex + 1 }));
    } else {
      completeTour();
    }
  };

  const prevStep = () => {
    if (!activeTour || activeTour.currentStepIndex === 0) return;
    setActiveTour(prev => ({ ...prev, currentStepIndex: prev.currentStepIndex - 1 }));
  };

  const completeTour = () => {
    if (activeTour) markAsSeen(activeTour.id);
    setActiveTour(null);
  };

  const skipTour = () => {
     if (activeTour) markAsSeen(activeTour.id); // Mark as seen so it doesn't pop up again automatically
     setActiveTour(null);
  };

  const resetTour = (tourId) => {
     const newSeen = seenFeatures.filter(id => id !== tourId);
     setSeenFeatures(newSeen);
     localStorage.setItem('onboarding_seen', JSON.stringify(newSeen));
  };

  return (
    <OnboardingContext.Provider value={{ 
        seenFeatures, 
        markAsSeen, 
        activeTour, 
        startTour, 
        nextStep, 
        prevStep, 
        completeTour, 
        skipTour,
        resetTour
    }}>
      {children}
    </OnboardingContext.Provider>
  );
};