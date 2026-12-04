// Datos de contacto y demo para la página pública (landing).
//
// Se configuran por variables de entorno para no dejar en el código ni el
// token secreto de la demo ni un número de teléfono:
//
//   VITE_DEMO_URL=https://odontiacloud.com/demo/<slug>?t=<demo_token>
//   VITE_SALES_WHATSAPP=50499999999   (con código de país, solo dígitos)
//
// Si una variable no está definida, la landing oculta el botón que la usa.

export const DEMO_URL: string = (import.meta.env.VITE_DEMO_URL || '').trim();

export const SALES_WHATSAPP: string = (import.meta.env.VITE_SALES_WHATSAPP || '').replace(/\D/g, '');

export const SUPPORT_EMAIL = 'soporte@odontiacloud.com';

export function salesWhatsappUrl(message = 'Hola, quiero saber más de odontiacloud para mi clínica.'): string | null {
  if (!SALES_WHATSAPP) return null;
  return `https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

// Testimonios de clínicas reales (piloto). Agrega solo citas reales y con
// permiso de la persona; la sección se oculta mientras la lista esté vacía.
export interface Testimonial {
  quote: string;
  name: string;    // "Dra. Ana Pérez"
  clinic: string;  // "Clínica Dental Sonrisas · Tegucigalpa"
  photo?: string;  // ruta en /public, opcional
}
export const TESTIMONIALS: Testimonial[] = [];
