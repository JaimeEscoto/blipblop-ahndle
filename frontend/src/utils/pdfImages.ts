// Helpers de imagen compartidos por los generadores de PDF (facturas, recetas).

// Devuelve la imagen como data URL. Acepta data URLs (el logo guardado en
// Ajustes) o rutas/URLs que se descargan. null si no se puede cargar.
export async function loadImageDataUrl(url: string): Promise<string | null> {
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

// Formato para jsPDF.addImage. null para formatos que jsPDF no dibuja de
// forma fiable (webp, svg…): en ese caso el PDF se genera sin logo.
export function imageFormat(dataUrl: string): 'PNG' | 'JPEG' | null {
  const m = /^data:image\/(png|jpe?g)/i.exec(dataUrl);
  if (!m) return null;
  return m[1].toLowerCase() === 'png' ? 'PNG' : 'JPEG';
}
