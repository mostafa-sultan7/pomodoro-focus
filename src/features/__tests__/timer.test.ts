import {
  DEFAULT_SETTINGS,
  MIN_RECORD_MS,
  advance,
  applySettings,
  canFinishEarly,
  createTimer,
  elapsedMs,
  finishEarly,
  formatClock,
  nextPhase,
  notificationText,
  pause,
  progress,
  remainingMs,
  reset,
  sanitizeSettings,
  selectPhase,
  start,
  upcomingEnds,
  type TimerSettings,
} from '../timer';

const MIN = 60_000;
const T0 = Date.UTC(2026, 2, 10, 9, 0, 0);
const S: TimerSettings = { ...DEFAULT_SETTINGS, autoStartBreaks: false, autoStartFocus: false };

describe('timestamps, not ticks', () => {
  it('derives remaining time from endsAt', () => {
    const t = start(createTimer(S), T0);
    expect(t.endsAt).toBe(T0 + 25 * MIN);
    expect(remainingMs(t, T0 + 10 * MIN)).toBe(15 * MIN);
    expect(remainingMs(t, T0 + 99 * MIN)).toBe(0);
    expect(progress(t, T0 + 12.5 * MIN)).toBe(0.5);
  });

  it('pauses and resumes without losing or gaining time', () => {
    let t = start(createTimer(S), T0);
    t = pause(t, T0 + 5 * MIN);
    expect(t).toMatchObject({ status: 'paused', remainingMs: 20 * MIN, endsAt: null });
    // An hour in the background while paused changes nothing.
    expect(remainingMs(t, T0 + 65 * MIN)).toBe(20 * MIN);
    t = start(t, T0 + 65 * MIN);
    expect(t.endsAt).toBe(T0 + 85 * MIN);
    expect(t.phaseStartedAt).toBe(T0);
    expect(elapsedMs(t, T0 + 70 * MIN)).toBe(10 * MIN);
  });

  it('start and pause are idempotent', () => {
    const t = start(createTimer(S), T0);
    expect(start(t, T0 + MIN)).toBe(t);
    const p = pause(t, T0 + MIN);
    expect(pause(p, T0 + 2 * MIN)).toBe(p);
  });
});

describe('cycle', () => {
  it('uses a long break after the configured number of focus sessions', () => {
    expect(nextPhase('focus', 0, S)).toEqual({ phase: 'short', focusCount: 1 });
    expect(nextPhase('focus', 3, S)).toEqual({ phase: 'long', focusCount: 4 });
    expect(nextPhase('short', 2, S)).toEqual({ phase: 'focus', focusCount: 2 });
    expect(nextPhase('long', 4, S)).toEqual({ phase: 'focus', focusCount: 0 });
  });
});

describe('advance', () => {
  it('completes a focus session and waits for the break when auto-start is off', () => {
    const t = start(createTimer(S, 'focus', 0, 'Write report'), T0);
    const r = advance(t, S, T0 + 30 * MIN);
    expect(r.focus).toEqual([{ startedAt: T0, endedAt: T0 + 25 * MIN, focusedMs: 25 * MIN, plannedMs: 25 * MIN, taskTitle: 'Write report', status: 'completed' }]);
    expect(r.ended).toEqual([{ phase: 'focus', next: 'short', endedAt: T0 + 25 * MIN, autoStarted: false }]);
    expect(r.state).toMatchObject({ phase: 'short', status: 'idle', remainingMs: 5 * MIN, focusCount: 1, taskTitle: 'Write report' });
  });

  it('does nothing before the end time', () => {
    const t = start(createTimer(S), T0);
    const r = advance(t, S, T0 + 24 * MIN);
    expect(r.state).toBe(t);
    expect(r.ended).toEqual([]);
  });

  it('catches up through several auto-started phases after a long absence', () => {
    const auto = { ...S, autoStartBreaks: true, autoStartFocus: true };
    const t = start(createTimer(auto), T0);
    // focus 25 → short 5 → focus 25 → short 5 → (at 60 min) focus running until 85
    const r = advance(t, auto, T0 + 70 * MIN);
    expect(r.ended.map((e) => e.phase)).toEqual(['focus', 'short', 'focus', 'short']);
    expect(r.focus).toHaveLength(2);
    expect(r.focus[1]).toMatchObject({ startedAt: T0 + 30 * MIN, endedAt: T0 + 55 * MIN });
    expect(r.state).toMatchObject({ phase: 'focus', status: 'running', endsAt: T0 + 85 * MIN, focusCount: 2 });
    expect(remainingMs(r.state, T0 + 70 * MIN)).toBe(15 * MIN);
  });

  it('auto-starts breaks but stops before the next focus by default', () => {
    const t = start(createTimer(DEFAULT_SETTINGS), T0);
    const r = advance(t, DEFAULT_SETTINGS, T0 + 600 * MIN);
    expect(r.ended.map((e) => e.phase)).toEqual(['focus', 'short']);
    expect(r.state).toMatchObject({ phase: 'focus', status: 'idle', focusCount: 1 });
  });

  it('runs a full cycle into a long break and resets the count', () => {
    const auto = { ...S, autoStartBreaks: true, autoStartFocus: true, sessionsBeforeLongBreak: 2 };
    const t = start(createTimer(auto), T0);
    // focus25, short5, focus25, long15 → 70 min, then focus
    const r = advance(t, auto, T0 + 71 * MIN);
    expect(r.ended.map((e) => `${e.phase}>${e.next}`)).toEqual(['focus>short', 'short>focus', 'focus>long', 'long>focus']);
    expect(r.state).toMatchObject({ phase: 'focus', focusCount: 0, endsAt: T0 + 95 * MIN });
  });
});

