// Zonas horarias ofrecidas en Ajustes. La lista principal cubre los países
// donde opera la plataforma; se mantiene en sincronía con
// backend/src/lib/time.ts (COUNTRY_TIMEZONES).

export interface TimezoneOption { tz: string; label: string; country: string }

export const TIMEZONE_OPTIONS: TimezoneOption[] = [
  { country: 'HN', tz: 'America/Tegucigalpa', label: 'Honduras (Tegucigalpa)' },
  { country: 'GT', tz: 'America/Guatemala', label: 'Guatemala' },
  { country: 'SV', tz: 'America/El_Salvador', label: 'El Salvador' },
  { country: 'NI', tz: 'America/Managua', label: 'Nicaragua (Managua)' },
  { country: 'CR', tz: 'America/Costa_Rica', label: 'Costa Rica' },
  { country: 'PA', tz: 'America/Panama', label: 'Panamá' },
  { country: 'BZ', tz: 'America/Belize', label: 'Belice' },
  { country: 'MX', tz: 'America/Mexico_City', label: 'México (Ciudad de México)' },
  { country: 'MX', tz: 'America/Cancun', label: 'México (Cancún)' },
  { country: 'MX', tz: 'America/Tijuana', label: 'México (Tijuana)' },
  { country: 'CO', tz: 'America/Bogota', label: 'Colombia (Bogotá)' },
  { country: 'EC', tz: 'America/Guayaquil', label: 'Ecuador' },
  { country: 'PE', tz: 'America/Lima', label: 'Perú (Lima)' },
  { country: 'VE', tz: 'America/Caracas', label: 'Venezuela (Caracas)' },
  { country: 'BO', tz: 'America/La_Paz', label: 'Bolivia (La Paz)' },
  { country: 'CL', tz: 'America/Santiago', label: 'Chile (Santiago)' },
  { country: 'AR', tz: 'America/Argentina/Buenos_Aires', label: 'Argentina (Buenos Aires)' },
  { country: 'UY', tz: 'America/Montevideo', label: 'Uruguay' },
  { country: 'PY', tz: 'America/Asuncion', label: 'Paraguay' },
  { country: 'BR', tz: 'America/Sao_Paulo', label: 'Brasil (São Paulo)' },
  { country: 'DO', tz: 'America/Santo_Domingo', label: 'República Dominicana' },
  { country: 'CU', tz: 'America/Havana', label: 'Cuba (La Habana)' },
  { country: 'PR', tz: 'America/Puerto_Rico', label: 'Puerto Rico' },
  { country: 'US', tz: 'America/New_York', label: 'EE. UU. (Este)' },
  { country: 'US', tz: 'America/Chicago', label: 'EE. UU. (Centro)' },
  { country: 'US', tz: 'America/Denver', label: 'EE. UU. (Montaña)' },
  { country: 'US', tz: 'America/Los_Angeles', label: 'EE. UU. (Pacífico)' },
  { country: 'CA', tz: 'America/Toronto', label: 'Canadá (Toronto)' },
  { country: 'ES', tz: 'Europe/Madrid', label: 'España (Madrid)' },
];

// Primera zona de la lista para un país (la "capital"), o null.
export function timezoneForCountry(country: string): string | null {
  return TIMEZONE_OPTIONS.find(o => o.country === country.toUpperCase())?.tz ?? null;
}

// Hora actual en una zona, para mostrar al usuario qué está eligiendo.
export function currentTimeIn(tz: string): string {
  try {
    return new Intl.DateTimeFormat('es', { timeZone: tz, hour: '2-digit', minute: '2-digit', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date());
  } catch { return ''; }
}
