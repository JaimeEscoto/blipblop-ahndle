// Utilidades de fecha por zona horaria de la clínica.
//
// El servidor corre en UTC, así que `new Date().toISOString().slice(0, 10)`
// devuelve el día UTC: en Honduras (UTC-6) a partir de las 6 p.m. ya es "mañana".
// Todo cálculo de "hoy" debe pasar por clinicToday(timezone).

export const DEFAULT_TIMEZONE = 'America/Tegucigalpa';

// Zona horaria sugerida según el país por defecto de la clínica (ISO alpha-2).
// Para países con varias zonas se usa la de la capital.
const COUNTRY_TIMEZONES: Record<string, string> = {
  HN: 'America/Tegucigalpa',
  GT: 'America/Guatemala',
  SV: 'America/El_Salvador',
  NI: 'America/Managua',
  CR: 'America/Costa_Rica',
  PA: 'America/Panama',
  BZ: 'America/Belize',
  MX: 'America/Mexico_City',
  CO: 'America/Bogota',
  EC: 'America/Guayaquil',
  PE: 'America/Lima',
  VE: 'America/Caracas',
  BO: 'America/La_Paz',
  CL: 'America/Santiago',
  AR: 'America/Argentina/Buenos_Aires',
  UY: 'America/Montevideo',
  PY: 'America/Asuncion',
  BR: 'America/Sao_Paulo',
  DO: 'America/Santo_Domingo',
  CU: 'America/Havana',
  PR: 'America/Puerto_Rico',
  US: 'America/New_York',
  CA: 'America/Toronto',
  ES: 'Europe/Madrid',
};

export function timezoneForCountry(country: string | null | undefined): string {
  return COUNTRY_TIMEZONES[(country || '').toUpperCase()] || DEFAULT_TIMEZONE;
}

export function countryTimezoneMap(): Record<string, string> {
  return { ...COUNTRY_TIMEZONES };
}

// true si el runtime reconoce la zona IANA (ej. "America/Tegucigalpa").
export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || !tz.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

// Fecha "hoy" (YYYY-MM-DD) en la zona horaria indicada. Si la zona no es
// válida o no viene, usa la zona por defecto en lugar de caer a UTC.
export function clinicToday(timezone?: string | null, now: Date = new Date()): string {
  const tz = isValidTimeZone(timezone) ? timezone : DEFAULT_TIMEZONE;
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now);
}

// Primer día del mes de una fecha YYYY-MM-DD.
export function monthStart(isoDate: string): string {
  return isoDate.slice(0, 8) + '01';
}
