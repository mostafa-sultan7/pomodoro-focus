/**
 * Pomodoro timer engine. Pure functions only.
 *
 * The source of truth is a timestamp (`endsAt`, epoch ms) while running, and
 * `remainingMs` while idle or paused. Remaining time is always derived from
 * `now - endsAt`, never from counting interval ticks, so the timer stays
 * correct after the app is backgrounded, suspended or the device restarts.
 */

export type Phase = 'focus' | 'short' | 'long';
export type TimerStatus = 'idle' | 'running' | 'paused';
export type TimerSound = 'chime' | 'bell' | 'digital' | 'none';
export type BackgroundSound = 'none' | 'rain' | 'white' | 'brown';

export interface TimerSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  notificationsEnabled: boolean;
  notificationSound: boolean;
  timerSound: TimerSound;
  backgroundSound: BackgroundSound;
  backgroundVolume: number;
}

export const DEFAULT_SETTINGS: TimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  notificationsEnabled: true,
  notificationSound: true,
  timerSound: 'chime',
  backgroundSound: 'none',
  backgroundVolume: 0.5,
};

export const LIMITS = {
  focusMinutes: { min: 1, max: 180 },
  shortBreakMinutes: { min: 1, max: 60 },
  longBreakMinutes: { min: 1, max: 120 },
  sessionsBeforeLongBreak: { min: 2, max: 12 },
} as const;

/** Focus shorter than this is not written to history (avoids accidental taps). */
export const MIN_RECORD_MS = 60_000;

export interface TimerState {
  phase: Phase;
  status: TimerStatus;
  /** Full length of the current phase. */
  durationMs: number;
  /** When the running phase ends (epoch ms); null unless running. */
  endsAt: number | null;
  /** Remaining time while idle or paused. */
  remainingMs: number;
  /** When the current phase was first started (epoch ms); null if not started. */
  phaseStartedAt: number | null;
  /** Focus sessions completed in the current cycle (resets after a long break). */
  focusCount: number;
  taskTitle: string;
}

export interface FinishedFocus {
  startedAt: number;
  endedAt: number;
  focusedMs: number;
  /** Planned length of the session. */
  plannedMs: number;
  taskTitle: string;
  status: 'completed' | 'cancelled';
}

export interface PhaseEnd {
  phase: Phase;
  /** Phase that follows. */
  next: Phase;
  endedAt: number;
  /** Whether the next phase started automatically. */
  autoStarted: boolean;
}

export const PHASE_LABEL: Record<Phase, string> = { focus: 'Focus', short: 'Short break', long: 'Long break' };

function clampInt(v: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
}

/** Repairs settings loaded from storage so bad values can never break the timer. */
export function sanitizeSettings(raw: Partial<TimerSettings> | null | undefined): TimerSettings {
  const s = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
  const sounds: TimerSound[] = ['chime', 'bell', 'digital', 'none'];
  const bgs: BackgroundSound[] = ['none', 'rain', 'white', 'brown'];
  return {
    focusMinutes: clampInt(s.focusMinutes, LIMITS.focusMinutes.min, LIMITS.focusMinutes.max, DEFAULT_SETTINGS.focusMinutes),
    shortBreakMinutes: clampInt(s.shortBreakMinutes, LIMITS.shortBreakMinutes.min, LIMITS.shortBreakMinutes.max, DEFAULT_SETTINGS.shortBreakMinutes),
    longBreakMinutes: clampInt(s.longBreakMinutes, LIMITS.longBreakMinutes.min, LIMITS.longBreakMinutes.max, DEFAULT_SETTINGS.longBreakMinutes),
    sessionsBeforeLongBreak: clampInt(s.sessionsBeforeLongBreak, LIMITS.sessionsBeforeLongBreak.min, LIMITS.sessionsBeforeLongBreak.max, DEFAULT_SETTINGS.sessionsBeforeLongBreak),
    autoStartBreaks: !!s.autoStartBreaks,
    autoStartFocus: !!s.autoStartFocus,
    notificationsEnabled: !!s.notificationsEnabled,
    notificationSound: !!s.notificationSound,
    timerSound: sounds.includes(s.timerSound) ? s.timerSound : DEFAULT_SETTINGS.timerSound,
    backgroundSound: bgs.includes(s.backgroundSound) ? s.backgroundSound : DEFAULT_SETTINGS.backgroundSound,
    backgroundVolume: Number.isFinite(s.backgroundVolume) ? Math.min(1, Math.max(0, s.backgroundVolume)) : DEFAULT_SETTINGS.backgroundVolume,
  };
}

