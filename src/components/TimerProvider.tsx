import { useSQLiteContext } from 'expo-sqlite';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { recordSessions } from '@/db/repositories';
import {
  advance,
  applySettings,
  createTimer,
  finishEarly as engineFinishEarly,
  pause as enginePause,
  remainingMs,
  reset as engineReset,
  sanitizeSettings,
  selectPhase as engineSelectPhase,
  start as engineStart,
  type FinishedFocus,
  type Phase,
  type PhaseEnd,
  type TimerSettings,
  type TimerState,
} from '@/features/timer';
import { usePreference } from '@/hooks/usePreference';
import { readJSON, writeJSON } from '@/lib/storage';
import { ensureNotificationPermission } from '@/services/notifications';
import { playTimerSound, setBackgroundSound } from '@/services/sounds';
import { syncTimerNotifications } from '@/services/timerNotifications';

const STATE_KEY = 'timerState';

function isTimerState(v: unknown): v is TimerState {
  const s = v as TimerState | null;
  return (
    !!s &&
    ['focus', 'short', 'long'].includes(s.phase) &&
    ['idle', 'running', 'paused'].includes(s.status) &&
    typeof s.durationMs === 'number' &&
    typeof s.remainingMs === 'number' &&
    typeof s.focusCount === 'number' &&
    typeof s.taskTitle === 'string' &&
    (s.status !== 'running' || typeof s.endsAt === 'number')
  );
}

interface TimerContextValue {
  ready: boolean;
  state: TimerState;
  settings: TimerSettings;
  /** Current time, refreshed several times a second while running (for display only). */
  now: number;
  /** Bumps whenever sessions are written, so history and stats can reload. */
  sessionsVersion: number;
  notificationsDenied: boolean;
  start: () => Promise<void>;
  pause: () => Promise<void>;
  reset: () => Promise<FinishedFocus | null>;
  finishEarly: () => Promise<void>;
  selectPhase: (p: Phase) => Promise<void>;
  setTaskTitle: (t: string) => void;
  updateSettings: (patch: Partial<TimerSettings>) => Promise<void>;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function useTimer(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used inside TimerProvider');
  return ctx;
}

/**
 * Owns the timer. All changes go through `commit`, which persists the state,
 * writes finished sessions, plays the end sound and reschedules notifications.
 */
export function TimerProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [rawSettings, setRawSettings, settingsReady] = usePreference<Partial<TimerSettings>>('timerSettings', {});
  const settings = useMemo(() => sanitizeSettings(rawSettings), [rawSettings]);
  const [state, setState] = useState<TimerState>(() => createTimer(settings));
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [sessionsVersion, setSessionsVersion] = useState(0);
  const [notificationsDenied, setDenied] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const stateRef = useRef(state);
  const settingsRef = useRef(settings);
  stateRef.current = state;
  settingsRef.current = settings;

  const commit = useCallback(
    async (next: TimerState, ended: readonly PhaseEnd[] = [], focus: readonly (FinishedFocus | null)[] = [], opts: { sound?: boolean } = {}) => {
      const s = settingsRef.current;
      stateRef.current = next;
      setState(next);
      setNow(Date.now());
      await writeJSON(STATE_KEY, next);
      const done = focus.filter((f): f is FinishedFocus => !!f);
      if (done.length) {
        try {
          await recordSessions(db, done);
        } finally {
          setSessionsVersion((v) => v + 1);
        }
      }
      // Only play the sound for an end that just happened, not one caught up on later.
      const last = ended.at(-1);
      if (opts.sound !== false && last && Date.now() - last.endedAt < 10_000 && AppState.currentState === 'active') void playTimerSound(s.timerSound);
      await syncTimerNotifications(next, s).catch(() => undefined);
    },
    [db],
  );

  const catchUp = useCallback(async () => {
    const r = advance(stateRef.current, settingsRef.current, Date.now());
    if (r.ended.length) await commit(r.state, r.ended, r.focus);
  }, [commit]);

  // Restore the saved timer once settings are known, catching up on anything that ended meanwhile.
  useEffect(() => {
    if (!settingsReady || loaded) return;
    let alive = true;
    void (async () => {
      const saved = await readJSON<unknown>(STATE_KEY, null);
      const base = isTimerState(saved) ? saved : createTimer(settingsRef.current);
      const r = advance(base, settingsRef.current, Date.now());
      if (!alive) return;
      setLoaded(true);
      await commit(r.state, r.ended, r.focus, { sound: false });
    })();
    return () => {
      alive = false;
    };
  }, [settingsReady, loaded, commit]);

  // Repaint while running, and complete the phase as soon as it reaches zero.
  useEffect(() => {
    if (!loaded || state.status !== 'running' || !appActive) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (remainingMs(stateRef.current, t) <= 0) void catchUp();
    }, 250);
    return () => clearInterval(id);
  }, [loaded, state.status, state.endsAt, appActive, catchUp]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s: AppStateStatus) => {
      setAppActive(s === 'active');
      if (s === 'active') void catchUp();
    });
    return () => sub.remove();
  }, [catchUp]);

  // Background sound plays only during a running focus session while the app is open.
  useEffect(() => {
    const on = loaded && appActive && state.status === 'running' && state.phase === 'focus';
    void setBackgroundSound(on ? settings.backgroundSound : 'none', settings.backgroundVolume);
  }, [loaded, appActive, state.status, state.phase, settings.backgroundSound, settings.backgroundVolume]);

  const value = useMemo<TimerContextValue>(
    () => ({
      ready: loaded,
      state,
      settings,
      now,
      sessionsVersion,
      notificationsDenied,
      start: async () => {
        if (settingsRef.current.notificationsEnabled && Platform.OS !== 'web') {
          setDenied((await ensureNotificationPermission()) === 'denied');
        }
        await commit(engineStart(stateRef.current, Date.now()));
      },
      pause: async () => commit(enginePause(stateRef.current, Date.now())),
      reset: async () => {
        const r = engineReset(stateRef.current, settingsRef.current, Date.now());
        await commit(r.state, [], [r.focus]);
        return r.focus;
      },
      finishEarly: async () => {
        const r = engineFinishEarly(stateRef.current, settingsRef.current, Date.now());
        if (r.end) await commit(r.state, [], [r.focus]);
      },
      selectPhase: async (p) => commit(engineSelectPhase(stateRef.current, settingsRef.current, p)),
      setTaskTitle: (t) => {
        const next = { ...stateRef.current, taskTitle: t.slice(0, 80) };
        stateRef.current = next;
        setState(next);
        void writeJSON(STATE_KEY, next);
      },
      updateSettings: async (patch) => {
        const merged = sanitizeSettings({ ...settingsRef.current, ...patch });
        settingsRef.current = merged;
        setRawSettings(merged);
        await commit(applySettings(stateRef.current, merged));
      },
    }),
    [loaded, state, settings, now, sessionsVersion, notificationsDenied, commit, setRawSettings],
  );

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}
