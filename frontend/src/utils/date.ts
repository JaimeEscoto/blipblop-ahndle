// Fechas YYYY-MM-DD en hora LOCAL.
//
// `new Date().toISOString().slice(0, 10)` devuelve el día en UTC: en Honduras
// (UTC-6) a partir de las 6 p.m. ya marca el día siguiente. Usa estas
// funciones para prellenar campos de fecha y rangos de reportes.

export function toLocalISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// "Hoy" en la zona indicada (la de la clínica) o, si no se da, la del navegador.
export function todayISO(timezone?: string | null, now: Date = new Date()): string {
  if (timezone) {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(now);
    } catch { /* zona inválida: cae a la local */ }
  }
  return toLocalISODate(now);
}

// Edad en años cumplidos a partir de YYYY-MM-DD (null si no hay fecha válida).
export function ageFrom(birthDate: string | null | undefined, today: string = todayISO()): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}/.test(birthDate)) return null;
  const [by, bm, bd] = birthDate.slice(0, 10).split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age--;
  return age >= 0 && age < 150 ? age : null;
}
