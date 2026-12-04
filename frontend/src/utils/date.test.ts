import { describe, it, expect } from 'vitest';
import { toLocalISODate, todayISO, ageFrom } from './date';

describe('toLocalISODate', () => {
  it('formats the local calendar date with zero padding', () => {
    expect(toLocalISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('todayISO', () => {
  it('uses the given timezone instead of UTC', () => {
    const evening = new Date('2026-12-04T01:30:00Z'); // 19:30 del 3 en Honduras
    expect(todayISO('America/Tegucigalpa', evening)).toBe('2026-12-03');
  });
  it('falls back to local date for an invalid timezone', () => {
    const now = new Date(2026, 5, 15, 12);
    expect(todayISO('Not/AZone', now)).toBe('2026-06-15');
  });
});

describe('ageFrom', () => {
  it('counts completed years', () => {
    expect(ageFrom('1990-12-04', '2026-12-03')).toBe(35);
    expect(ageFrom('1990-12-03', '2026-12-03')).toBe(36);
  });
  it('returns null for missing or invalid dates', () => {
    expect(ageFrom(null)).toBeNull();
    expect(ageFrom('')).toBeNull();
    expect(ageFrom('abc')).toBeNull();
  });
});
