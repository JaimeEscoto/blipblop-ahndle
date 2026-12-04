/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  /** Enlace público a la clínica demo (incluye el token). Opcional. */
  readonly VITE_DEMO_URL?: string;
  /** WhatsApp de ventas, con código de país, solo dígitos. Opcional. */
  readonly VITE_SALES_WHATSAPP?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
