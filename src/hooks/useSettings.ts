import { usePreference } from '@/hooks/usePreference';

export function useOnboardingDone() {
  return usePreference<boolean>('onboardingDone', false);
}

/** 0 = Sunday, 1 = Monday */
export function useWeekStart() {
  return usePreference<number>('weekStart', 1);
}
