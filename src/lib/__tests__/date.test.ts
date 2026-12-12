import {
  addDays,
  addMonths,
  diffDays,
  endOfMonth,
  formatDate,
  isValidDateKey,
  parseTime,
  rangeKeys,
  relativeDay,
  startOfWeek,
  toDateKey,
  weekday,
} from '../date';

describe('date helpers', () => {
  it('builds local keys', () => {
    expect(toDateKey(new Date(2024, 0, 5, 23, 59))).toBe('2024-01-05');
  });
  it('validates keys', () => {
    expect(isValidDateKey('2024-02-29')).toBe(true);
    expect(isValidDateKey('2023-02-29')).toBe(false);
    expect(isValidDateKey('2024-13-01')).toBe(false);
    expect(isValidDateKey('nope')).toBe(false);
  });
  it('adds days across month/year/DST boundaries', () => {
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01');
    expect(addDays('2024-03-10', 1)).toBe('2024-03-11');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });
  it('adds months with day clamping', () => {
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonths('2023-01-31', 1)).toBe('2023-02-28');
    expect(addMonths('2024-11-15', 3)).toBe('2025-02-15');
    expect(addMonths('2024-02-29', 1, 31)).toBe('2024-03-31');
    expect(addMonths('2024-01-15', -2)).toBe('2023-11-15');
  });
  it('diffs and ranges', () => {
    expect(diffDays('2024-01-01', '2024-12-31')).toBe(365);
    expect(rangeKeys('2024-01-30', '2024-02-02')).toEqual(['2024-01-30', '2024-01-31', '2024-02-01', '2024-02-02']);
    expect(rangeKeys('2024-02-02', '2024-01-30')).toEqual([]);
  });
  it('computes weekdays and week starts', () => {
    expect(weekday('2024-06-02')).toBe(0); // Sunday
    expect(startOfWeek('2024-06-05', 1)).toBe('2024-06-03');
    expect(startOfWeek('2024-06-02', 1)).toBe('2024-05-27');
    expect(endOfMonth('2024-02-10')).toBe('2024-02-29');
  });
  it('formats', () => {
    expect(formatDate('2024-06-02')).toBe('Jun 2, 2024');
    expect(relativeDay('2024-06-03', '2024-06-02')).toBe('Tomorrow');
    expect(relativeDay('2024-05-30', '2024-06-02')).toBe('3 days ago');
    expect(parseTime('07:30')).toEqual({ hours: 7, minutes: 30 });
    expect(parseTime('24:00')).toBeNull();
  });
});
