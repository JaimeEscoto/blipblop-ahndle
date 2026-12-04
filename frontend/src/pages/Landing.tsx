import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar, Users, Stethoscope, FileText, Wallet, ShieldCheck, MessageCircle,
  Activity, ArrowRight, CheckCircle2, ClipboardList, BarChart3, Search,
  Pill, AlertTriangle, Copy, Building2, Smartphone, Lock, Database, KeyRound, PlayCircle,
  Mail, Link2, Receipt,
} from 'lucide-react';
import { trackVisit } from '../utils/track';
import { DEMO_URL, SUPPORT_EMAIL, salesWhatsappUrl, TESTIMONIALS } from '../config/marketing';

const WHATSAPP_URL = salesWhatsappUrl();

export default function Landing() {
  useEffect(() => {
    trackVisit('/');
    document.title = 'odontiacloud · Software para clínicas dentales';
  }, []);

  // La barra fija de móvil aparece cuando los botones del hero salen de
  // pantalla y se esconde de nuevo al llegar al CTA final (que ya los repite).
  const heroCtaRef = useRef<HTMLDivElement>(null);
  const finalCtaRef = useRef<HTMLElement>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);
  useEffect(() => {
    const targets = [heroCtaRef.current, finalCtaRef.current].filter((el): el is HTMLElement => !!el);
    if (!targets.length || typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<Element>();
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
      }
      setShowStickyCta(visible.size === 0);
    });
    targets.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#eaf6fb] via-blue-50 to-[#e6fbfd] text-gray-800">
      {/* ── Header ───────────────────────────────────────────── */}
      <header className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <img src="/icono.png" alt="" className="h-8 w-8 sm:h-9 sm:w-9 object-contain" />
          <span className="font-bold text-gray-900 text-[15px] sm:text-base">odontiacloud</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm text-gray-600">
          <a href="#modulos" className="hover:text-blue-700">Funciones</a>
          <a href="#seguridad" className="hover:text-blue-700">Seguridad</a>
          <a href="#precio" className="hover:text-blue-700">Precio</a>
          <a href="#faq" className="hover:text-blue-700">Preguntas</a>
        </nav>
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-blue-700 whitespace-nowrap">
            Entrar
          </Link>
          <Link to="/crear-clinica"
            className="hidden sm:inline-flex text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 rounded-lg shadow-sm whitespace-nowrap">
            Crear mi clínica
          </Link>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 pt-6 sm:pt-10 pb-14 grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-blue-100 text-blue-700 text-xs font-medium px-3 py-1 rounded-full">
            <Stethoscope className="w-3.5 h-3.5" /> Software para clínicas dentales · Hecho en Honduras
          </div>
          <h1 className="mt-4 text-[2.15rem] sm:text-5xl font-bold text-gray-900 leading-[1.1] tracking-tight">
            Menos papeles, menos citas perdidas y <span className="text-blue-600">cobros al día</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-gray-600 max-w-lg">
            Agenda, expedientes con odontograma, recetas, consentimientos firmados y cobros de tu
            clínica en un solo lugar. Desde la computadora o el celular, con tu logo y tu RTN.
          </p>
          <div ref={heroCtaRef} className="mt-7 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
            <Link to="/crear-clinica"
              className="inline-flex justify-center items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 shadow-md">
              Crear mi clínica gratis <ArrowRight className="w-4 h-4" />
            </Link>
            {DEMO_URL ? (
              <a href={DEMO_URL}
                className="inline-flex justify-center items-center gap-2 px-5 py-3 rounded-xl bg-white text-gray-800 font-medium hover:bg-gray-50 border border-gray-200">
                <PlayCircle className="w-4 h-4 text-blue-600" /> Probar la demo sin registrarme
              </a>
            ) : (
              <a href="#modulos"
                className="inline-flex justify-center items-center gap-2 px-5 py-3 rounded-xl bg-white text-gray-800 font-medium hover:bg-gray-50 border border-gray-200">
                Ver funciones
              </a>
            )}
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
            <li className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-green-600" /> Gratis para empezar</li>
            <li className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-green-600" /> Sin tarjeta de crédito</li>
            <li className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-green-600" /> Lista en 1 minuto</li>
          </ul>
        </div>

        <AppMockup />
      </section>

      {/* ── Strip de hechos ──────────────────────────────────── */}
      <section className="relative z-10 border-y border-blue-100/60 bg-white/50 backdrop-blur">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-5 grid grid-cols-2 md:grid-cols-4 gap-4">
          <Fact icon={Link2} title="Tu propio enlace" sub="odontiacloud.com/tu-clinica" />
          <Fact icon={Users} title="Todo tu equipo" sub="cada quien con su cuenta" />
          <Fact icon={Smartphone} title="Computadora y celular" sub="se instala como app" />
          <Fact icon={Receipt} title="Tu moneda y tu RTN" sub="Lempiras, USD y más" />
        </div>
      </section>

      {/* ── Del día a día ────────────────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 pt-16 sm:pt-20">
        <SectionTitle eyebrow="Pensado para el consultorio" title="Lo que usas en cada consulta"
          subtitle="Detalles que ahorran tiempo y evitan errores, no solo pantallas para llenar." />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
          <DailyCard icon={Pill} color="indigo" title="Recetas en un clic"
            text="Receta en PDF con tu membrete, plantillas frecuentes y aviso si el medicamento choca con las alergias del paciente." />
          <DailyCard icon={AlertTriangle} color="red" title="Alerta médica en la agenda"
            text="Antes de atender ves si el paciente es alérgico a la penicilina o tiene diabetes o hipertensión." />
          <DailyCard icon={Building2} color="blue" title="Tu logo en cada documento"
            text="Facturas y recetas salen con tu logo, dirección, teléfono y RTN." />
          <DailyCard icon={Copy} color="teal" title="Pacientes que vuelven"
            text="Duplica una cita con el mismo paciente, doctor y procedimientos; solo eliges la nueva fecha." />
        </div>
      </section>

      {/* ── Funciones agrupadas ──────────────────────────────── */}
      <section id="modulos" className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 scroll-mt-4">
        <SectionTitle eyebrow="Funciones" title="Todo tu consultorio en cuatro áreas"
          subtitle="Una sola plataforma: no necesitas una agenda en un lado, expedientes en otro y cobros en Excel." />
        <div className="grid md:grid-cols-2 gap-4 sm:gap-5 mt-10">
          <AreaCard icon={FileText} title="Atender" text="El expediente completo de cada paciente."
            items={[
              'Odontograma por pieza y por cara (caries, obturaciones, coronas, extracciones)',
              'Historia clínica, alergias y antecedentes médicos',
              'Recetas en PDF con aviso de alergias',
              'Consentimientos firmados en pantalla o desde el celular del paciente',
              'Radiografías, fotos y documentos adjuntos',
            ]} />
          <AreaCard icon={Calendar} title="Agendar" text="Una agenda clara que todo el equipo ve igual."
            items={[
              'Vista de lista y calendario mensual',
              'Enlace y código QR de cada cita para el paciente',
              'Recordatorio por WhatsApp con el mensaje ya escrito',
              'Planes de tratamiento por sesiones con citas generadas automáticamente',
              'Duplicar citas para pacientes recurrentes',
            ]} />
          <AreaCard icon={Wallet} title="Cobrar" text="Sabes cuánto entra y quién te debe."
            items={[
              'Facturas internas en PDF con tu numeración, logo y RTN',
              'Pagos parciales y saldo por paciente',
              'Catálogo de procedimientos con precios',
              'Reportes por día, método de pago, doctor y procedimiento',
            ]} />
          <AreaCard icon={ClipboardList} title="Administrar" text="Control sin complicaciones."
            items={[
              'Invita a doctores y asistentes por correo',
              'Solo el administrador gestiona usuarios y la configuración',
              'Bitácora: quién vio o cambió cada expediente y cuándo',
              'Inventario con alerta de existencias bajas',
              'Buscador de pacientes, citas y facturas desde cualquier pantalla',
            ]} />
        </div>
      </section>

      {/* ── Cómo funciona ────────────────────────────────────── */}
      <section id="como-funciona" className="relative z-10 bg-white/60 backdrop-blur border-y border-blue-100/60">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <SectionTitle eyebrow="Empezar" title="En 3 pasos estás trabajando" />
          <div className="grid md:grid-cols-3 gap-4 sm:gap-6 mt-10">
            <Step n={1} title="Crea tu clínica" text="Entra con tu cuenta de Google, elige el nombre y el enlace de tu clínica. Toma menos de un minuto." />
            <Step n={2} title="Invita a tu equipo" text="Envía invitaciones por correo. Cada persona entra con su propia cuenta y todo queda en la bitácora." />
            <Step n={3} title="Empieza a trabajar" text="Carga tus pacientes (también desde un archivo CSV), agenda citas y llena el odontograma." />
          </div>
        </div>
      </section>

      {/* ── Showcase ─────────────────────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 space-y-16 sm:space-y-20">
        <Showcase reverse={false}
          eyebrow="Expediente" title="El odontograma como lo dibujas en papel"
          text="Marca caries y obturaciones en cada cara del diente, y coronas, implantes o extracciones en la pieza completa. Junto al historial, las radiografías y las alergias del paciente."
          bullets={['Odontograma por pieza y por cara', 'Historial de cada visita con su doctor', 'Radiografías y fotos en el expediente']}
          visual={<MockOdontogram />}
        />
        <Showcase reverse={true}
          eyebrow="Recetas" title="Recetas claras, sin letra ilegible"
          text="Elige el medicamento, la dosis y la duración; la receta sale en PDF con tu membrete y tu firma. Si el paciente es alérgico, el sistema te avisa antes de emitirla."
          bullets={['Plantillas como "Post-extracción"', 'Aviso de alergias por familia de medicamentos', 'Repite una receta anterior en un clic']}
          visual={<MockPrescription />}
        />
        <Showcase reverse={false}
          eyebrow="Cobros" title="Cobros y saldos sin Excel"
          text="Factura los procedimientos de la cita, registra abonos y ve al instante quién tiene saldo pendiente. Los reportes te muestran cuánto entró por día, doctor y método de pago."
          bullets={['Pagos parciales y saldos', 'Impuesto y moneda configurables', 'Reportes de ingresos y cuentas por cobrar']}
          visual={<MockFinance />}
        />
      </section>

      {/* ── CTA intermedio ───────────────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 pb-16 sm:pb-20">
        <div className="rounded-3xl bg-white border border-blue-100 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900">¿Lo quieres ver funcionando?</h3>
            <p className="mt-1 text-gray-600 text-sm sm:text-base">
              {DEMO_URL
                ? 'Entra a la clínica de demostración con datos de ejemplo. No necesitas registrarte.'
                : 'Crea tu clínica gratis y explórala con tus propios datos. Sin tarjeta.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            {DEMO_URL && (
              <a href={DEMO_URL} className="inline-flex justify-center items-center gap-2 px-5 py-3 rounded-xl bg-white text-gray-800 font-medium border border-gray-200 hover:bg-gray-50">
                <PlayCircle className="w-4 h-4 text-blue-600" /> Ver la demo
              </a>
            )}
            <Link to="/crear-clinica" className="inline-flex justify-center items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 shadow-md">
              Crear mi clínica gratis <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Seguridad y privacidad ───────────────────────────── */}
      <section id="seguridad" className="relative z-10 bg-[#0f2f4f] text-white scroll-mt-4">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 grid lg:grid-cols-5 gap-10 items-start">
          <div className="lg:col-span-2">
            <div className="inline-flex items-center gap-1.5 bg-white/10 text-cyan-200 text-xs font-medium px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" /> Seguridad y privacidad
            </div>
            <h2 className="mt-4 text-3xl font-bold leading-tight">Los datos de tus pacientes, bajo tu control</h2>
            <p className="mt-3 text-white/75">
              Un expediente clínico es información sensible. Así la protegemos, y así queda escrito
              en nuestros <Link to="/terminos" className="underline decoration-cyan-300/60 hover:text-cyan-200">Términos de Servicio</Link>.
            </p>
          </div>
          <div className="lg:col-span-3 grid sm:grid-cols-2 gap-4">
            <SecurityItem icon={Lock} title="Cada clínica, aislada"
              text="Otra clínica nunca ve tus pacientes. Nuestro equipo solo accede a datos clínicos en los casos que fijan los Términos: soporte, seguridad u orden judicial." />
            <SecurityItem icon={Activity} title="Bitácora de accesos"
              text="Queda registrado quién consultó o modificó cada expediente, y cuándo." />
            <SecurityItem icon={KeyRound} title="Acceso por invitación"
              text="Solo entra quien el administrador invita, con su cuenta de Google o su propia contraseña." />
            <SecurityItem icon={Database} title="Respaldos y exportación"
              text="Respaldamos la base de datos periódicamente y puedes pedir la exportación de tus datos cuando quieras." />
          </div>
        </div>
      </section>

      {/* ── Testimonios (solo si hay reales) ─────────────────── */}
      {TESTIMONIALS.length > 0 && (
        <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 pt-16 sm:pt-20">
          <SectionTitle eyebrow="Clínicas que ya lo usan" title="Lo que dicen los dentistas" />
          <div className="grid md:grid-cols-3 gap-4 mt-10">
            {TESTIMONIALS.map(t => (
              <figure key={t.name} className="bg-white rounded-2xl p-6 border border-blue-100/60 shadow-sm">
                <blockquote className="text-gray-700">“{t.quote}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-3">
                  {t.photo && <img src={t.photo} alt="" className="w-10 h-10 rounded-full object-cover" />}
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{t.name}</div>
                    <div className="text-xs text-gray-500">{t.clinic}</div>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ── Precio ───────────────────────────────────────────── */}
      <section id="precio" className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 scroll-mt-4">
        <SectionTitle eyebrow="Precio" title="Empieza gratis, con todas las funciones" />
        <div className="mt-10 max-w-3xl mx-auto grid md:grid-cols-5 gap-4">
          <div className="md:col-span-3 bg-white rounded-3xl border-2 border-blue-600 shadow-lg p-6 sm:p-8">
            <div className="text-sm font-semibold text-blue-600">Plan Inicial</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-4xl font-bold text-gray-900">Gratis</span>
              <span className="text-sm text-gray-500">sin tarjeta de crédito</span>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-gray-700">
              {[
                'Todas las funciones: agenda, expedientes, recetas, consentimientos y cobros',
                'Invita a tu equipo',
                '1 GB para radiografías, fotos y documentos',
                'Computadora, celular y app instalable',
              ].map(b => (
                <li key={b} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 shrink-0" /> {b}
                </li>
              ))}
            </ul>
            <Link to="/crear-clinica"
              className="mt-6 w-full inline-flex justify-center items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700">
              Crear mi clínica gratis <ArrowRight className="w-4 h-4" />
            </Link>
            <p className="mt-3 text-xs text-gray-500">
              Si en el futuro agregamos planes de pago, te avisaremos con anticipación.
            </p>
          </div>
          <div className="md:col-span-2 bg-white/70 rounded-3xl border border-blue-100 p-6 sm:p-8 flex flex-col">
            <div className="text-sm font-semibold text-gray-900">¿Varias sedes o necesitas más espacio?</div>
            <p className="mt-2 text-sm text-gray-600 flex-1">
              Cuéntanos cómo trabaja tu clínica y te ayudamos a configurarla y a cargar tus pacientes.
            </p>
            <ContactButtons className="mt-5" />
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section id="faq" className="relative z-10 max-w-4xl mx-auto px-5 sm:px-6 pb-16 sm:pb-20 scroll-mt-4">
        <SectionTitle eyebrow="Preguntas frecuentes" title="Antes de empezar" />
        <div className="mt-8 space-y-3">
          <Faq q="¿Cuánto cuesta?">
            Puedes empezar gratis y con todas las funciones, sin tarjeta de crédito. Si en el futuro hay
            planes de pago, te avisaremos con anticipación.
          </Faq>
          <Faq q="¿Emite facturas fiscales con CAI del SAR?">
            Todavía no. Genera facturas internas con tu numeración, logo y RTN para controlar cobros y
            saldos. La factura fiscal la sigues emitiendo con tu talonario o sistema autorizado.
          </Faq>
          <Faq q="¿Envía recordatorios automáticos?">
            Te deja el recordatorio listo en WhatsApp con un clic: fecha, hora y doctor ya escritos. El
            envío lo hace tu personal desde su WhatsApp, así el paciente recibe el mensaje de la clínica.
          </Faq>
          <Faq q="¿Mis datos son privados?">
            Sí. Cada clínica vive en su propio espacio aislado y queda registro de quién consulta cada
            expediente. Los detalles están en nuestros{' '}
            <Link to="/terminos" className="text-blue-600 hover:underline">Términos de Servicio</Link>.
          </Faq>
          <Faq q="¿Necesito internet?">
            Sí. odontiacloud funciona en línea para que todo tu equipo vea siempre la misma información.
            Puedes instalarla como app en el celular o la computadora para abrirla más rápido.
          </Faq>
          <Faq q="¿Funciona en celular?">
            Sí. Funciona en cualquier navegador del celular, se puede instalar como app desde el navegador
            y también hay app para Android.
          </Faq>
          <Faq q="¿Puedo probar antes de registrarme?">
            {DEMO_URL ? (
              <>Sí. Entra a la <a href={DEMO_URL} className="text-blue-600 hover:underline">clínica de demostración</a>,
                con datos de ejemplo, sin crear una cuenta.</>
            ) : (
              <>Sí. Escríbenos y te damos acceso a la clínica de demostración con datos de ejemplo. También
                puedes crear tu clínica gratis y explorarla.</>
            )}
          </Faq>
          <Faq q="¿Cómo paso mis pacientes actuales?">
            Puedes importarlos desde un archivo CSV (por ejemplo, exportado de Excel) o crearlos uno a uno.
            Si lo prefieres, te ayudamos con la carga inicial.
          </Faq>
          <Faq q="¿Cómo invito a mi equipo?">
            Desde la sección de administración envías una invitación por correo. Cada persona entra con su
            cuenta de Google o con su propia contraseña.
          </Faq>
          <Faq q="¿Una sola cuenta para varias clínicas?">
            Sí. Con el mismo correo puedes pertenecer a varias clínicas y elegir a cuál entrar al iniciar
            sesión; cada una mantiene sus datos separados.
          </Faq>
        </div>
      </section>

      {/* ── CTA Final ────────────────────────────────────────── */}
      <section ref={finalCtaRef} className="relative z-10 max-w-4xl mx-auto px-5 sm:px-6 pb-16 sm:pb-20">
        <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-cyan-500 shadow-xl p-8 sm:p-10 text-center text-white">
          <h3 className="text-2xl sm:text-3xl font-bold">Tu clínica organizada desde hoy</h3>
          <p className="mt-2 text-white/90">Crea tu espacio en menos de un minuto. Sin instalación, sin tarjeta.</p>
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
            <Link to="/crear-clinica"
              className="inline-flex justify-center items-center gap-2 px-6 py-3 rounded-xl bg-white text-blue-700 font-semibold hover:bg-blue-50 shadow-md">
              Crear mi clínica gratis <ArrowRight className="w-4 h-4" />
            </Link>
            {WHATSAPP_URL && (
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"
                className="inline-flex justify-center items-center gap-2 px-6 py-3 rounded-xl bg-white/15 text-white font-medium border border-white/30 hover:bg-white/25">
                <MessageCircle className="w-4 h-4" /> Hablar por WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="relative z-10 border-t border-blue-100/60 bg-white/60 backdrop-blur">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <img src="/icono.png" alt="" className="h-6 w-6 object-contain" />
            <span>© {new Date().getFullYear()} odontiacloud · Hecho en Honduras</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link to="/terminos" className="hover:text-blue-700">Términos y privacidad</Link>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-blue-700">{SUPPORT_EMAIL}</a>
            {WHATSAPP_URL && (
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="hover:text-blue-700">WhatsApp</a>
            )}
          </div>
        </div>
      </footer>

      {/* ── Barra fija de registro (móvil) ───────────────────── */}
      <div aria-hidden={!showStickyCta}
        className={`md:hidden fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur border-t border-gray-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2 transition-transform duration-200 ${showStickyCta ? 'translate-y-0' : 'translate-y-full'}`}>
        <Link to="/crear-clinica" tabIndex={showStickyCta ? 0 : -1}
          className="flex-1 inline-flex justify-center items-center gap-1.5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium">
          Crear gratis <ArrowRight className="w-4 h-4" />
        </Link>
        {DEMO_URL ? (
          <a href={DEMO_URL} tabIndex={showStickyCta ? 0 : -1}
            className="flex-1 inline-flex justify-center items-center gap-1.5 py-2.5 rounded-xl border border-gray-200 text-gray-800 text-sm font-medium">
            <PlayCircle className="w-4 h-4 text-blue-600" /> Ver demo
          </a>
        ) : WHATSAPP_URL ? (
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" tabIndex={showStickyCta ? 0 : -1}
            className="flex-1 inline-flex justify-center items-center gap-1.5 py-2.5 rounded-xl border border-gray-200 text-gray-800 text-sm font-medium">
            <MessageCircle className="w-4 h-4 text-green-600" /> WhatsApp
          </a>
        ) : null}
      </div>
    </div>
  );
}

/* ───────────────────────── Sub-componentes ───────────────────────── */

function ContactButtons({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {WHATSAPP_URL && (
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"
          className="inline-flex justify-center items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 text-white text-sm font-medium hover:bg-green-700">
          <MessageCircle className="w-4 h-4" /> Escríbenos por WhatsApp
        </a>
      )}
      <a href={`mailto:${SUPPORT_EMAIL}`}
        className="inline-flex justify-center items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-gray-800 text-sm font-medium border border-gray-200 hover:bg-gray-50">
        <Mail className="w-4 h-4 text-blue-600" /> {SUPPORT_EMAIL}
      </a>
    </div>
  );
}

function SectionTitle({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="text-center max-w-2xl mx-auto">
      <div className="inline-block text-xs font-semibold text-blue-600 uppercase tracking-wider">{eyebrow}</div>
      <h2 className="mt-2 text-[1.75rem] sm:text-4xl font-bold text-gray-900 leading-tight">{title}</h2>
      {subtitle && <p className="mt-3 text-gray-600">{subtitle}</p>}
    </div>
  );
}

function Fact({ icon: Icon, title, sub }: { icon: any; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-gray-900">{title}</div>
        <div className="text-xs text-gray-500 leading-snug">{sub}</div>
      </div>
    </div>
  );
}

const DAILY_COLORS: Record<string, string> = {
  indigo: 'bg-indigo-50 text-indigo-600',
  red: 'bg-red-50 text-red-600',
  blue: 'bg-blue-50 text-blue-600',
  teal: 'bg-teal-50 text-teal-600',
};

function DailyCard({ icon: Icon, title, text, color }: { icon: any; title: string; text: string; color: string }) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-100/60">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${DAILY_COLORS[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="mt-3 font-semibold text-gray-900">{title}</h3>
      <p className="text-sm text-gray-600 mt-1">{text}</p>
    </div>
  );
}

function AreaCard({ icon: Icon, title, text, items }: { icon: any; title: string; text: string; items: string[] }) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-blue-100/60">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-500">{text}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {items.map(it => (
          <li key={it} className="flex items-start gap-2 text-sm text-gray-700">
            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 shrink-0" /> {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Step({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-blue-100/60 shadow-sm">
      <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">{n}</div>
      <h3 className="mt-3 font-semibold text-gray-900">{title}</h3>
      <p className="text-sm text-gray-600 mt-1">{text}</p>
    </div>
  );
}

function Showcase({
  eyebrow, title, text, bullets, visual, reverse,
}: {
  eyebrow: string; title: string; text: string; bullets: string[]; visual: React.ReactNode; reverse: boolean;
}) {
  return (
    <div className={`grid lg:grid-cols-2 gap-8 lg:gap-10 items-center ${reverse ? 'lg:[&>*:first-child]:order-2' : ''}`}>
      <div>
        <div className="inline-block text-xs font-semibold text-blue-600 uppercase tracking-wider">{eyebrow}</div>
        <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{title}</h3>
        <p className="mt-3 text-gray-600">{text}</p>
        <ul className="mt-5 space-y-2">
          {bullets.map(b => (
            <li key={b} className="flex items-start gap-2 text-sm text-gray-700">
              <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              {b}
            </li>
          ))}
        </ul>
      </div>
      <div>{visual}</div>
    </div>
  );
}

function SecurityItem({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <div className="bg-white/5 rounded-2xl p-5 border border-white/10">
      <Icon className="w-5 h-5 text-cyan-300" />
      <div className="mt-2 font-semibold">{title}</div>
      <div className="text-sm text-white/70 mt-1">{text}</div>
    </div>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="bg-white rounded-xl border border-blue-100/60 px-5 py-4 group">
      <summary className="cursor-pointer text-sm font-medium text-gray-900 flex items-center justify-between gap-3">
        {q}
        <ArrowRight className="w-4 h-4 text-blue-600 shrink-0 transition-transform group-open:rotate-90" />
      </summary>
      <p className="mt-2 text-sm text-gray-600">{children}</p>
    </details>
  );
}

/* ───────────────────────── Mocks visuales ───────────────────────── */

function BrowserChrome({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white shadow-2xl border border-blue-100 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border-b">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
        </div>
        <div className="flex-1 mx-3 px-3 py-1 bg-white border border-gray-200 rounded-md text-[10px] text-gray-500 truncate">
          {url}
        </div>
      </div>
      <div className="p-4 bg-gradient-to-b from-white to-blue-50/40">
        {children}
      </div>
    </div>
  );
}

/* Estados de cita reales (Appointments.tsx): scheduled=azul, completed=verde, cancelled=rojo */
const APPT_ROWS = [
  { t: '08:00', n: 'María López',  d: 'Dr. Mejía',   s: 'completed', label: 'Completada', alert: null },
  { t: '09:30', n: 'Carlos Núñez', d: 'Dra. Rivera', s: 'scheduled', label: 'Programada', alert: 'Alergia: penicilina' },
  { t: '11:00', n: 'Ana Castro',   d: 'Dr. Mejía',   s: 'scheduled', label: 'Programada', alert: null },
  { t: '14:00', n: 'Luis Pérez',   d: 'Dra. Rivera', s: 'scheduled', label: 'Programada', alert: 'Diabetes' },
  { t: '15:30', n: 'Sofía Reyes',  d: 'Dr. Mejía',   s: 'cancelled', label: 'Cancelada',  alert: null },
] as const;

const STATUS_PILL: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

function AppMockup() {
  return (
    <div className="relative">
      <div className="absolute -top-6 -right-4 w-32 h-32 bg-blue-200 rounded-full blur-3xl opacity-50" />
      <div className="absolute -bottom-8 -left-6 w-40 h-40 bg-cyan-200 rounded-full blur-3xl opacity-60" />
      <BrowserChrome url="odontiacloud.com/dental-sur/citas">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-bold text-gray-900">Hoy · jueves</div>
          <div className="text-[10px] px-2 py-1 bg-blue-600 text-white rounded font-medium">+ Nueva cita</div>
        </div>
        <div className="space-y-1.5">
          {APPT_ROWS.map(r => (
            <div key={r.t} className="flex items-center gap-3 p-2 rounded-lg bg-white border border-gray-100">
              <div className="text-xs font-mono font-semibold text-gray-500 w-11">{r.t}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 truncate">{r.n}</div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                  <span className="text-[10px] text-gray-500 shrink-0">{r.d}</span>
                  {r.alert && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold px-1.5 py-px rounded bg-red-50 text-red-700 border border-red-100 whitespace-nowrap">
                      <AlertTriangle className="w-2.5 h-2.5 shrink-0" /> {r.alert}
                    </span>
                  )}
                </div>
              </div>
              <div className={`text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 ${STATUS_PILL[r.s]}`}>{r.label}</div>
            </div>
          ))}
        </div>
      </BrowserChrome>
    </div>
  );
}

/* Odontograma por cara (Odontogram.tsx): cuadro de 5 zonas por pieza */
const TOOTH_COLORS: Record<string, string> = {
  cavity: '#ef4444', filled: '#3b82f6', extracted: '#6b7280', crown: '#f59e0b',
};
const REGIONS = {
  top: '0,0 40,0 27,13 13,13',
  bottom: '0,40 40,40 27,27 13,27',
  left: '0,0 13,13 13,27 0,40',
  right: '40,0 27,13 27,27 40,40',
  center: '13,13 27,13 27,27 13,27',
} as const;
type Region = keyof typeof REGIONS;

// Estado de ejemplo: por cara (región → estado) o pieza completa.
const MOCK_CHART: Record<number, { whole?: string; faces?: Partial<Record<Region, string>> }> = {
  16: { faces: { center: 'filled' } },
  14: { faces: { left: 'cavity', center: 'cavity' } },
  12: { whole: 'crown' },
  21: { faces: { bottom: 'filled' } },
  25: { faces: { center: 'filled', right: 'filled' } },
  36: { faces: { center: 'cavity' } },
  46: { whole: 'extracted' },
  44: { faces: { top: 'filled' } },
  33: { faces: { right: 'cavity' } },
};
const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

function ToothBox({ num }: { num: number }) {
  const cell = MOCK_CHART[num] || {};
  return (
    <div className="flex flex-col items-center gap-0.5">
      <svg viewBox="0 0 40 40" className="w-[18px] h-[18px] sm:w-5 sm:h-5">
        {(Object.keys(REGIONS) as Region[]).map(r => (
          <polygon key={r} points={REGIONS[r]}
            fill={cell.whole ? TOOTH_COLORS[cell.whole] : (cell.faces?.[r] ? TOOTH_COLORS[cell.faces[r]!] : '#ffffff')}
            stroke="#94a3b8" strokeWidth="1.5" />
        ))}
        {cell.whole === 'extracted' && <path d="M4 4 L36 36 M36 4 L4 36" stroke="#ffffff" strokeWidth="4" />}
      </svg>
      <span className="text-[7px] text-gray-400 leading-none">{num}</span>
    </div>
  );
}

function MockOdontogram() {
  return (
    <BrowserChrome url="odontiacloud.com/dental-sur/pacientes">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-blue-600 font-semibold">Expediente</div>
          <div className="text-base font-bold text-gray-900 mt-0.5">Luis Pérez · 34 años</div>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-md bg-red-50 text-red-700 border border-red-100">
          <AlertTriangle className="w-3 h-3" /> Diabetes
        </span>
      </div>
      <div className="bg-white rounded-lg border border-gray-100 p-3 space-y-3">
        {[UPPER, LOWER].map((row, i) => (
          <div key={i}>
            <p className="text-[9px] text-gray-400 mb-1">{i === 0 ? 'Superior' : 'Inferior'}</p>
            <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
              {row.map(n => <ToothBox key={n} num={n} />)}
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-x-3 gap-y-1 pt-2 border-t border-gray-100">
          {([['Caries', 'cavity'], ['Obturación', 'filled'], ['Corona', 'crown'], ['Extraído', 'extracted']] as const).map(([label, k]) => (
            <span key={k} className="flex items-center gap-1 text-[9px] text-gray-500">
              <span className="w-2 h-2 rounded-sm inline-block" style={{ background: TOOTH_COLORS[k] }} />
              {label}
            </span>
          ))}
        </div>
      </div>
    </BrowserChrome>
  );
}

/* Modal de nueva receta (PrescriptionsTab.tsx) con aviso de alergia */
function MockPrescription() {
  return (
    <BrowserChrome url="odontiacloud.com/dental-sur/pacientes">
      <div className="text-[10px] uppercase tracking-wider text-blue-600 font-semibold">Nueva receta</div>
      <div className="text-base font-bold text-gray-900 mt-0.5 mb-3">Carlos Núñez</div>
      <div className="flex items-start gap-1.5 text-[10px] text-red-800 bg-red-50 border border-red-100 rounded-lg px-2.5 py-1.5 mb-2">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
        <span><strong>Alergias registradas:</strong> Penicilina</span>
      </div>
      <div className="space-y-1.5">
        <div className="rounded-lg border border-red-300 bg-red-50/60 p-2">
          <div className="text-xs font-semibold text-gray-900">1. Amoxicilina 500 mg cápsulas</div>
          <div className="text-[10px] text-gray-600">1 cápsula · cada 8 horas · por 7 días</div>
          <div className="text-[10px] text-red-700 mt-1 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> El paciente tiene registrada alergia a penicilinas
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-2">
          <div className="text-xs font-semibold text-gray-900">2. Clindamicina 300 mg cápsulas</div>
          <div className="text-[10px] text-gray-600">1 cápsula · cada 6 horas · por 7 días</div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-2">
          <div className="text-xs font-semibold text-gray-900">3. Ibuprofeno 400 mg tabletas</div>
          <div className="text-[10px] text-gray-600">1 tableta · cada 8 horas · por 3 días</div>
        </div>
      </div>
      <div className="flex items-center justify-between mt-3">
        <span className="text-[10px] text-gray-500 flex items-center gap-1"><Pill className="w-3 h-3" /> Plantilla: Post-extracción</span>
        <span className="text-[10px] px-3 py-1.5 bg-blue-600 text-white rounded-lg font-medium">Emitir e imprimir</span>
      </div>
    </BrowserChrome>
  );
}

/* Lista de facturas real (Finance.tsx): #número, estado, paciente, doctor, fecha, total */
const INVOICE_STATUS = {
  issued:  { label: 'Emitida', cls: 'bg-blue-100 text-blue-700' },
  partial: { label: 'Parcial', cls: 'bg-amber-100 text-amber-700' },
  paid:    { label: 'Pagada',  cls: 'bg-green-100 text-green-700' },
} as const;

const INVOICES = [
  { num: '0028', status: 'paid',    name: 'María López',  date: '20 jun', dr: 'Mejía',  total: 'L 1,850.00' },
  { num: '0027', status: 'partial', name: 'Carlos Núñez', date: '19 jun', dr: 'Rivera', total: 'L 4,200.00', paid: 'Pagado L 2,000.00' },
  { num: '0026', status: 'issued',  name: 'Ana Castro',   date: '18 jun', dr: 'Mejía',  total: 'L 950.00' },
] as const;

function MockFinance() {
  return (
    <BrowserChrome url="odontiacloud.com/dental-sur/finanzas">
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="rounded-lg bg-white border border-gray-100 p-2.5">
          <div className="text-[9px] text-gray-400 uppercase tracking-wide flex items-center gap-1"><BarChart3 className="w-3 h-3" /> Ingresos del mes</div>
          <div className="text-sm font-bold text-gray-900 mt-0.5">L 48,350.00</div>
        </div>
        <div className="rounded-lg bg-white border border-gray-100 p-2.5">
          <div className="text-[9px] text-gray-400 uppercase tracking-wide flex items-center gap-1"><Search className="w-3 h-3" /> Por cobrar</div>
          <div className="text-sm font-bold text-amber-600 mt-0.5">L 6,150.00</div>
        </div>
      </div>
      <div className="space-y-1.5">
        {INVOICES.map(inv => {
          const st = INVOICE_STATUS[inv.status];
          return (
            <div key={inv.num} className="bg-white rounded-lg border border-gray-100 p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-gray-500">#{inv.num}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${st.cls}`}>{st.label}</span>
                  </div>
                  <p className="text-xs font-semibold text-gray-900 truncate mt-0.5">{inv.name}</p>
                  <p className="text-[10px] text-gray-400">{inv.date} · Dr. {inv.dr}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-gray-900">{inv.total}</p>
                  {'paid' in inv && inv.paid && <p className="text-[9px] text-amber-600">{inv.paid}</p>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </BrowserChrome>
  );
}
