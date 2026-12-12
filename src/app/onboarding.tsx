import React from 'react';

import { Onboarding, type OnboardingSlide } from '@/components/ui';
import slides from '@/data/onboarding.json';
import { useOnboardingDone } from '@/hooks/useSettings';

export default function OnboardingScreen() {
  const [, setDone] = useOnboardingDone();
  return <Onboarding slides={slides as OnboardingSlide[]} onDone={() => setDone(true)} />;
}
