// Detecta posibles choques entre los medicamentos de una receta y las alergias
// registradas del paciente (texto libre en medical_info.allergies).
//
// Es una AYUDA, no un sistema de decisión clínica: compara por familias de
// fármacos comunes en odontología y por coincidencia directa de palabras.
// Prefiere avisar de más (ej. "no alérgico a penicilina" también avisa).

export type ConflictSeverity = 'danger' | 'warning';

export interface AllergyConflict {
  medication: string;
  reason: string;
  severity: ConflictSeverity;
}

interface Rule {
  label: string;
  triggers: string[]; // inicios de palabra que, en el texto de alergias, activan la regla
  drugs: string[];    // raíces que, contenidas en el nombre del medicamento, chocan
  severity: ConflictSeverity;
}

// Raíces sin acentos y en minúscula; se comparan por "contiene".
const RULES: Rule[] = [
  {
    label: 'penicilinas',
    triggers: ['penicilin', 'amoxicilin', 'ampicilin', 'betalactam', 'beta-lactam', 'beta lactam'],
    drugs: ['penicilin', 'amoxicilin', 'ampicilin', 'dicloxacilin', 'oxacilin', 'piperacilin', 'augmentin', 'clavulan'],
    severity: 'danger',
  },
  {
    // Reacción cruzada penicilina → cefalosporina: baja pero documentada.
    label: 'cefalosporinas (posible reacción cruzada con penicilinas)',
    triggers: ['penicilin', 'amoxicilin', 'betalactam', 'beta-lactam', 'beta lactam'],
    drugs: ['cefalexin', 'cefadroxil', 'cefuroxim', 'ceftriaxon', 'cefazolin', 'cefixim', 'cefaclor', 'cefalospor'],
    severity: 'warning',
  },
  {
    label: 'cefalosporinas',
    triggers: ['cefalospor', 'cefalexin', 'cefadroxil', 'cefuroxim', 'ceftriaxon'],
    drugs: ['cefalexin', 'cefadroxil', 'cefuroxim', 'ceftriaxon', 'cefazolin', 'cefixim', 'cefaclor', 'cefalospor'],
    severity: 'danger',
  },
  {
    label: 'AINEs / aspirina',
    triggers: ['aine', 'antiinflamatorio', 'anti-inflamatorio', 'aspirin', 'acetilsalicilic', 'ibuprofen',
               'diclofenac', 'naproxen', 'ketorolac'],
    drugs: ['ibuprofen', 'ketorolac', 'diclofenac', 'naproxen', 'aspirin', 'acetilsalicilic', 'nimesulid',
            'meloxicam', 'piroxicam', 'ketoprofen', 'celecoxib', 'etoricoxib'],
    severity: 'danger',
  },
  {
    label: 'metamizol / dipirona',
    triggers: ['metamizol', 'dipiron'],
    drugs: ['metamizol', 'dipiron'],
    severity: 'danger',
  },
  {
    label: 'paracetamol / acetaminofén',
    triggers: ['paracetamol', 'acetaminofen'],
    drugs: ['paracetamol', 'acetaminofen', 'tylenol', 'panadol'],
    severity: 'danger',
  },
  {
    label: 'sulfas',
    triggers: ['sulfa', 'sulfonamid', 'sulfametoxazol'],
    drugs: ['sulfametoxazol', 'bactrim', 'sulfadiazin'],
    severity: 'danger',
  },
  {
    label: 'macrólidos',
    triggers: ['macrolid', 'eritromicin', 'azitromicin', 'claritromicin'],
    drugs: ['eritromicin', 'azitromicin', 'claritromicin'],
    severity: 'danger',
  },
  {
    label: 'clindamicina',
    triggers: ['clindamicin', 'lincomicin', 'lincosamid'],
    drugs: ['clindamicin', 'lincomicin'],
    severity: 'danger',
  },
  {
    label: 'metronidazol',
    triggers: ['metronidazol', 'tinidazol'],
    drugs: ['metronidazol', 'tinidazol'],
    severity: 'danger',
  },
  {
    label: 'tetraciclinas',
    triggers: ['tetraciclin', 'doxiciclin', 'minociclin'],
    drugs: ['tetraciclin', 'doxiciclin', 'minociclin'],
    severity: 'danger',
  },
  {
    label: 'quinolonas',
    triggers: ['quinolon', 'ciprofloxacin', 'levofloxacin', 'moxifloxacin'],
    drugs: ['ciprofloxacin', 'levofloxacin', 'moxifloxacin', 'norfloxacin'],
    severity: 'danger',
  },
  {
    label: 'anestésicos locales',
    triggers: ['lidocain', 'xilocain', 'articain', 'mepivacain', 'bupivacain', 'prilocain', 'anestesi'],
    drugs: ['lidocain', 'xilocain', 'articain', 'mepivacain', 'bupivacain', 'prilocain', 'benzocain'],
    severity: 'danger',
  },
  {
    label: 'clorhexidina',
    triggers: ['clorhexidin'],
    drugs: ['clorhexidin', 'periogard', 'perioaid'],
    severity: 'danger',
  },
  {
    label: 'opioides',
    triggers: ['codein', 'tramadol', 'opio', 'opiac', 'morfin'],
    drugs: ['codein', 'tramadol', 'morfin', 'oxicodon', 'hidrocodon'],
    severity: 'danger',
  },
];

