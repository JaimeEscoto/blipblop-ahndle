import { describe, it, expect } from 'vitest';
import { clinicToday, isValidTimeZone, timezoneForCountry, monthStart, DEFAULT_TIMEZONE } from './time';

describe('clinicToday', () => {
  // 2026-12-04 01:30 UTC = 2026-12-03 19:30 en Honduras (UTC-6)
  const evening = new Date('2026-12-04T01:30:00Z');

  it('returns the local date in the clinic timezone, not the UTC date', () => {
    expect(evening.toISOString().slice(0, 10)).toBe('2026-12-04');
    expect(clinicToday('America/Tegucigalpa', evening)).toBe('2026-12-03');
  });

  it('respects timezones ahead of UTC', () => {
    expect(clinicToday('Europe/Madrid', new Date('2026-12-03T23:30:00Z'))).toBe('2026-12-04');
  });

  it('falls back to the default timezone for invalid or empty input', () => {
    const expected = clinicToday(DEFAULT_TIMEZONE, evening);
    expect(clinicToday('Not/AZone', evening)).toBe(expected);
    expect(clinicToday(null, evening)).toBe(expected);
    expect(clinicToday(undefined, evening)).toBe(expected);
  });
});

describe('isValidTimeZone', () => {
  it('accepts IANA zones', () => {
    expect(isValidTimeZone('America/Tegucigalpa')).toBe(true);
    expect(isValidTimeZone('UTC')).toBe(true);
  });
  it('rejects garbage', () => {
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
    expect(isValidTimeZone(42)).toBe(false);
  });
});

describe('timezoneForCountry', () => {
  it('maps known countries', () => {
    expect(timezoneForCountry('HN')).toBe('America/Tegucigalpa');
    expect(timezoneForCountry('co')).toBe('America/Bogota');
  });
  it('defaults for unknown countries', () => {
    expect(timezoneForCountry('ZZ')).toBe(DEFAULT_TIMEZONE);
    expect(timezoneForCountry(null)).toBe(DEFAULT_TIMEZONE);
  });
});

describe('monthStart', () => {
  it('returns the first day of the month', () => {
    expect(monthStart('2026-12-03')).toBe('2026-12-01');
  });
});
