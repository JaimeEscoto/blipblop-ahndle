import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Languages, Check, Wallet, HardDrive, AlertCircle, FileSignature, Plus, Pencil, Trash2, Building2, Upload } from 'lucide-react';
import { api, FinanceSettings, StorageUsage, ConsentTemplate } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import LanguageToggle from '../components/LanguageToggle';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { COUNTRIES } from '../data/countries';
import { TIMEZONE_OPTIONS, timezoneForCountry, currentTimeIn } from '../data/timezones';

function fmtBytes(b: number): string {
  if (b < 1_000_000) return `${(b / 1024).toFixed(0)} KB`;
  if (b < 1_000_000_000) return `${(b / 1_000_000).toFixed(1)} MB`;
  return `${(b / 1_000_000_000).toFixed(2)} GB`;
}

const CURRENCY_OPTIONS = [
  { code: 'HNL', label: 'Lempira (HNL · L)' },
  { code: 'USD', label: 'Dólar (USD · $)' },
  { code: 'GTQ', label: 'Quetzal (GTQ · Q)' },
  { code: 'NIO', label: 'Córdoba (NIO · C$)' },
  { code: 'CRC', label: 'Colón (CRC · ₡)' },
  { code: 'MXN', label: 'Peso mexicano (MXN · $)' },
  { code: 'COP', label: 'Peso colombiano (COP · $)' },
  { code: 'PEN', label: 'Sol (PEN · S/)' },
  { code: 'EUR', label: 'Euro (EUR · €)' },
];

