import { describe, it, expect } from 'vitest';
import { findAllergyConflicts, normalizeText } from './allergyCheck';

describe('normalizeText', () => {
  it('lowercases and strips accents', () => {
    expect(normalizeText('Acetaminofén ÁCIDO')).toBe('acetaminofen acido');
  });
});

describe('findAllergyConflicts', () => {
  it('flags penicillin-family drugs for a penicillin allergy', () => {
    const r = findAllergyConflicts(['Amoxicilina 500 mg', 'Ibuprofeno 400 mg'], 'Alérgico a la Penicilina');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ medication: 'Amoxicilina 500 mg', severity: 'danger' });
  });

  it('warns (not blocks) on cephalosporins for a penicillin allergy', () => {
    const r = findAllergyConflicts(['Cefalexina 500 mg'], 'penicilina');
    expect(r).toHaveLength(1);
    expect(r[0].severity).toBe('warning');
  });

  it('flags NSAIDs for an aspirin / AINE allergy', () => {
    expect(findAllergyConflicts(['Ketorolaco 10 mg'], 'AINEs')).toHaveLength(1);
    expect(findAllergyConflicts(['Ibuprofeno 600 mg'], 'aspirina')).toHaveLength(1);
  });

  it('matches across accents (acetaminofén vs acetaminofen)', () => {
    expect(findAllergyConflicts(['Paracetamol 500 mg'], 'acetaminofén')).toHaveLength(1);
  });

  it('falls back to direct word match for drugs outside the families', () => {
    const r = findAllergyConflicts(['Nolotil ampollas'], 'alergia a nolotil');
    expect(r).toHaveLength(1);
    expect(r[0].reason).toContain('nolotil');
  });

  it('returns nothing when no allergy is declared', () => {
    for (const none of ['', null, undefined, 'Ninguna', 'Niega alergias', 'N/A', 'no', 'Sin alergias conocidas']) {
      expect(findAllergyConflicts(['Amoxicilina 500 mg'], none)).toEqual([]);
    }
  });

  it('does not flag unrelated drugs', () => {
    expect(findAllergyConflicts(['Clorhexidina 0.12%', 'Ibuprofeno 400 mg'], 'Penicilina, látex')).toEqual([]);
  });

  it('avoids substring false positives', () => {
    // "aine" dentro de "lidocaine" no es alergia a AINEs
    expect(findAllergyConflicts(['Ibuprofeno 400 mg'], 'lidocaine')).toEqual([]);
    // "sulfa" no debe chocar con "sulfato"
    expect(findAllergyConflicts(['Sulfato ferroso 300 mg'], 'sulfas')).toEqual([]);
    // pero la alergia a lidocaína sí choca con anestésicos locales
    expect(findAllergyConflicts(['Lidocaína 2% con epinefrina'], 'lidocaine')).toHaveLength(1);
  });

  it('ignores empty medication rows', () => {
    expect(findAllergyConflicts(['', '  '], 'penicilina')).toEqual([]);
  });
});
