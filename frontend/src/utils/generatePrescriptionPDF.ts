import { jsPDF } from 'jspdf';
import { Prescription, FinanceSettings, User } from '../api/client';
import { ageFrom } from './date';

type RGB = [number, number, number];

async function loadImageDataUrl(url: string): Promise<string | null> {
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>(resolve => {
      const r = new FileReader();
      r.onloadend = () => resolve(r.result as string);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch { return null; }
}

function imageFormat(dataUrl: string): string | null {
  const m = /^data:image\/(png|jpe?g)/i.exec(dataUrl);
  if (!m) return null; // jsPDF no dibuja webp/svg de forma fiable
  return m[1].toLowerCase() === 'png' ? 'PNG' : 'JPEG';
}

export interface PrescriptionPdfInput {
  prescription: Prescription;
  patient: Pick<User, 'name' | 'document_id' | 'document_type' | 'birth_date'>;
  clinic: Pick<FinanceSettings, 'name' | 'address' | 'phone' | 'tax_id' | 'logo_url'> & { slug?: string | null };
  allergies?: string | null;
}

// Receta en media carta vertical (5.5" × 8.5"), el formato habitual de
// recetario en Centroamérica. Devuelve el PDF como Blob.
export async function generatePrescriptionPDF({ prescription: rx, patient, clinic, allergies }: PrescriptionPdfInput): Promise<Blob> {
  const W = 139.7, H = 215.9;
  const M = 10; // margen lateral
  const doc = new jsPDF({ unit: 'mm', format: [W, H], orientation: 'portrait' });

  const navy: RGB = [15, 47, 79];
  const ink: RGB = [30, 41, 59];
  const gray: RGB = [100, 116, 139];
  const line: RGB = [203, 213, 225];
  const red: RGB = [185, 28, 28];

  // ── Membrete ───────────────────────────────────────────
  let textX = M;
  const logo = await loadImageDataUrl(clinic.logo_url || '/icono.png');
  const fmt = logo ? imageFormat(logo) : null;
  if (logo && fmt) {
    try {
      const props = doc.getImageProperties(logo);
      const h = 16;
      const w = Math.min(30, (props.width / props.height) * h);
      doc.addImage(logo, fmt, M, 8, w, h);
      textX = M + w + 4;
    } catch { /* logo ilegible: seguimos sin él */ }
  }

  doc.setTextColor(...navy);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  const clinicName = clinic.name || 'Clínica';
  doc.text(doc.splitTextToSize(clinicName, W - textX - 34)[0], textX, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...gray);
  let hy = 17;
  if (clinic.address) {
    const lines = doc.splitTextToSize(clinic.address, W - textX - 34).slice(0, 2);
    doc.text(lines, textX, hy);
    hy += lines.length * 3;
  }
  const idLine = [clinic.phone ? `Tel. ${clinic.phone}` : null, clinic.tax_id ? `RTN: ${clinic.tax_id}` : null]
    .filter(Boolean).join(' · ');
  if (idLine) doc.text(idLine, textX, hy);

  // Bloque "RECETA" a la derecha
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...navy);
  doc.text('RECETA MÉDICA', W - M, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...gray);
  doc.text(`No. ${String(rx.id).padStart(5, '0')}`, W - M, 16.5, { align: 'right' });
  doc.text(`Fecha: ${rx.date}`, W - M, 20.5, { align: 'right' });

  doc.setDrawColor(...navy);
  doc.setLineWidth(0.6);
  doc.line(M, 28, W - M, 28);

  // ── Paciente ───────────────────────────────────────────
  let y = 34;
  doc.setFontSize(8.5);
  doc.setTextColor(...gray);
  doc.text('Paciente:', M, y);
  doc.setTextColor(...ink);
  doc.setFont('helvetica', 'bold');
  doc.text(doc.splitTextToSize(patient.name, W - 2 * M - 16)[0], M + 15, y);
  doc.setFont('helvetica', 'normal');
  y += 4.5;

  const age = ageFrom(patient.birth_date, rx.date);
  const meta = [
    age !== null ? `Edad: ${age} años` : null,
    patient.document_id ? `${patient.document_type || 'Documento'}: ${patient.document_id}` : null,
  ].filter(Boolean).join('     ');
  if (meta) {
    doc.setTextColor(...gray);
    doc.text(meta, M, y);
    y += 4.5;
  }

  const allergyText = (allergies || '').trim();
  if (allergyText) {
    doc.setTextColor(...red);
    doc.setFont('helvetica', 'bold');
    const al = doc.splitTextToSize(`Alergias: ${allergyText}`, W - 2 * M).slice(0, 2);
    doc.text(al, M, y);
    doc.setFont('helvetica', 'normal');
    y += al.length * 3.8;
  }

  doc.setDrawColor(...line);
  doc.setLineWidth(0.2);
  doc.line(M, y, W - M, y);
  y += 7;

  // ── Rp/ ─────────────────────────────────────────────────
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(16);
  doc.setTextColor(...navy);
  doc.text('Rp/', M, y);
  y += 6;

  const SIGNATURE_SPACE = 34; // reserva al pie para la firma
  const ensureSpace = (needed: number) => {
    if (y + needed > H - SIGNATURE_SPACE) {
      doc.addPage([W, H], 'portrait');
      y = 16;
    }
  };

  const contentW = W - 2 * M - 6;
  rx.items.forEach((it, idx) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const medLines = doc.splitTextToSize(it.medication, contentW);
    const posology = [it.dose, it.frequency, it.duration ? `por ${it.duration}` : ''].filter(Boolean).join(' · ');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const posLines = posology ? doc.splitTextToSize(posology, contentW) : [];
    const insLines = it.instructions ? doc.splitTextToSize(it.instructions, contentW) : [];
    ensureSpace(medLines.length * 4.2 + posLines.length * 3.8 + insLines.length * 3.6 + 4);

    doc.setTextColor(...ink);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`${idx + 1}.`, M, y);
    doc.text(medLines, M + 6, y);
    y += medLines.length * 4.2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    if (posLines.length) {
      doc.text(posLines, M + 6, y);
      y += posLines.length * 3.8;
    }
    if (insLines.length) {
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(...gray);
      doc.text(insLines, M + 6, y);
      doc.setFont('helvetica', 'normal');
      y += insLines.length * 3.6;
    }
    y += 3;
  });

  // ── Indicaciones generales ─────────────────────────────
  if (rx.notes) {
    doc.setFontSize(8.5);
    const lines = doc.splitTextToSize(rx.notes, W - 2 * M);
    ensureSpace(lines.length * 3.8 + 8);
    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...ink);
    doc.text('INDICACIONES', M, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...gray);
    doc.text(lines, M, y);
  }

  // ── Firma (en la última página) ────────────────────────
  const sy = H - 24;
  const sx1 = W / 2 - 30, sx2 = W / 2 + 30;
  doc.setDrawColor(...ink);
  doc.setLineWidth(0.3);
  doc.line(sx1, sy, sx2, sy);
  doc.setTextColor(...ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  if (rx.doctor_name) doc.text(`Dr(a). ${rx.doctor_name}`, W / 2, sy + 4, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...gray);
  const sub = [rx.doctor_specialty, rx.doctor_license ? `Colegiación ${rx.doctor_license}` : null].filter(Boolean).join(' · ');
  if (sub) doc.text(sub, W / 2, sy + 7.5, { align: 'center' });

  // ── Pie en todas las páginas ───────────────────────────
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(6.5);
    doc.setTextColor(...gray);
    const footer = `Receta No. ${String(rx.id).padStart(5, '0')}${pages > 1 ? ` · Página ${p} de ${pages}` : ''} · odontiacloud.com`;
    doc.text(footer, W / 2, H - 6, { align: 'center' });
  }

  return doc.output('blob');
}
