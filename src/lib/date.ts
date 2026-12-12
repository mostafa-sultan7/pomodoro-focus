/**
 * Date helpers built around local calendar days ("date keys", YYYY-MM-DD).
 * Day arithmetic is done in UTC on the key itself so DST changes and
 * time zones never shift a day boundary.
 */

export type DateKey = string;

const pad = (n: number) => String(n).padStart(2, '0');

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;
export const MONTH_SHORT = MONTH_NAMES.map((m) => m.slice(0, 3));
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** The local calendar day of a Date (defaults to now). */
export function toDateKey(date: Date = new Date()): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayKey(): DateKey {
  return toDateKey(new Date());
}

export function isValidDateKey(key: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo);
}

export function parts(key: DateKey): { year: number; month: number; day: number } {
  const [y, m, d] = key.split('-').map(Number);
  return { year: y ?? 1970, month: m ?? 1, day: d ?? 1 };
}

/** Local Date at midnight for a key. */
export function fromDateKey(key: DateKey): Date {
  const { year, month, day } = parts(key);
  return new Date(year, month - 1, day);
}

/** Local Date for a key at a given time (hours, minutes). */
export function atTime(key: DateKey, hours: number, minutes: number): Date {
  const { year, month, day } = parts(key);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

function toUTC(key: DateKey): number {
  const { year, month, day } = parts(key);
  return Date.UTC(year, month - 1, day);
}

function fromUTC(ms: number): DateKey {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addDays(key: DateKey, days: number): DateKey {
  return fromUTC(toUTC(key) + days * 86_400_000);
}

/** Adds calendar months, clamping the day (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(key: DateKey, months: number, anchorDay?: number): DateKey {
  const { year, month, day } = parts(key);
  const total = year * 12 + (month - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const d = Math.min(anchorDay ?? day, daysInMonth(ny, nm));
  return `${ny}-${pad(nm)}-${pad(d)}`;
}

export function addYears(key: DateKey, years: number): DateKey {
  return addMonths(key, years * 12);
}

/** Whole days from a to b (b - a). */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((toUTC(b) - toUTC(a)) / 86_400_000);
}

export function compareKeys(a: DateKey, b: DateKey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(key: DateKey): number {
  return new Date(toUTC(key)).getUTCDay();
}

export function startOfWeek(key: DateKey, weekStartsOn = 1): DateKey {
  const diff = (weekday(key) - weekStartsOn + 7) % 7;
  return addDays(key, -diff);
}

export function startOfMonth(key: DateKey): DateKey {
  const { year, month } = parts(key);
  return `${year}-${pad(month)}-01`;
}

export function endOfMonth(key: DateKey): DateKey {
  const { year, month } = parts(key);
  return `${year}-${pad(month)}-${pad(daysInMonth(year, month))}`;
}

export function monthKey(key: DateKey): string {
  return key.slice(0, 7);
}

/** Inclusive list of keys between a and b. */
export function rangeKeys(a: DateKey, b: DateKey): DateKey[] {
  const n = diffDays(a, b);
  if (n < 0) return [];
  return Array.from({ length: n + 1 }, (_, i) => addDays(a, i));
}

export function formatDate(key: DateKey, style: 'short' | 'medium' | 'long' = 'medium'): string {
  if (!isValidDateKey(key)) return key;
  const { year, month, day } = parts(key);
  const wd = WEEKDAY_SHORT[weekday(key)];
  const mShort = MONTH_SHORT[month - 1];
  if (style === 'short') return `${mShort} ${day}`;
  if (style === 'long') return `${wd}, ${MONTH_NAMES[month - 1]} ${day}, ${year}`;
  return `${mShort} ${day}, ${year}`;
}

export function formatMonth(year: number, month: number): string {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/** "Today", "Tomorrow", "in 3 days", "2 days ago" */
export function relativeDay(key: DateKey, from: DateKey = todayKey()): string {
  const d = diffDays(from, key);
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d === -1) return 'Yesterday';
  if (d > 0) return `in ${d} days`;
  return `${-d} days ago`;
}

export function formatTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${formatDate(toDateKey(d))} · ${formatTime(d)}`;
}

/** Parses "HH:MM" (24h). */
export function parseTime(value: string): { hours: number; minutes: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}
