import dns from 'dns';
dns.setDefaultResultOrder('ipv4first');
import { Pool } from 'pg';
import { randomBytes, createHash } from 'crypto';
import { readFileSync, readdirSync } from 'fs';
import path from 'path';
import { generatePublicCode } from './utils/code';
import { countryTimezoneMap, DEFAULT_TIMEZONE } from './lib/time';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

export async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      document_id TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      specialty TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      license_number TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
      date DATE NOT NULL,
      time TIME NOT NULL,
      reason TEXT,
      status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','completed','cancelled')),
      notes TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS medical_info (
      id SERIAL PRIMARY KEY,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      blood_type TEXT,
      allergies TEXT,
      medical_conditions TEXT,
      current_medications TEXT,
      emergency_contact TEXT,
      emergency_phone TEXT,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS clinical_records (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      doctor_id INTEGER NOT NULL REFERENCES doctors(id),
      appointment_id INTEGER REFERENCES appointments(id),
      date DATE NOT NULL,
      diagnosis TEXT,
      treatment TEXT,
      observations TEXT,
      tooth_chart JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('material','medication','equipment','product')),
      quantity NUMERIC NOT NULL DEFAULT 0,
      unit TEXT NOT NULL,
      min_quantity NUMERIC NOT NULL DEFAULT 5,
      price NUMERIC,
      supplier TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      date DATE NOT NULL,
      time TIME,
      type TEXT NOT NULL DEFAULT 'task' CHECK(type IN ('task','patient')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','done')),
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS accounts (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT,
      role TEXT NOT NULL DEFAULT 'staff' CHECK(role IN ('superuser','staff')),
      google_sub TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      last_login TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS invitations (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted')),
      invited_by TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      accepted_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id SERIAL PRIMARY KEY,
      account_id INTEGER,
      account_email TEXT,
      account_name TEXT,
      action TEXT NOT NULL,
      entity TEXT,
      entity_id TEXT,
      summary TEXT NOT NULL,
      method TEXT,
      path TEXT,
      status_code INTEGER,
      details JSONB,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS activity_log_created_idx ON activity_log(created_at DESC);
    CREATE INDEX IF NOT EXISTS activity_log_account_idx ON activity_log(account_email);
  `);

  // --- Migración: datos demográficos del paciente (Honduras) ---
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS document_type TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS gender TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS city TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS department TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS occupation TEXT;
    ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
  `);

  // --- Migración: idioma preferido por usuario (ES/EN) ---
  await pool.query(`ALTER TABLE accounts ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'es'`);

  // --- Migración: contraseña para cuentas que no usan Google ---
  await pool.query(`ALTER TABLE accounts ADD COLUMN IF NOT EXISTS password_hash TEXT`);

  // --- Migración: versión de sesión para revocación server-side ---
  // Incrementar token_version invalida TODOS los JWT emitidos previamente para
  // esa cuenta (p.ej. "cerrar sesión en todos los dispositivos" o al desactivar
  // la cuenta). requireAuth compara el valor del token contra este.
  await pool.query(`ALTER TABLE accounts ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0`);

  // --- Migración: token único de invitación (enlace para crear cuenta) ---
  await pool.query(`ALTER TABLE invitations ADD COLUMN IF NOT EXISTS token TEXT`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS invitations_token_idx ON invitations(token)`);
  // Rellena las invitaciones existentes que aún no tienen token
  {
    const { rows: noToken } = await pool.query(`SELECT id FROM invitations WHERE token IS NULL`);
    for (const r of noToken) {
      await pool.query(`UPDATE invitations SET token = $1 WHERE id = $2`,
        [randomBytes(24).toString('hex'), r.id]);
    }
  }

  const superEmail = (process.env.SUPERUSER_EMAIL || 'jaimeted@gmail.com').toLowerCase();

  // ════════════════════════════════════════════════════════════
  // Migración multi-tenant: tabla clinics + clinic_id en todo
  // ════════════════════════════════════════════════════════════

  // 1) Tabla de clínicas
  await pool.query(`
    CREATE TABLE IF NOT EXISTS clinics (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      owner_email TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // 2) Garantiza la clínica "demo" (donde se reasignan los datos previos a multi-tenant)
  const demoRes = await pool.query(
    `INSERT INTO clinics (slug, name, owner_email) VALUES ('demo', 'Clínica Demo', $1)
     ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug RETURNING id`,
    [superEmail]
  );
  const demoClinicId: number = demoRes.rows[0].id;

  // 3) Agregar clinic_id a todas las tablas que pertenecen a una clínica
  const tenantTables = ['users','doctors','appointments','medical_info','clinical_records',
                        'inventory','reminders','invitations','accounts','activity_log'];
  for (const t of tenantTables) {
    await pool.query(`ALTER TABLE ${t} ADD COLUMN IF NOT EXISTS clinic_id INTEGER REFERENCES clinics(id) ON DELETE CASCADE`);
  }

  // 4) Reasignar las filas existentes a la clínica "demo"
  //    (excepto al superuser de accounts, que vive fuera de toda clínica)
  for (const t of ['users','doctors','appointments','medical_info','clinical_records',
                   'inventory','reminders','invitations','activity_log']) {
    await pool.query(`UPDATE ${t} SET clinic_id = $1 WHERE clinic_id IS NULL`, [demoClinicId]);
  }
  await pool.query(`UPDATE accounts SET clinic_id = $1 WHERE clinic_id IS NULL AND email <> $2`,
    [demoClinicId, superEmail]);

  // 5) Hacer clinic_id NOT NULL donde aplica (en accounts es nullable solo para el superuser)
  for (const t of ['users','doctors','appointments','medical_info','clinical_records',
                   'inventory','reminders','invitations']) {
    await pool.query(`ALTER TABLE ${t} ALTER COLUMN clinic_id SET NOT NULL`);
  }

  // 6) Convertir constraints únicos globales en compuestos por clínica
  //    (el mismo correo puede existir como cuenta/invitación/médico/paciente en clínicas distintas)
  await pool.query(`ALTER TABLE accounts DROP CONSTRAINT IF EXISTS accounts_email_key`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS accounts_clinic_email_idx ON accounts(clinic_id, email)`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS accounts_super_email_idx ON accounts(email) WHERE clinic_id IS NULL`);

  await pool.query(`ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_email_key`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS invitations_clinic_email_idx ON invitations(clinic_id, email)`);

  await pool.query(`ALTER TABLE doctors DROP CONSTRAINT IF EXISTS doctors_email_key`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS doctors_clinic_email_idx ON doctors(clinic_id, email)`);

  await pool.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_key`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS users_clinic_email_idx ON users(clinic_id, email) WHERE email IS NOT NULL`);

  // 7) Nuevo rol "clinic_admin" (dueño/admin de una clínica)
  await pool.query(`ALTER TABLE accounts DROP CONSTRAINT IF EXISTS accounts_role_check`);
  await pool.query(`ALTER TABLE accounts ADD CONSTRAINT accounts_role_check CHECK(role IN ('superuser','clinic_admin','staff'))`);

  // 8) activity_log: flag "internal" para acciones ocultas del super admin
  //    + índice para consultas por clínica
  await pool.query(`ALTER TABLE activity_log ADD COLUMN IF NOT EXISTS internal BOOLEAN NOT NULL DEFAULT false`);
  await pool.query(`CREATE INDEX IF NOT EXISTS activity_log_clinic_idx ON activity_log(clinic_id, created_at DESC)`);

  // 9) Ajustes financieros por clínica: moneda, IVA por defecto, próximo número de factura
  await pool.query(`
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'HNL';
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS tax_rate NUMERIC NOT NULL DEFAULT 0;
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS next_invoice_number INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS address TEXT;
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS tax_id TEXT;
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS phone TEXT;
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS logo_url TEXT;
  `);

  // 10) Finanzas: catálogo de procedimientos
  await pool.query(`
    CREATE TABLE IF NOT EXISTS procedures (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
      code TEXT,
      name TEXT NOT NULL,
      description TEXT,
      default_price NUMERIC NOT NULL DEFAULT 0,
      duration_minutes INTEGER,
      active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS procedures_clinic_idx ON procedures(clinic_id);
  `);

  // 11) Facturas + items + abonos
  await pool.query(`
    CREATE TABLE IF NOT EXISTS invoices (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
      number INTEGER NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      doctor_id INTEGER REFERENCES doctors(id) ON DELETE SET NULL,
      appointment_id INTEGER REFERENCES appointments(id) ON DELETE SET NULL,
      date DATE NOT NULL,
      subtotal NUMERIC NOT NULL DEFAULT 0,
      tax_rate NUMERIC NOT NULL DEFAULT 0,
      tax NUMERIC NOT NULL DEFAULT 0,
      discount NUMERIC NOT NULL DEFAULT 0,
      total NUMERIC NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'issued' CHECK(status IN ('draft','issued','partial','paid','cancelled')),
      notes TEXT,
      created_by_email TEXT,
      created_by_name TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS invoices_clinic_number_idx ON invoices(clinic_id, number);
    CREATE INDEX IF NOT EXISTS invoices_user_idx ON invoices(clinic_id, user_id, date DESC);
    CREATE INDEX IF NOT EXISTS invoices_date_idx ON invoices(clinic_id, date DESC);

    CREATE TABLE IF NOT EXISTS invoice_items (
      id SERIAL PRIMARY KEY,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      procedure_id INTEGER REFERENCES procedures(id) ON DELETE SET NULL,
      description TEXT NOT NULL,
      quantity NUMERIC NOT NULL DEFAULT 1,
      unit_price NUMERIC NOT NULL DEFAULT 0,
      total NUMERIC NOT NULL DEFAULT 0,
      position INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS invoice_items_invoice_idx ON invoice_items(invoice_id, position);

    CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      amount NUMERIC NOT NULL,
      method TEXT NOT NULL CHECK(method IN ('cash','card','transfer','other')),
      reference TEXT,
      date DATE NOT NULL,
      notes TEXT,
      received_by_email TEXT,
      received_by_name TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS payments_invoice_idx ON payments(invoice_id);
    CREATE INDEX IF NOT EXISTS payments_clinic_date_idx ON payments(clinic_id, date DESC);
  `);

  // 11b) Storage key del PDF generado para cada factura (se sube a R2 al crear).
  await pool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pdf_storage_key TEXT`);

  // 11c) Consentimientos informados firmados por el paciente.
  //   - consent_templates: plantillas reutilizables por clínica (cuerpo del documento).
  //   - consents: instancias firmadas (snapshot del cuerpo + firma + PDF).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS consent_templates (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS consent_templates_clinic_idx ON consent_templates(clinic_id);

    CREATE TABLE IF NOT EXISTS consents (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      template_id INTEGER REFERENCES consent_templates(id) ON DELETE SET NULL,
      appointment_id INTEGER REFERENCES appointments(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      signer_name TEXT NOT NULL,
      signer_document TEXT,
      signature_data_url TEXT NOT NULL,
      pdf_storage_key TEXT,
      signed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      signed_ip TEXT,
      signed_user_agent TEXT,
      witnessed_by_email TEXT,
      witnessed_by_name TEXT
    );
    CREATE INDEX IF NOT EXISTS consents_user_idx ON consents(clinic_id, user_id, signed_at DESC);
  `);

  // --- Migración: plantillas de consentimiento en PDF + firma remota por enlace ---
  // Las plantillas dejan de ser texto libre y pasan a ser un PDF subido por la clínica.
  // Un consentimiento puede quedar "pending" (asignado a una cita, con un enlace público
  // reutilizable para que el paciente firme desde su celular) antes de tener firma.
  await pool.query(`
    ALTER TABLE consent_templates ADD COLUMN IF NOT EXISTS pdf_storage_key TEXT;
    ALTER TABLE consent_templates ALTER COLUMN body DROP NOT NULL;

    ALTER TABLE consents ADD COLUMN IF NOT EXISTS public_code TEXT;
    ALTER TABLE consents ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'signed';
    ALTER TABLE consents DROP CONSTRAINT IF EXISTS consents_status_chk;
    ALTER TABLE consents ADD CONSTRAINT consents_status_chk CHECK (status IN ('pending','signed'));
    ALTER TABLE consents ALTER COLUMN body DROP NOT NULL;
    ALTER TABLE consents ALTER COLUMN signer_name DROP NOT NULL;
    ALTER TABLE consents ALTER COLUMN signature_data_url DROP NOT NULL;
    ALTER TABLE consents ALTER COLUMN signed_at DROP NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS consents_public_code_idx ON consents(public_code) WHERE public_code IS NOT NULL;
  `);

  // 12) Adjuntos a expedientes (RX, fotos intraorales, PDFs).
  //    Pueden estar asociados a una visita clínica (record_id) o ser del
  //    paciente en general (record_id NULL). Los bytes viven en R2.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS attachments (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      record_id INTEGER REFERENCES clinical_records(id) ON DELETE SET NULL,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes BIGINT NOT NULL,
      storage_key TEXT NOT NULL,
      uploaded_by_email TEXT,
      uploaded_by_name TEXT,
      uploaded_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS attachments_user_idx ON attachments(clinic_id, user_id, uploaded_at DESC);
    CREATE INDEX IF NOT EXISTS attachments_record_idx ON attachments(record_id) WHERE record_id IS NOT NULL;
  `);

  // --- Superusuario: cuenta global (clinic_id NULL), siempre tiene acceso ---
  const sup = await pool.query(`SELECT id FROM accounts WHERE email = $1 AND clinic_id IS NULL`, [superEmail]);
  if (!sup.rows[0]) {
    await pool.query(
      `INSERT INTO accounts (email, name, role, clinic_id) VALUES ($1, $2, 'superuser', NULL)`,
      [superEmail, 'Superusuario']
    );
  } else {
    await pool.query(`UPDATE accounts SET role = 'superuser' WHERE id = $1`, [sup.rows[0].id]);
  }

  // ════════════════════════════════════════════════════════════
  // Términos de Servicio: catálogo de versiones + aceptaciones
  // ════════════════════════════════════════════════════════════
  await pool.query(`
    CREATE TABLE IF NOT EXISTS terms_versions (
      id SERIAL PRIMARY KEY,
      version TEXT UNIQUE NOT NULL,
      content TEXT NOT NULL,
      content_hash TEXT NOT NULL,
      effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      is_current BOOLEAN NOT NULL DEFAULT FALSE
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS terms_acceptances (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER REFERENCES clinics(id) ON DELETE CASCADE,
      user_email TEXT NOT NULL,
      terms_version_id INTEGER NOT NULL REFERENCES terms_versions(id),
      accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      ip_address TEXT,
      user_agent TEXT
    );
  `);
  await pool.query(`CREATE INDEX IF NOT EXISTS terms_acceptances_lookup_idx ON terms_acceptances(user_email, terms_version_id)`);

  // Carga todos los terms/*.md del repo. Insert if missing, marca como vigente
  // al de mayor effective_from (orden alfabético del nombre del archivo).
  try {
    const termsDir = path.resolve(__dirname, '..', 'terms');
    const files = readdirSync(termsDir).filter(f => f.endsWith('.md')).sort();
    for (const file of files) {
      const version = file.replace(/\.md$/, ''); // ej "v1"
      const content = readFileSync(path.join(termsDir, file), 'utf8');
      const hash = createHash('sha256').update(content).digest('hex');
      // Si la versión ya existe pero su contenido cambió, NO se sobreescribe.
      // Hay que crear un archivo nuevo (v1_1.md) — los términos son append-only.
      await pool.query(
        `INSERT INTO terms_versions (version, content, content_hash) VALUES ($1, $2, $3)
         ON CONFLICT (version) DO NOTHING`,
        [version, content, hash]
      );
    }
    // Marca la versión más nueva como current
    if (files.length > 0) {
      const latestVersion = files[files.length - 1].replace(/\.md$/, '');
      await pool.query(`UPDATE terms_versions SET is_current = (version = $1)`, [latestVersion]);
    }
  } catch (e) {
    console.warn('No se pudieron cargar los términos desde backend/terms/:', e);
  }

  // ════════════════════════════════════════════════════════════
  // Tracking de visitas al sitio público (landing, login, registro)
  // ════════════════════════════════════════════════════════════
  await pool.query(`
    CREATE TABLE IF NOT EXISTS visits (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      session_id TEXT,
      path TEXT,
      host TEXT,
      referrer TEXT,
      referrer_source TEXT,
      utm_source TEXT,
      utm_medium TEXT,
      utm_campaign TEXT,
      ip TEXT,
      country TEXT,
      country_code TEXT,
      region TEXT,
      city TEXT,
      browser TEXT,
      os TEXT,
      device TEXT,
      user_agent TEXT,
      language TEXT
    );
    CREATE INDEX IF NOT EXISTS visits_created_idx ON visits(created_at DESC);
    CREATE INDEX IF NOT EXISTS visits_source_idx ON visits(referrer_source);
  `);

  // --- Migración: código público para las citas (QR de invitación) ---
  await pool.query(`ALTER TABLE appointments ADD COLUMN IF NOT EXISTS public_code TEXT`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS appointments_public_code_idx ON appointments(public_code)`);
  // Rellena las citas existentes que aún no tienen código
  const { rows: pending } = await pool.query(`SELECT id FROM appointments WHERE public_code IS NULL`);
  for (const r of pending) {
    let ok = false;
    while (!ok) {
      try {
        await pool.query(`UPDATE appointments SET public_code=$1 WHERE id=$2`, [generatePublicCode(), r.id]);
        ok = true;
      } catch {
        // colisión improbable de código: reintenta con otro
      }
    }
  }

  // --- Migración: procedimientos planificados por cita ---
  await pool.query(`
    CREATE TABLE IF NOT EXISTS appointment_procedures (
      id SERIAL PRIMARY KEY,
      appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
      procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE RESTRICT,
      quantity NUMERIC NOT NULL DEFAULT 1,
      unit_price NUMERIC NOT NULL DEFAULT 0,
      position INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS appointment_procedures_appt_idx
      ON appointment_procedures(appointment_id, position);
  `);

  // --- Migración: clínica de demostración ---
  // is_demo + demo_token habilitan un link público que cualquier visitante
  // puede usar para entrar al sistema (introduciendo su nombre) y ver/usar
  // la clínica como un sandbox compartido. demo_token es un secreto en la URL.
  await pool.query(`
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS demo_token TEXT;
    CREATE INDEX IF NOT EXISTS clinics_demo_token_idx ON clinics(demo_token) WHERE demo_token IS NOT NULL;
  `);

  // --- Migración: tipo de factura (cita vs venta de insumos) ---
  await pool.query(`
    ALTER TABLE invoices
      ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'appointment'
      CHECK(type IN ('appointment','supply'));
  `);
  // Backfill: las facturas existentes con appointment_id quedan 'appointment'
  // y las que no tengan cita (caso raro previo a este cambio) quedan 'supply'.
  await pool.query(`
    UPDATE invoices SET type='supply'
    WHERE appointment_id IS NULL AND type='appointment';
  `);
  // Constraint coherencia: appointment ⇒ cita obligatoria; supply ⇒ sin cita.
  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'invoices_type_appointment_chk'
      ) THEN
        ALTER TABLE invoices ADD CONSTRAINT invoices_type_appointment_chk
          CHECK (
            (type = 'appointment' AND appointment_id IS NOT NULL)
            OR (type = 'supply' AND appointment_id IS NULL)
          );
      END IF;
    END$$;
  `);

  // --- Migración: novedades del sistema (release notes) ---
  // Cada nota se publica con un timestamp `published_at`. Al abrir la app,
  // un usuario ve las notas cuyo `published_at` es POSTERIOR a su fecha de
  // alta (accounts.created_at) y que aún no ha acked (release_note_acks).
  // Así los usuarios nuevos no ven notas viejas y los existentes se enteran
  // de lo que se lanzó después de que entraron.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS release_notes (
      id SERIAL PRIMARY KEY,
      icon TEXT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS release_notes_published_idx
      ON release_notes(published_at DESC);

    CREATE TABLE IF NOT EXISTS release_note_acks (
      account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      release_note_id INTEGER NOT NULL REFERENCES release_notes(id) ON DELETE CASCADE,
      acked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (account_id, release_note_id)
    );
  `);

  // --- Novedad: Perfil y membrete oficial de la clínica ---
  try {
    const releaseTitle = '🏢 ¡Nuevo Membrete y Perfil Oficial de la Clínica!';
    const releaseBody = 'Ahora puedes configurar el logotipo, dirección física, teléfono de contacto y Registro Fiscal (RTN) de tu clínica desde la sección de **Ajustes**. Estos datos se incluirán automáticamente en el membrete de tus facturas y documentos PDF.';
    const existing = await pool.query(`SELECT id FROM release_notes WHERE title = $1`, [releaseTitle]);
    if (!existing.rows[0]) {
      await pool.query(
        `INSERT INTO release_notes (icon, title, body, published_at) VALUES ('🏢', $1, $2, NOW())`,
        [releaseTitle, releaseBody]
      );
    }
  } catch (e) {
    console.warn('No se pudo insertar la novedad de perfil de clínica:', e);
  }

  // --- Novedad: Alertas médicas y alergias visibles en citas ---
  try {
    const releaseTitle = '⚠️ ¡Alertas Médicas y Alergias Visibles en la Agenda!';
    const releaseBody = 'Ahora cuando abras una cita o veas la agenda, la plataforma te mostrará una **insignia destacada en rojo de Alerta Médica** si el paciente padece alergias a medicamentos (penicilina, látex, etc.) o condiciones clínicas preexistentes (diabetes, hipertensión), para garantizar su seguridad antes de atenderlo.';
    const existing = await pool.query(`SELECT id FROM release_notes WHERE title = $1`, [releaseTitle]);
    if (!existing.rows[0]) {
      await pool.query(
        `INSERT INTO release_notes (icon, title, body, published_at) VALUES ('⚠️', $1, $2, NOW())`,
        [releaseTitle, releaseBody]
      );
    }
  } catch (e) {
    console.warn('No se pudo insertar la novedad de alertas médicas:', e);
  }

  // --- Migración: soporte multi-país en pacientes ---
  // Cada clínica define un país por defecto (ISO alpha-2). Cada paciente puede
  // pertenecer a un país distinto — útil para clínicas fronterizas. Backfill:
  // pacientes existentes reciben el país por defecto de su clínica.
  await pool.query(`
    ALTER TABLE clinics ADD COLUMN IF NOT EXISTS default_country TEXT NOT NULL DEFAULT 'HN';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS country TEXT;
  `);
  await pool.query(`
    UPDATE users u SET country = c.default_country
    FROM clinics c WHERE u.clinic_id = c.id AND u.country IS NULL;
  `);

  // --- Migración: planes de tratamiento (procedimientos multi-sesión) ---
  // Algunos procedimientos requieren varias citas (ortodoncia, endodoncia
  // multirradicular, blanqueamiento). El catálogo declara las sesiones por
  // defecto y, al crear un plan para un paciente concreto, se puede ajustar
  // total + sesiones; el sistema desglosa precio por sesión y genera N citas.
  await pool.query(`
    ALTER TABLE procedures ADD COLUMN IF NOT EXISTS default_sessions INTEGER NOT NULL DEFAULT 1;

    CREATE TABLE IF NOT EXISTS treatment_plans (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
      procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE RESTRICT,
      total_amount NUMERIC NOT NULL,
      sessions_planned INTEGER NOT NULL CHECK (sessions_planned >= 1),
      per_session_amount NUMERIC NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed','cancelled')),
      notes TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS treatment_plans_user_idx
      ON treatment_plans(clinic_id, user_id, status);

    ALTER TABLE appointments ADD COLUMN IF NOT EXISTS treatment_plan_id
      INTEGER REFERENCES treatment_plans(id) ON DELETE SET NULL;
    ALTER TABLE appointments ADD COLUMN IF NOT EXISTS session_number INTEGER;
    CREATE INDEX IF NOT EXISTS appointments_plan_idx
      ON appointments(treatment_plan_id, session_number);
  `);

  // --- Migración: zona horaria por clínica ---
  // Antes "hoy" se calculaba con America/Bogota fijo (citas) o con UTC
  // (facturas, abonos, reportes). Cada clínica guarda ahora su zona IANA; las
  // existentes se rellenan según su país por defecto.
  await pool.query(`ALTER TABLE clinics ADD COLUMN IF NOT EXISTS timezone TEXT`);
  const tzMap = countryTimezoneMap();
  for (const [country, tz] of Object.entries(tzMap)) {
    await pool.query(
      `UPDATE clinics SET timezone = $1 WHERE timezone IS NULL AND default_country = $2`,
      [tz, country]
    );
  }
  await pool.query(`UPDATE clinics SET timezone = $1 WHERE timezone IS NULL`, [DEFAULT_TIMEZONE]);
  await pool.query(`
    ALTER TABLE clinics ALTER COLUMN timezone SET DEFAULT '${DEFAULT_TIMEZONE}';
    ALTER TABLE clinics ALTER COLUMN timezone SET NOT NULL;
  `);

  // --- Migración: recetas médicas ---
  // items es un arreglo JSON de medicamentos:
  //   [{ medication, dose, frequency, duration, instructions }]
  // Los datos del médico se guardan como snapshot: la receta es un documento
  // emitido y debe reimprimirse igual aunque luego se edite o borre el médico.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS prescriptions (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      doctor_id INTEGER REFERENCES doctors(id) ON DELETE SET NULL,
      appointment_id INTEGER REFERENCES appointments(id) ON DELETE SET NULL,
      date DATE NOT NULL,
      items JSONB NOT NULL DEFAULT '[]',
      notes TEXT,
      doctor_name TEXT,
      doctor_specialty TEXT,
      doctor_license TEXT,
      allergy_override BOOLEAN NOT NULL DEFAULT false,
      created_by_email TEXT,
      created_by_name TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS prescriptions_user_idx
      ON prescriptions(clinic_id, user_id, date DESC);

    CREATE TABLE IF NOT EXISTS prescription_templates (
      id SERIAL PRIMARY KEY,
      clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      items JSONB NOT NULL DEFAULT '[]',
      notes TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS prescription_templates_clinic_idx
      ON prescription_templates(clinic_id);
  `);

  // --- Novedad: Recetas médicas ---
  try {
    const releaseTitle = '💊 ¡Nuevas Recetas Médicas en PDF!';
    const releaseBody = 'Desde el expediente del paciente, en la pestaña **Recetas**, ya puedes emitir recetas con el membrete de tu clínica, guardar plantillas frecuentes (ej. "Post-extracción") y repetir recetas anteriores. El sistema te **avisa si un medicamento choca con las alergias** registradas del paciente.';
    const existing = await pool.query(`SELECT id FROM release_notes WHERE title = $1`, [releaseTitle]);
    if (!existing.rows[0]) {
      await pool.query(
        `INSERT INTO release_notes (icon, title, body, published_at) VALUES ('💊', $1, $2, NOW())`,
        [releaseTitle, releaseBody]
      );
    }
  } catch (e) {
    console.warn('No se pudo insertar la novedad de recetas:', e);
  }
}

export default pool;
