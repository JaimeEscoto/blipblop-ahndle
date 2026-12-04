import { describe, it, expect } from 'vitest';
import { normalizeItems, cleanNotes, MAX_ITEMS } from './prescriptions';

describe('normalizeItems', () => {
  it('trims fields and drops fully empty rows', () => {
    const r = normalizeItems([
      { medication: '  Amoxicilina 500 mg ', dose: '1 cápsula', frequency: 'cada 8 h', duration: '7 días' },
      { medication: '', dose: '', frequency: '', duration: '', instructions: '' },
    ]);
    expect(r).toEqual({
      items: [{
        medication: 'Amoxicilina 500 mg', dose: '1 cápsula', frequency: 'cada 8 h',
        duration: '7 días', instructions: '',
      }],
    });
  });

  it('rejects a row with details but no medication name', () => {
    expect(normalizeItems([{ medication: '', dose: '1 tableta' }])).toEqual({ error: 'Cada medicamento debe tener nombre' });
  });

  it('rejects empty or non-array input', () => {
    expect('error' in normalizeItems([])).toBe(true);
    expect('error' in normalizeItems(null)).toBe(true);
    expect('error' in normalizeItems('Amoxicilina')).toBe(true);
  });

  it('caps the number of items', () => {
    const many = Array.from({ length: MAX_ITEMS + 1 }, (_, i) => ({ medication: `Med ${i}` }));
    expect('error' in normalizeItems(many)).toBe(true);
  });

  it('ignores unknown fields and truncates long values', () => {
    const r = normalizeItems([{ medication: 'x'.repeat(500), evil: '<script>' }]);
    expect('items' in r && r.items[0].medication.length).toBe(200);
    expect('items' in r && (r.items[0] as any).evil).toBeUndefined();
  });
});

describe('cleanNotes', () => {
  it('returns null for blank notes', () => {
    expect(cleanNotes('   ')).toBeNull();
    expect(cleanNotes(undefined)).toBeNull();
  });
  it('trims notes', () => {
    expect(cleanNotes('  Dieta blanda  ')).toBe('Dieta blanda');
  });
});