describe('finishEarly and reset', () => {
  it('records actual focus time when finishing early', () => {
    const t = start(createTimer(S), T0);
    expect(canFinishEarly(t, T0 + 30_000)).toBe(false);
    expect(finishEarly(t, S, T0 + 30_000).state).toBe(t);
    const r = finishEarly(t, S, T0 + 10 * MIN);
    expect(r.focus).toMatchObject({ focusedMs: 10 * MIN, status: 'completed' });
    expect(r.state).toMatchObject({ phase: 'short', status: 'idle', focusCount: 1 });
  });

  it('skips a break without recording anything', () => {
    const t = start(createTimer(S, 'short', 1), T0);
    expect(canFinishEarly(t, T0)).toBe(true);
    const r = finishEarly(t, S, T0 + MIN);
    expect(r.focus).toBeNull();
    expect(r.state).toMatchObject({ phase: 'focus', focusCount: 1 });
  });

  it('records a cancelled session on reset after at least a minute', () => {
    let t = start(createTimer(S, 'focus', 2, 'Read'), T0);
    t = pause(t, T0 + 7 * MIN);
    const r = reset(t, S, T0 + 20 * MIN);
    expect(r.focus).toEqual({ startedAt: T0, endedAt: T0 + 20 * MIN, focusedMs: 7 * MIN, plannedMs: 25 * MIN, taskTitle: 'Read', status: 'cancelled' });
    expect(r.state).toMatchObject({ phase: 'focus', status: 'idle', remainingMs: 25 * MIN, focusCount: 2, phaseStartedAt: null });
    expect(reset(start(createTimer(S), T0), S, T0 + MIN_RECORD_MS - 1).focus).toBeNull();
  });
});

describe('phase selection and settings', () => {
  it('only switches phase while idle', () => {
    const idle = createTimer(S);
    expect(selectPhase(idle, S, 'long')).toMatchObject({ phase: 'long', remainingMs: 15 * MIN });
    const running = start(idle, T0);
    expect(selectPhase(running, S, 'long')).toBe(running);
  });

  it('applies new durations to an idle timer but not a running one', () => {
    const longer = { ...S, focusMinutes: 50 };
    expect(applySettings(createTimer(S), longer).remainingMs).toBe(50 * MIN);
    const running = start(createTimer(S), T0);
    expect(applySettings(running, longer).endsAt).toBe(running.endsAt);
  });

  it('repairs invalid stored settings', () => {
    const s = sanitizeSettings({ focusMinutes: 0, shortBreakMinutes: 999, sessionsBeforeLongBreak: Number.NaN, timerSound: 'kazoo' as never, backgroundVolume: 4 });
    expect(s).toMatchObject({ focusMinutes: 1, shortBreakMinutes: 60, sessionsBeforeLongBreak: 4, timerSound: 'chime', backgroundVolume: 1 });
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });
});

describe('notifications', () => {
  it('lists upcoming phase ends while phases auto-start', () => {
    const t = start(createTimer(DEFAULT_SETTINGS), T0);
    const ends = upcomingEnds(t, DEFAULT_SETTINGS);
    expect(ends.map((e) => [e.phase, e.endedAt - T0])).toEqual([
      ['focus', 25 * MIN],
      ['short', 30 * MIN],
    ]);
    expect(upcomingEnds(createTimer(S), S)).toEqual([]);
  });

  it('writes clear messages', () => {
    expect(notificationText({ phase: 'focus', next: 'long', endedAt: 0, autoStarted: true }, S).body).toBe('Your 15-minute long break has started.');
    expect(notificationText({ phase: 'short', next: 'focus', endedAt: 0, autoStarted: false }, S)).toEqual({ title: 'Break is over', body: 'Ready for the next focus session?' });
  });
});

describe('formatClock', () => {
  it('rounds up to whole seconds', () => {
    expect(formatClock(25 * MIN)).toBe('25:00');
    expect(formatClock(59_001)).toBe('01:00');
    expect(formatClock(1)).toBe('00:01');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(125 * MIN)).toBe('2:05:00');
  });
});
