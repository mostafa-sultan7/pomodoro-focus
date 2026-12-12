/** Per-app identity. Every storage key and the database name derive from this. */
export const APP_CONFIG = {
  name: 'Pomodoro Focus',
  storagePrefix: 'pomodoro-focus',
  databaseName: 'pomodoro-focus.db',
  accent: {
    light: '#E11D48',
    lightSoft: '#FFE4E6',
    dark: '#FDA4AF',
    darkSoft: '#3F1520',
  },
} as const;
