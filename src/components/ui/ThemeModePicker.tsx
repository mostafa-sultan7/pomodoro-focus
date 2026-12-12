import React from 'react';

import { useTheme, type ThemeMode } from '@/theme/ThemeProvider';

import { SegmentedControl } from './primitives';

const OPTIONS: readonly { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function ThemeModePicker() {
  const { mode, setMode } = useTheme();
  return <SegmentedControl label="Appearance" value={mode} options={OPTIONS} onChange={setMode} />;
}