export function phaseDurationMs(phase: Phase, s: TimerSettings): number {
  const minutes = phase === 'focus' ? s.focusMinutes : phase === 'short' ? s.shortBreakMinutes : s.longBreakMinutes;
  return minutes * 60_000;
}

export function createTimer(s: TimerSettings, phase: Phase = 'focus', focusCount = 0, taskTitle = ''): TimerState {
  const d = phaseDurationMs(phase, s);
  return { phase, status: 'idle', durationMs: d, endsAt: null, remainingMs: d, phaseStartedAt: null, focusCount, taskTitle };
}

export function remainingMs(state: TimerState, now: number): number {
  if (state.status === 'running' && state.endsAt !== null) return Math.max(0, state.endsAt - now);
  return Math.max(0, state.remainingMs);
}

export function elapsedMs(state: TimerState, now: number): number {
  return Math.max(0, state.durationMs - remainingMs(state, now));
}

export function progress(state: TimerState, now: number): number {
  return state.durationMs > 0 ? Math.min(1, elapsedMs(state, now) / state.durationMs) : 0;
}

/** Starts from idle or resumes from paused. */
export function start(state: TimerState, now: number): TimerState {
  if (state.status === 'running') return state;
  const remaining = state.remainingMs > 0 ? state.remainingMs : state.durationMs;
  return { ...state, status: 'running', endsAt: now + remaining, phaseStartedAt: state.phaseStartedAt ?? now };
}

export function pause(state: TimerState, now: number): TimerState {
  if (state.status !== 'running') return state;
  return { ...state, status: 'paused', remainingMs: remainingMs(state, now), endsAt: null };
}

export function nextPhase(phase: Phase, focusCount: number, s: TimerSettings): { phase: Phase; focusCount: number } {
  if (phase === 'focus') {
    const count = focusCount + 1;
    return { phase: count >= s.sessionsBeforeLongBreak ? 'long' : 'short', focusCount: count };
  }
  return { phase: 'focus', focusCount: phase === 'long' ? 0 : focusCount };
}

function shouldAutoStart(next: Phase, s: TimerSettings): boolean {
  return next === 'focus' ? s.autoStartFocus : s.autoStartBreaks;
}

/** Moves to the phase after the current one, starting it at `at` if auto-start applies. */
function moveOn(state: TimerState, s: TimerSettings, at: number): { state: TimerState; end: PhaseEnd } {
  const n = nextPhase(state.phase, state.focusCount, s);
  const auto = shouldAutoStart(n.phase, s);
  let next = createTimer(s, n.phase, n.focusCount, state.taskTitle);
  if (auto) next = { ...next, status: 'running', endsAt: at + next.durationMs, phaseStartedAt: at };
  return { state: next, end: { phase: state.phase, next: n.phase, endedAt: at, autoStarted: auto } };
}

/**
 * Catches the timer up to `now`: completes every phase whose end time has
 * passed (several, if phases auto-started while the app was closed).
 */
export function advance(state: TimerState, s: TimerSettings, now: number): { state: TimerState; ended: PhaseEnd[]; focus: FinishedFocus[] } {
  const ended: PhaseEnd[] = [];
  const focus: FinishedFocus[] = [];
  let cur = state;
  for (let guard = 0; guard < 500 && cur.status === 'running' && cur.endsAt !== null && cur.endsAt <= now; guard++) {
    const endAt = cur.endsAt;
    if (cur.phase === 'focus') {
      focus.push({ startedAt: cur.phaseStartedAt ?? endAt - cur.durationMs, endedAt: endAt, focusedMs: cur.durationMs, plannedMs: cur.durationMs, taskTitle: cur.taskTitle, status: 'completed' });
    }
    const r = moveOn(cur, s, endAt);
    ended.push(r.end);
    cur = r.state;
  }
  return { state: cur, ended, focus };
}