// Palabras del texto de alergias que nunca son un fármaco.
const STOP_WORDS = new Set([
  'alergia', 'alergias', 'alergico', 'alergica', 'medicamento', 'medicamentos', 'ninguna', 'ninguno',
  'conocida', 'conocidas', 'niega', 'negado', 'negativa', 'paciente', 'presenta', 'reaccion',
  'reacciones', 'severa', 'severo', 'leve', 'moderada', 'tambien', 'algunos', 'algunas', 'otros',
]);

export function normalizeText(s: string | null | undefined): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

// Texto que "no dice nada": vacío, "ninguna", "niega alergias", "N/A"…
function isNoneDeclared(allergies: string): boolean {
  const t = allergies.replace(/[.\s]+/g, ' ').trim();
  return !t || /^(no|ninguna?|niega( alergias?)?|negad[ao]s?|n\/?a|sin alergias?( conocidas?)?|no refiere)$/.test(t);
}

export function findAllergyConflicts(
  medications: string[],
  allergiesText: string | null | undefined,
): AllergyConflict[] {
  const allergies = normalizeText(allergiesText);
  if (isNoneDeclared(allergies)) return [];

  const allWords = allergies.split(/[^a-z0-9-]+/).filter(Boolean);
  // Un trigger cuenta solo al inicio de una palabra ("aines" sí, "lidocaine" no);
  // los de varias palabras ("beta lactam") se buscan en el texto completo.
  const hasTrigger = (t: string) =>
    t.includes(' ') ? allergies.includes(t) : allWords.some(w => w.startsWith(t));
  const activeRules = RULES.filter(r => r.triggers.some(hasTrigger));
  // Palabras sueltas (≥5 letras) para la coincidencia directa: "alergia a nolotil".
  const words = Array.from(new Set(
    allWords.filter(w => w.length >= 5 && !STOP_WORDS.has(w)),
  ));

  const out: AllergyConflict[] = [];
  for (const raw of medications) {
    const med = normalizeText(raw).trim();
    if (!med) continue;
    const rule = activeRules.find(r => r.drugs.some(d => med.includes(d)));
    if (rule) {
      out.push({
        medication: raw.trim(),
        reason: `El paciente tiene registrada alergia a ${rule.label}`,
        severity: rule.severity,
      });
      continue;
    }
    const word = words.find(w => med.includes(w));
    if (word) {
      out.push({
        medication: raw.trim(),
        reason: `Coincide con "${word}" en las alergias del paciente`,
        severity: 'danger',
      });
    }
  }
  return out;
}

// Sugerencias para el campo "medicamento" (datalist). Son solo ayudas de
// escritura: el médico siempre puede escribir cualquier otro.
export const COMMON_DENTAL_MEDICATIONS = [
  'Amoxicilina 500 mg cápsulas',
  'Amoxicilina + ácido clavulánico 875/125 mg tabletas',
  'Clindamicina 300 mg cápsulas',
  'Azitromicina 500 mg tabletas',
  'Metronidazol 500 mg tabletas',
  'Cefalexina 500 mg cápsulas',
  'Ibuprofeno 400 mg tabletas',
  'Ibuprofeno 600 mg tabletas',
  'Ketorolaco 10 mg tabletas',
  'Naproxeno 550 mg tabletas',
  'Diclofenaco 50 mg tabletas',
  'Paracetamol / Acetaminofén 500 mg tabletas',
  'Metamizol 500 mg tabletas',
  'Tramadol 50 mg cápsulas',
  'Dexametasona 4 mg tabletas',
  'Clorhexidina 0.12% enjuague bucal',
  'Bencidamina enjuague bucal',
  'Aciclovir 400 mg tabletas',
  'Nistatina suspensión oral',
  'Fluoruro de sodio 5000 ppm pasta dental',
];
