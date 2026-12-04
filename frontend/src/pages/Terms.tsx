import { useEffect, useState, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../api/client';
import { SUPPORT_EMAIL } from '../config/marketing';

// Página pública con los Términos de Servicio vigentes (los mismos que se
// aceptan al crear la clínica). El contenido viene de /api/terms/current.

// Negritas (**x**) e itálicas (*x*) dentro de una línea, sin HTML crudo.
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    out.push(tok.startsWith('**')
      ? <strong key={m.index}>{tok.slice(2, -2)}</strong>
      : <em key={m.index}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Markdown mínimo: títulos, listas, separadores y párrafos.
export function renderTerms(md: string): ReactNode[] {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) {
      blocks.push(<p key={blocks.length} className="mt-3 text-gray-700 leading-relaxed">{inline(para.join(' '))}</p>);
      para = [];
    }
    if (list.length) {
      blocks.push(
        <ul key={blocks.length} className="mt-2 ml-5 list-disc space-y-1 text-gray-700">
          {list.map((li, i) => <li key={i}>{inline(li)}</li>)}
        </ul>
      );
      list = [];
    }
  };
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) { flush(); continue; }
    if (line.startsWith('# ')) { flush(); blocks.push(<h1 key={blocks.length} className="text-2xl sm:text-3xl font-bold text-gray-900">{inline(line.slice(2))}</h1>); continue; }
    if (line.startsWith('## ')) { flush(); blocks.push(<h2 key={blocks.length} className="mt-8 text-lg font-bold text-gray-900">{inline(line.slice(3))}</h2>); continue; }
    if (line.trim() === '---') { flush(); blocks.push(<hr key={blocks.length} className="my-6 border-gray-200" />); continue; }
    if (/^\s*- /.test(line)) { if (para.length) flush(); list.push(line.replace(/^\s*- /, '')); continue; }
    if (list.length) flush();
    para.push(line.trim());
  }
  flush();
  return blocks;
}

export default function Terms() {
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    document.title = 'Términos de Servicio · odontiacloud';
    api.terms.current().then(t => setContent(t.content)).catch(() => setError(true));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      <header className="max-w-3xl mx-auto px-5 py-5 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src="/icono.png" alt="" className="h-8 w-8 object-contain" />
          <span className="font-bold text-gray-900">odontiacloud</span>
        </Link>
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-blue-700">
          <ArrowLeft className="w-4 h-4" /> Volver
        </Link>
      </header>
      <main className="max-w-3xl mx-auto px-5 pb-16">
        <article className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-10 text-[15px]">
          {content ? renderTerms(content)
            : error ? (
              <p className="text-gray-600">
                No pudimos cargar los Términos en este momento. Escríbenos a{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="text-blue-600 hover:underline">{SUPPORT_EMAIL}</a>{' '}
                y te los enviamos.
              </p>
            ) : <p className="text-gray-400 text-sm">Cargando…</p>}
        </article>
      </main>
    </div>
  );
}