/**
 * Ends the current phase now. A focus session is recorded as completed with
 * the time actually spent; it must have run for at least MIN_RECORD_MS
 * (otherwise nothing changes; use reset instead). A break is simply skipped.
 */
export function finishEarly(state: TimerState, s: TimerSettings, now: number): { state: TimerState; end: PhaseEnd | null; focus: FinishedFocus | null } {
  if (state.status === 'idle' && state.phase === 'focus') return { state, end: null, focus: null };
  const spent = elapsedMs(state, now);
  if (state.phase === 'focus' && spent < MIN_RECORD_MS) return { state, end: null, focus: null };
  const focus: FinishedFocus | null =
    state.phase === 'focus' ? { startedAt: state.phaseStartedAt ?? now - spent, endedAt: now, focusedMs: spent, plannedMs: state.durationMs, taskTitle: state.taskTitle, status: 'completed' } : null;
  const r = moveOn(state, s, now);
  return { state: r.state, end: r.end, focus };
}

export function canFinishEarly(state: TimerState, now: number): boolean {
  if (state.phase !== 'focus') return true;
  return state.status !== 'idle' && elapsedMs(state, now) >= MIN_RECORD_MS;
}

/** Cancels the current phase and returns to its full length. Focus time spent is recorded as cancelled. */
export function reset(state: TimerState, s: TimerSettings, now: number): { state: TimerState; focus: FinishedFocus | null } {
  const spent = elapsedMs(state, now);
  const focus =
    state.phase === 'focus' && state.phaseStartedAt !== null && spent >= MIN_RECORD_MS
      ? { startedAt: state.phaseStartedAt, endedAt: now, focusedMs: spent, plannedMs: state.durationMs, taskTitle: state.taskTitle, status: 'cancelled' as const }
      : null;
  return { state: createTimer(s, state.phase, state.focusCount, state.taskTitle), focus };
}

/** Switches phase manually; only allowed while nothing is in progress. */
export function selectPhase(state: TimerState, s: TimerSettings, phase: Phase): TimerState {
  if (state.status !== 'idle') return state;
  return createTimer(s, phase, state.focusCount, state.taskTitle);
}

/** Applies new durations to an idle timer; a running or paused phase keeps its length. */
export function applySettings(state: TimerState, s: TimerSettings): TimerState {
  const focusCount = Math.min(state.focusCount, s.sessionsBeforeLongBreak - 1 + (state.phase === 'long' ? 1 : 0));
  if (state.status !== 'idle') return { ...state, focusCount };
  return createTimer(s, state.phase, focusCount, state.taskTitle);
}

/**
 * Phase ends to schedule notifications for: the current end and, where the
 * next phases start automatically, the ones after it.
 */
export function upcomingEnds(state: TimerState, s: TimerSettings, max = 6): PhaseEnd[] {
  const out: PhaseEnd[] = [];
  let cur = state;
  while (out.length < max && cur.status === 'running' && cur.endsAt !== null) {
    const r = moveOn(cur, s, cur.endsAt);
    out.push(r.end);
    cur = r.state;
  }
  return out;
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function notificationText(end: PhaseEnd, s: TimerSettings): { title: string; body: string } {
  if (end.phase === 'focus') {
    const len = end.next === 'long' ? s.longBreakMinutes : s.shortBreakMinutes;
    return {
      title: 'Focus session complete',
      body: end.autoStarted ? `Your ${len}-minute ${end.next === 'long' ? 'long ' : ''}break has started.` : `Time for a ${len}-minute ${end.next === 'long' ? 'long ' : ''}break.`,
    };
  }
  return { title: 'Break is over', body: end.autoStarted ? 'Your next focus session has started.' : 'Ready for the next focus session?' };
}
