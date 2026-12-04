import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  api, Doctor, User, Prescription, PrescriptionItem, PrescriptionTemplate, FinanceSettings,
} from '../api/client';
import { Pill, Plus, Printer, Trash2, Copy, AlertTriangle, AlertCircle, X, BookmarkPlus } from 'lucide-react';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import { findAllergyConflicts, COMMON_DENTAL_MEDICATIONS } from '../utils/allergyCheck';
import { generatePrescriptionPDF } from '../utils/generatePrescriptionPDF';
import { todayISO } from '../utils/date';
import { currentSlug } from '../tenant';

interface Props {
  user: User;
  doctors: Doctor[];
  allergies: string | null | undefined;
}

const EMPTY_ITEM: PrescriptionItem = { medication: '', dose: '', frequency: '', duration: '', instructions: '' };

const summarize = (items: PrescriptionItem[]) => items.map(i => i.medication).join(', ');

// Abre el PDF en otra pestaña; si el navegador bloquea la ventana (p. ej.
// Safari tras un await, o la app Android), lo descarga.
function openPdf(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const w = window.open(url, '_blank');
  if (!w) {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export default function PrescriptionsTab({ user, doctors, allergies }: Props) {
  const [items, setItems] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState<{ from?: Prescription } | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [settings, setSettings] = useState<FinanceSettings | null>(null);
  const [printingId, setPrintingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(await api.prescriptions.list(user.id)); setError(''); }
    catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }, [user.id]);
  useEffect(() => { load(); }, [load]);

  const print = async (rx: Prescription) => {
    setPrintingId(rx.id);
    try {
      const s = settings || await api.finance.settings();
      if (!settings) setSettings(s);
      const blob = await generatePrescriptionPDF({
        prescription: rx,
        patient: user,
        clinic: { ...s, slug: currentSlug() },
        allergies,
      });
      openPdf(blob, `receta-${String(rx.id).padStart(5, '0')}.pdf`);
    } catch (e: any) {
      setError(e.message || 'No se pudo generar el PDF');
    } finally {
      setPrintingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try { await api.prescriptions.delete(deleteId); }
    catch (e: any) { setError(e.message); }
    setDeleteId(null);
    await load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-200">
          <Pill className="w-4 h-4" />
          Recetas
          {items.length > 0 && <span className="text-xs text-gray-400">({items.length})</span>}
        </div>
        <button onClick={() => setCreating({})}
          className="flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-300 hover:text-blue-700">
          <Plus className="w-3.5 h-3.5" /> Nueva receta
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-1.5 text-xs text-red-700 bg-red-50 dark:bg-red-900/30 dark:text-red-400 rounded-lg px-2.5 py-1.5 mb-2">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? <p className="text-xs text-gray-400 dark:text-gray-500 py-2">Cargando…</p>
        : items.length === 0 ? (
          <p className="text-xs text-gray-400 dark:text-gray-500 py-2">
            Sin recetas. Emite una receta con el membrete de la clínica y entrégala impresa o en PDF.
          </p>
        ) : (
          <div className="space-y-1.5">
            {items.map(rx => (
              <div key={rx.id} className="border border-gray-100 dark:border-gray-700 rounded-lg p-2 flex items-center gap-2">
                <div className="shrink-0 p-1.5 bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 rounded">
                  <Pill className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate" title={summarize(rx.items)}>
                    {summarize(rx.items)}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                    {rx.date}{rx.doctor_name ? ` · Dr(a). ${rx.doctor_name}` : ''} · No. {String(rx.id).padStart(5, '0')}
                    {rx.allergy_override && <span className="ml-1 text-red-600 dark:text-red-400">· alerta de alergia ignorada</span>}
                  </p>
                </div>
                <button onClick={() => print(rx)} disabled={printingId === rx.id} title="Imprimir / PDF"
                  className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/40 rounded disabled:opacity-50">
                  <Printer className="w-4 h-4" />
                </button>
                <button onClick={() => setCreating({ from: rx })} title="Repetir receta"
                  className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/40 rounded">
                  <Copy className="w-4 h-4" />
                </button>
                <button onClick={() => setDeleteId(rx.id)} title="Eliminar"
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/40 rounded">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )
      }

      {creating && (
        <PrescriptionModal
          user={user}
          doctors={doctors}
          allergies={allergies}
          from={creating.from}
          onClose={() => setCreating(null)}
          onCreated={async rx => { setCreating(null); await load(); print(rx); }}
        />
      )}
      {deleteId && (
        <ConfirmDialog message="¿Eliminar esta receta? No se puede deshacer."
          onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
      )}
    </div>
  );
}

// ── Modal de nueva receta ──────────────────────────────────────────────

function PrescriptionModal({ user, doctors, allergies, from, onClose, onCreated }: {
  user: User; doctors: Doctor[]; allergies: string | null | undefined;
  from?: Prescription;
  onClose: () => void; onCreated: (rx: Prescription) => void;
}) {
  const [doctorId, setDoctorId] = useState(
    from?.doctor_id && doctors.some(d => d.id === from.doctor_id) ? String(from.doctor_id)
      : doctors.length === 1 ? String(doctors[0].id) : ''
  );
  const [date, setDate] = useState(todayISO());
  const [rows, setRows] = useState<PrescriptionItem[]>(
    from ? from.items.map(i => ({ ...EMPTY_ITEM, ...i })) : [{ ...EMPTY_ITEM }]
  );
  const [notes, setNotes] = useState(from?.notes || '');
  const [templates, setTemplates] = useState<PrescriptionTemplate[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [override, setOverride] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.prescriptions.templates().then(setTemplates).catch(() => {}); }, []);

  const conflicts = useMemo(
    () => findAllergyConflicts(rows.map(r => r.medication), allergies),
    [rows, allergies],
  );
  const hasDanger = conflicts.some(c => c.severity === 'danger');
  // Si cambian los medicamentos, la confirmación previa ya no aplica.
  useEffect(() => { setOverride(false); }, [conflicts.length]);

  const setRow = (idx: number, key: keyof PrescriptionItem, value: string) =>
    setRows(rs => rs.map((r, i) => (i === idx ? { ...r, [key]: value } : r)));
  const addRow = () => setRows(rs => [...rs, { ...EMPTY_ITEM }]);
  const removeRow = (idx: number) => setRows(rs => (rs.length === 1 ? [{ ...EMPTY_ITEM }] : rs.filter((_, i) => i !== idx)));

  const applyTemplate = (id: string) => {
    setTemplateId(id);
    const tpl = templates.find(t => t.id === Number(id));
    if (!tpl) return;
    // Reemplaza las filas vacías y agrega las de la plantilla.
    setRows(rs => [...rs.filter(r => r.medication.trim()), ...tpl.items.map(i => ({ ...EMPTY_ITEM, ...i }))]);
    if (tpl.notes && !notes.trim()) setNotes(tpl.notes);
  };

  const deleteTemplate = async () => {
    const id = Number(templateId);
    if (!id) return;
    try {
      await api.prescriptions.deleteTemplate(id);
      setTemplates(ts => ts.filter(t => t.id !== id));
      setTemplateId('');
    } catch (e: any) { setError(e.message); }
  };

  const filled = rows.filter(r => Object.values(r).some(v => v.trim()));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!doctorId) return setError('Selecciona el médico que prescribe');
    if (filled.length === 0) return setError('Agrega al menos un medicamento');
    if (filled.some(r => !r.medication.trim())) return setError('Cada medicamento debe tener nombre');
    if (hasDanger && !override) return setError('Confirma que revisaste la alerta de alergias antes de emitir la receta');
    if (saveAsTemplate && !templateName.trim()) return setError('Escribe un nombre para la plantilla');

    setSaving(true);
    try {
      if (saveAsTemplate) {
        const tpl = await api.prescriptions.createTemplate({ name: templateName.trim(), items: filled, notes: notes.trim() || undefined });
        setTemplates(ts => [...ts, tpl]);
      }
      const rx = await api.prescriptions.create({
        user_id: user.id,
        doctor_id: Number(doctorId),
        date,
        items: filled,
        notes: notes.trim() || undefined,
        allergy_override: hasDanger && override,
      });
      onCreated(rx);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const allergyText = (allergies || '').trim();

  return (
    <Modal title={from ? 'Repetir receta' : 'Nueva receta'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-400 rounded-lg px-3 py-2">{error}</p>}

        {allergyText && (
          <div className="flex items-start gap-2 text-xs text-red-800 bg-red-50 border border-red-100 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300 rounded-lg px-3 py-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span><strong>Alergias registradas:</strong> {allergyText}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Médico que prescribe *</label>
            <select required className="input" value={doctorId} onChange={e => setDoctorId(e.target.value)}>
              <option value="">Seleccionar…</option>
              {doctors.map(d => <option key={d.id} value={d.id}>Dr(a). {d.name} — {d.specialty}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Fecha *</label>
            <input required type="date" className="input" value={date} onChange={e => setDate(e.target.value)} />
          </div>
        </div>

        {templates.length > 0 && (
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Usar plantilla</label>
            <div className="flex gap-2">
              <select className="input" value={templateId} onChange={e => applyTemplate(e.target.value)}>
                <option value="">Seleccionar plantilla…</option>
                {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              {templateId && (
                <button type="button" onClick={deleteTemplate} title="Eliminar plantilla"
                  className="px-2.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/40 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        <datalist id="rx-medications">
          {COMMON_DENTAL_MEDICATIONS.map(m => <option key={m} value={m} />)}
        </datalist>

        <div className="space-y-2">
          {rows.map((r, idx) => {
            const conflict = conflicts.find(c => c.medication === r.medication.trim());
            return (
              <div key={idx}
                className={`rounded-lg border p-2.5 space-y-2 ${conflict
                  ? (conflict.severity === 'danger'
                    ? 'border-red-300 bg-red-50/60 dark:border-red-700 dark:bg-red-900/20'
                    : 'border-amber-300 bg-amber-50/60 dark:border-amber-700 dark:bg-amber-900/20')
                  : 'border-gray-200 dark:border-gray-700'}`}>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-400 w-4">{idx + 1}.</span>
                  <input className="input" list="rx-medications" placeholder="Medicamento y presentación (ej. Amoxicilina 500 mg cápsulas)"
                    value={r.medication} onChange={e => setRow(idx, 'medication', e.target.value)} />
                  <button type="button" onClick={() => removeRow(idx)} title="Quitar"
                    className="p-1.5 text-gray-400 hover:text-red-600 rounded">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 pl-6">
                  <input className="input" placeholder="Dosis (1 cápsula)" value={r.dose} onChange={e => setRow(idx, 'dose', e.target.value)} />
                  <input className="input" placeholder="Cada 8 horas" value={r.frequency} onChange={e => setRow(idx, 'frequency', e.target.value)} />
                  <input className="input" placeholder="7 días" value={r.duration} onChange={e => setRow(idx, 'duration', e.target.value)} />
                </div>
                <div className="pl-6">
                  <input className="input" placeholder="Indicaciones (ej. tomar después de las comidas)"
                    value={r.instructions} onChange={e => setRow(idx, 'instructions', e.target.value)} />
                </div>
                {conflict && (
                  <p className={`pl-6 text-xs flex items-start gap-1 ${conflict.severity === 'danger' ? 'text-red-700 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'}`}>
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {conflict.reason}
                  </p>
                )}
              </div>
            );
          })}
          <button type="button" onClick={addRow}
            className="flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-300 hover:text-blue-700">
            <Plus className="w-3.5 h-3.5" /> Agregar medicamento
          </button>
        </div>

        <div>
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Indicaciones generales</label>
          <textarea className="input" rows={2} placeholder="Ej. Dieta blanda 48 h, no enjuagarse el primer día, compresas frías…"
            value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        {hasDanger && (
          <label className="flex items-start gap-2 text-xs text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-lg px-3 py-2 cursor-pointer">
            <input type="checkbox" className="mt-0.5" checked={override} onChange={e => setOverride(e.target.checked)} />
            <span>Revisé la alerta de alergias y confirmo que deseo emitir esta receta. Quedará registrado en la receta.</span>
          </label>
        )}

        <div className="border-t border-gray-100 dark:border-gray-700 pt-3">
          <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer">
            <input type="checkbox" checked={saveAsTemplate} onChange={e => setSaveAsTemplate(e.target.checked)} />
            <BookmarkPlus className="w-3.5 h-3.5" /> Guardar también como plantilla
          </label>
          {saveAsTemplate && (
            <input className="input mt-2" placeholder='Nombre de la plantilla (ej. "Post-extracción")'
              value={templateName} onChange={e => setTemplateName(e.target.value)} />
          )}
        </div>

        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose}
            className="flex-1 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600">
            Cancelar
          </button>
          <button type="submit" disabled={saving || (hasDanger && !override)}
            className="flex-1 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60">
            {saving ? 'Guardando…' : 'Emitir e imprimir'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