export default function Settings() {
  const { t } = useTranslation();
  const { account, setAccountLanguage } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  // Finanzas y Membrete
  const [finance, setFinance] = useState<FinanceSettings | null>(null);
  const [financeForm, setFinanceForm] = useState({
    currency: 'HNL',
    tax_rate: '0',
    default_country: 'HN',
    timezone: 'America/Tegucigalpa',
    address: '',
    tax_id: '',
    phone: '',
    logo_url: '',
  });
  const [financeSaving, setFinanceSaving] = useState(false);
  const [financeSaved, setFinanceSaved] = useState(false);
  const isAdmin = account?.role === 'clinic_admin' || account?.role === 'superuser';

  // Almacenamiento
  const [usage, setUsage] = useState<StorageUsage | null>(null);

  useEffect(() => {
    api.finance.settings().then(s => {
      setFinance(s);
      setFinanceForm({
        currency: s.currency,
        tax_rate: String(s.tax_rate),
        default_country: s.default_country || 'HN',
        timezone: s.timezone || 'America/Tegucigalpa',
        address: s.address || '',
        tax_id: s.tax_id || '',
        phone: s.phone || '',
        logo_url: s.logo_url || '',
      });
    }).catch(() => {});
    api.attachments.usage().then(setUsage).catch(() => {});
  }, []);

  const changeLanguage = async (lang: 'es' | 'en') => {
    if (account?.language === lang) return;
    setSaving(true); setError(''); setSaved(false);
    setAccountLanguage(lang);
    try {
      await api.auth.setLanguage(lang);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setError(e.message || t('settings.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('El logotipo debe pesar menos de 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => {
      setFinanceForm(prev => ({ ...prev, logo_url: evt.target?.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const saveFinance = async (e: React.FormEvent) => {
    e.preventDefault();
    setFinanceSaving(true); setError(''); setFinanceSaved(false);
    try {
      const updated = await api.finance.updateSettings({
        currency: financeForm.currency,
        tax_rate: Number(financeForm.tax_rate) || 0,
        default_country: financeForm.default_country,
        timezone: financeForm.timezone,
        address: financeForm.address,
        tax_id: financeForm.tax_id,
        phone: financeForm.phone,
        logo_url: financeForm.logo_url,
      });
      setFinance(updated);
      setFinanceSaved(true);
      setTimeout(() => setFinanceSaved(false), 2000);
    } catch (e: any) {
      setError(e.message || 'No se pudo guardar');
    } finally {
      setFinanceSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">{t('settings.title')}</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{t('settings.subtitle')}</p>
      </div>

      <div className="space-y-4 max-w-lg">
        {/* Idioma */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-1">
            <Languages className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">{t('settings.languageTitle')}</h2>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">{t('settings.languageDescription')}</p>

          <div className="flex items-center gap-3">
            <LanguageToggle value={account?.language} onChange={changeLanguage} />
            {saving && <span className="text-xs text-gray-400 dark:text-gray-500">{t('common.saving')}</span>}
            {saved && !saving && (
              <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 font-medium">
                <Check className="w-3.5 h-3.5" /> {t('settings.saved')}
              </span>
            )}
          </div>
        </div>

        {/* Almacenamiento */}
        {isAdmin && usage && (() => {
          const clinicPct = (usage.clinic_used / usage.clinic_limit) * 100;
          const globalPct = (usage.global_used / usage.global_limit) * 100;
          const clinicFull = usage.clinic_used >= usage.clinic_limit;
          const globalFull = usage.global_used >= usage.global_limit;
          const barColor = (pct: number, full: boolean) =>
            full ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-blue-500';
          const textColor = (full: boolean, pct: number) =>
            full ? 'text-red-700 dark:text-red-400' : pct > 80 ? 'text-amber-700 dark:text-amber-400' : 'text-gray-700 dark:text-gray-300';

          return (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-1">
                <HardDrive className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Almacenamiento</h2>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                Espacio utilizado por los archivos adjuntos en los expedientes.
              </p>

              {/* Uso de esta clínica */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Tu clínica</span>
                  <span className={`text-sm font-semibold ${textColor(clinicFull, clinicPct)}`}>
                    {fmtBytes(usage.clinic_used)} <span className="text-gray-400 dark:text-gray-500 font-normal">/ {fmtBytes(usage.clinic_limit)}</span>
                    <span className="text-xs text-gray-400 dark:text-gray-500 ml-1">({clinicPct.toFixed(1)}%)</span>
                  </span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${barColor(clinicPct, clinicFull)}`}
                    style={{ width: `${Math.min(100, clinicPct)}%` }} />
                </div>
                {clinicFull && (
                  <p className="mt-2 text-xs text-red-700 dark:text-red-400 flex items-start gap-1">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    Tu clínica alcanzó el límite. Elimina archivos antiguos para liberar espacio o solicita una ampliación al administrador.
                  </p>
                )}
                {!clinicFull && clinicPct > 80 && (
                  <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                    Ya usaste más del 80% del espacio de tu clínica.
                  </p>
                )}
              </div>

              {/* Uso del sistema (informativo, para que el admin sepa que hay un cap compartido) */}
              <div className="pt-3 border-t border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Sistema (todas las clínicas)</span>
                  <span className={`text-xs font-medium ${textColor(globalFull, globalPct)}`}>
                    {fmtBytes(usage.global_used)} <span className="text-gray-400 dark:text-gray-500 font-normal">/ {fmtBytes(usage.global_limit)}</span>
                  </span>
                </div>
                <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${barColor(globalPct, globalFull)}`}
                    style={{ width: `${Math.min(100, globalPct)}%` }} />
                </div>
                {globalFull && (
                  <p className="mt-2 text-xs text-red-700 dark:text-red-400 flex items-start gap-1">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    El sistema alcanzó el límite global. Nadie puede subir archivos hasta que se libere espacio.
                  </p>
                )}
              </div>
            </div>
          );
        })()}

        {/* Perfil y Membrete de la Clínica */}
        {isAdmin && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Perfil y Membrete de la Clínica</h2>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
              Configura el logotipo, dirección física y Registro Fiscal (RTN) para que aparezcan en el encabezado oficial de tus documentos y facturas.
            </p>

            <form onSubmit={saveFinance} className="space-y-4">
              {/* Logotipo */}
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Logotipo de la Clínica</label>
                <div className="flex items-center gap-4">
                  {financeForm.logo_url ? (
                    <div className="relative group w-16 h-16 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-gray-50 flex items-center justify-center shrink-0">
                      <img src={financeForm.logo_url} alt="Logo" className="w-full h-full object-contain p-1" />
                      <button
                        type="button"
                        onClick={() => setFinanceForm(prev => ({ ...prev, logo_url: '' }))}
                        className="absolute inset-0 bg-black/60 text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                      >
                        Quitar
                      </button>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-center shrink-0 text-gray-400">
                      <Building2 className="w-6 h-6" />
                    </div>
                  )}

                  <div className="flex-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Sugerir / Cargar archivo
                      <input type="file" accept="image/*" className="hidden" onChange={handleLogoFile} />
                    </label>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">PNG, JPG o SVG (máx 2 MB)</p>
                  </div>
                </div>
              </div>

              {/* Dirección Física */}
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Dirección Física</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Ej: Col. Palmira, Ave. República de Chile #102, Tegucigalpa"
                  value={financeForm.address}
                  onChange={e => setFinanceForm({ ...financeForm, address: e.target.value })}
                />
              </div>

              {/* Registro Fiscal / RTN & Teléfono */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Registro Fiscal (RTN / NIF)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Ej: 0801-1990-123456"
                    value={financeForm.tax_id}
                    onChange={e => setFinanceForm({ ...financeForm, tax_id: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Teléfono de Contacto</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Ej: +504 2233-4455"
                    value={financeForm.phone}
                    onChange={e => setFinanceForm({ ...financeForm, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-2">
                  <Wallet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-xs font-semibold text-gray-800 dark:text-gray-200">Ajustes Financieros</h3>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Moneda</label>
                    <select className="input" value={financeForm.currency}
                      onChange={e => setFinanceForm({ ...financeForm, currency: e.target.value })}>
                      {CURRENCY_OPTIONS.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">IVA (%)</label>
                    <input type="number" min="0" max="100" step="0.01" className="input"
                      value={financeForm.tax_rate}
                      onChange={e => setFinanceForm({ ...financeForm, tax_rate: e.target.value })} />
                  </div>
                </div>

                <div className="mt-3">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">País por defecto</label>
                  <select className="input" value={financeForm.default_country}
                    onChange={e => {
                      // Sugerimos la zona horaria del país al cambiarlo.
                      const tz = timezoneForCountry(e.target.value);
                      setFinanceForm({ ...financeForm, default_country: e.target.value, ...(tz ? { timezone: tz } : {}) });
                    }}>
                    {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                </div>

                <div className="mt-3">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Zona horaria</label>
                  <select className="input" value={financeForm.timezone}
                    onChange={e => setFinanceForm({ ...financeForm, timezone: e.target.value })}>
                    {!TIMEZONE_OPTIONS.some(o => o.tz === financeForm.timezone) && (
                      <option value={financeForm.timezone}>{financeForm.timezone}</option>
                    )}
                    {TIMEZONE_OPTIONS.map(o => <option key={o.tz} value={o.tz}>{o.label}</option>)}
                  </select>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
                    Hora actual en la clínica: {currentTimeIn(financeForm.timezone)}. Define qué es "hoy" para citas, facturas y reportes.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button type="submit" disabled={financeSaving}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60">
                  {financeSaving ? t('common.saving') : t('common.save')}
                </button>
                {financeSaved && (
                  <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 font-medium">
                    <Check className="w-3.5 h-3.5" /> {t('settings.saved')}
                  </span>
                )}
              </div>
            </form>
          </div>
        )}

        {/* Plantillas de consentimientos */}
        {isAdmin && <ConsentTemplatesCard />}

        {error && <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/40 rounded-lg px-3 py-2">{error}</p>}
      </div>
    </div>
  );
}

// ── Plantillas de consentimientos (Ajustes) ─────────────────────────────

function ConsentTemplatesCard() {
  const [items, setItems] = useState<ConsentTemplate[]>([]);
  const [modal, setModal] = useState<{ tpl?: ConsentTemplate } | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => setItems(await api.consents.templates(true)), []);
  useEffect(() => { load(); }, [load]);

  const open = (tpl?: ConsentTemplate) => {
    setTitle(tpl?.title || ''); setFile(null);
    setError(''); setModal({ tpl });
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (!modal?.tpl && !file) { setError('Sube el PDF de la plantilla'); return; }
    setLoading(true);
    try {
      const saved = modal?.tpl
        ? await api.consents.updateTemplate(modal.tpl.id, { title: title.trim(), active: modal.tpl.active })
        : await api.consents.createTemplate({ title: title.trim() });
      if (file) await api.consents.uploadTemplatePdf(saved.id, file);
      await load(); setModal(null);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };
  const remove = async () => {
    if (!deleteId) return;
    await api.consents.deleteTemplate(deleteId);
    await load(); setDeleteId(null);
  };
  const viewPdf = async (id: number) => {
    try {
      const { url } = await api.consents.templatePdfUrl(id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch { /* si no tiene PDF aún, no hace nada */ }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FileSignature className="w-4 h-4 text-blue-600" />
          <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Plantillas de consentimientos</h2>
        </div>
        <button onClick={() => open()} className="flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
          <Plus className="w-3.5 h-3.5" /> Nueva
        </button>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
        Sube el PDF del documento (informados, autorizaciones, etc.). El paciente lo ve y lo firma desde su expediente o por un enlace remoto.
      </p>
      {items.length === 0 ? (
        <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-3">Sin plantillas todavía.</p>
      ) : (
        <div className="space-y-1.5">
          {items.map(t => (
            <div key={t.id} className="flex items-center gap-2 border border-gray-100 dark:border-gray-700 rounded-lg p-2">
              <button onClick={() => viewPdf(t.id)} disabled={!t.pdf_storage_key} className="shrink-0 disabled:opacity-30">
                <FileSignature className="w-4 h-4 text-gray-400 dark:text-gray-500" />
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{t.title}</p>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate">{t.pdf_storage_key ? 'PDF cargado' : 'Sin PDF todavía'}</p>
              </div>
              <button onClick={() => open(t)} className="p-1 text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/40 rounded"><Pencil className="w-3.5 h-3.5" /></button>
              <button onClick={() => setDeleteId(t.id)} className="p-1 text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/40 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal title={modal.tpl ? 'Editar plantilla' : 'Nueva plantilla'} onClose={() => setModal(null)}>
          <form onSubmit={submit} className="space-y-3">
            {error && <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/40 rounded-lg px-3 py-2">{error}</p>}
            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Título *</label>
              <input required className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej. Consentimiento para endodoncia" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                PDF {modal.tpl?.pdf_storage_key ? '(deja en blanco para conservar el actual)' : '*'}
              </label>
              <input type="file" accept="application/pdf" className="input"
                onChange={e => setFile(e.target.files?.[0] || null)} />
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setModal(null)} className="flex-1 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600">Cancelar</button>
              <button type="submit" disabled={loading} className="flex-1 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60">
                {loading ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {deleteId && <ConfirmDialog message="¿Eliminar esta plantilla? Los consentimientos ya firmados con ella se conservan." onConfirm={remove} onCancel={() => setDeleteId(null)} />}
    </div>
  );
}
