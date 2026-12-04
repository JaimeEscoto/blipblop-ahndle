// Normalización y validación de los medicamentos de una receta.
// Se mantiene sin dependencias de la DB para poder probarla aislada.

export interface PrescriptionItem {
  medication: string;    // "Amoxicilina 500 mg cápsulas"
  dose: string;          // "1 cápsula"
  frequency: string;     // "cada 8 horas"
  duration: string;      // "7 días"
  instructions: string;  // "Tomar después de las comidas"
}

export const MAX_ITEMS = 20;
const FIELD_LIMITS: Record<keyof PrescriptionItem, number> = {
  medication: 200,
  dose: 100,
  frequency: 100,
  duration: 100,
  instructions: 500,
};
const FIELDS = Object.keys(FIELD_LIMITS) as (keyof PrescriptionItem)[];

const clean = (v: unknown, max: number) =>
  typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '';

// Devuelve los items limpios o un mensaje de error. Ignora filas totalmente
// vacías (el formulario suele dejar una fila en blanco al final).
export function normalizeItems(raw: unknown): { items: PrescriptionItem[] } | { error: string } {
  if (!Array.isArray(raw)) return { error: 'La receta debe incluir medicamentos' };
  const items: PrescriptionItem[] = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const item = {} as PrescriptionItem;
    for (const f of FIELDS) item[f] = clean((r as any)[f], FIELD_LIMITS[f]);
    if (FIELDS.every(f => !item[f])) continue; // fila vacía
    if (!item.medication) return { error: 'Cada medicamento debe tener nombre' };
    items.push(item);
  }
  if (items.length === 0) return { error: 'Agrega al menos un medicamento' };
  if (items.length > MAX_ITEMS) return { error: `Máximo ${MAX_ITEMS} medicamentos por receta` };
  return { items };
}

export function cleanNotes(v: unknown): string | null {
  const s = clean(v, 2000);
  return s || null;
}
