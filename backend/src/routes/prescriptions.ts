import { Router, Request, Response } from 'express';
import pool from '../database';
import { requireAuth, requireClinicMember } from '../auth';
import { requireClinic } from '../tenant';
import { clinicToday } from '../lib/time';
import { normalizeItems, cleanNotes } from '../lib/prescriptions';

const router = Router();
router.use(requireClinic, requireAuth, requireClinicMember);

const SELECT_PRESCRIPTION = `
  SELECT p.id, p.user_id, p.doctor_id, p.appointment_id,
    TO_CHAR(p.date, 'YYYY-MM-DD') AS date,
    p.items, p.notes, p.doctor_name, p.doctor_specialty, p.doctor_license,
    p.allergy_override, p.created_by_email, p.created_by_name, p.created_at,
    u.name AS user_name
  FROM prescriptions p
  JOIN users u ON u.id = p.user_id
`;

const isId = (v: unknown) => /^\d+$/.test(String(v ?? ''));

// ── Plantillas (antes de /:id para que "templates" no se tome como id) ──

router.get('/templates', async (req: Request, res: Response) => {
  const { rows } = await pool.query(
    `SELECT id, name, items, notes, created_at FROM prescription_templates
     WHERE clinic_id = $1 ORDER BY name ASC`,
    [req.clinic!.id]
  );
  res.json(rows);
});

router.post('/templates', async (req: Request, res: Response) => {
  const name = String(req.body.name || '').trim().slice(0, 120);
  if (!name) return res.status(400).json({ error: 'La plantilla necesita un nombre' });
  const norm = normalizeItems(req.body.items);
  if ('error' in norm) return res.status(400).json({ error: norm.error });
  const { rows } = await pool.query(
    `INSERT INTO prescription_templates (clinic_id, name, items, notes)
     VALUES ($1, $2, $3::jsonb, $4)
     RETURNING id, name, items, notes, created_at`,
    [req.clinic!.id, name, JSON.stringify(norm.items), cleanNotes(req.body.notes)]
  );
  res.status(201).json(rows[0]);
});

router.delete('/templates/:id', async (req: Request, res: Response) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Plantilla no encontrada' });
  const { rows } = await pool.query(
    `DELETE FROM prescription_templates WHERE id = $1 AND clinic_id = $2 RETURNING id, name`,
    [req.params.id, req.clinic!.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Plantilla no encontrada' });
  res.json(rows[0]);
});

// ── Recetas ─────────────────────────────────────────────────────────────

router.get('/', async (req: Request, res: Response) => {
  const userId = req.query.user_id;
  if (!isId(userId)) return res.status(400).json({ error: 'Paciente requerido' });
  const { rows } = await pool.query(
    `${SELECT_PRESCRIPTION} WHERE p.clinic_id = $1 AND p.user_id = $2
     ORDER BY p.date DESC, p.id DESC`,
    [req.clinic!.id, userId]
  );
  res.json(rows);
});

router.get('/:id', async (req: Request, res: Response) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Receta no encontrada' });
  const { rows } = await pool.query(
    `${SELECT_PRESCRIPTION} WHERE p.id = $1 AND p.clinic_id = $2`,
    [req.params.id, req.clinic!.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Receta no encontrada' });
  res.json(rows[0]);
});

router.post('/', async (req: Request, res: Response) => {
  const { user_id, doctor_id, appointment_id, date } = req.body;
  const clinicId = req.clinic!.id;
  if (!isId(user_id)) return res.status(400).json({ error: 'Paciente requerido' });
  if (!isId(doctor_id)) return res.status(400).json({ error: 'Selecciona el médico que prescribe' });

  const norm = normalizeItems(req.body.items);
  if ('error' in norm) return res.status(400).json({ error: norm.error });

  if (date !== undefined && date !== null && date !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    return res.status(400).json({ error: 'Fecha inválida' });
  }
  const useDate = date || clinicToday(req.clinic!.timezone);

  // Paciente, médico y (opcional) cita deben pertenecer a esta clínica.
  const [u, d] = await Promise.all([
    pool.query('SELECT 1 FROM users WHERE id = $1 AND clinic_id = $2', [user_id, clinicId]),
    pool.query('SELECT name, specialty, license_number FROM doctors WHERE id = $1 AND clinic_id = $2', [doctor_id, clinicId]),
  ]);
  if (!u.rows[0]) return res.status(404).json({ error: 'Paciente no encontrado' });
  if (!d.rows[0]) return res.status(404).json({ error: 'Médico no encontrado' });

  let appointmentRef: number | null = null;
  if (appointment_id !== undefined && appointment_id !== null && appointment_id !== '') {
    if (!isId(appointment_id)) return res.status(400).json({ error: 'Cita inválida' });
    const ap = await pool.query(
      'SELECT 1 FROM appointments WHERE id = $1 AND clinic_id = $2 AND user_id = $3',
      [appointment_id, clinicId, user_id]
    );
    if (!ap.rows[0]) return res.status(404).json({ error: 'La cita no existe o no pertenece a este paciente' });
    appointmentRef = Number(appointment_id);
  }

  const doctor = d.rows[0];
  const { rows } = await pool.query(
    `INSERT INTO prescriptions
       (clinic_id, user_id, doctor_id, appointment_id, date, items, notes,
        doctor_name, doctor_specialty, doctor_license, allergy_override,
        created_by_email, created_by_name)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13)
     RETURNING id`,
    [clinicId, user_id, doctor_id, appointmentRef, useDate, JSON.stringify(norm.items),
     cleanNotes(req.body.notes), doctor.name, doctor.specialty, doctor.license_number,
     req.body.allergy_override === true, req.account!.email, req.account!.name]
  );
  const full = await pool.query(`${SELECT_PRESCRIPTION} WHERE p.id = $1`, [rows[0].id]);
  res.status(201).json(full.rows[0]);
});

router.delete('/:id', async (req: Request, res: Response) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Receta no encontrada' });
  const existing = await pool.query(
    `${SELECT_PRESCRIPTION} WHERE p.id = $1 AND p.clinic_id = $2`,
    [req.params.id, req.clinic!.id]
  );
  if (!existing.rows[0]) return res.status(404).json({ error: 'Receta no encontrada' });
  await pool.query('DELETE FROM prescriptions WHERE id = $1 AND clinic_id = $2', [req.params.id, req.clinic!.id]);
  res.json(existing.rows[0]);
});

export default router;
