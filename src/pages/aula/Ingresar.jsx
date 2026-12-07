import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Mortarboard01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import AsideShell from '../../components/ui/AsideShell';
import { Button } from '../../components/ui/Button';
import { ClipboardCheck, MessageCircle, NotebookPen, PlayCircle, Ship } from 'lucide-react';
import { CURSO_CAFE } from '../../config/cursoCafe';
import { aulaDisponible, cerrarSesion, enviarEnlaceClave, iniciarSesion, quienSoy } from '../../services/aula';

// Íconos de «qué encuentras en el aula», en el orden de aula.ingresar.incluye
const ICONOS_AULA = [PlayCircle, ClipboardCheck, NotebookPen, Ship];

/** Marco de las páginas de acceso del aula: banda oscura con el nombre del curso y el formulario al lado. */
export function MarcoAcceso({ children }) {
  const { t } = useI18n();
  const x = t('aula.ingresar');
  return (
    <div className="flex min-h-screen flex-wrap bg-white text-ink">
      <AsideShell>
        <div className="relative flex flex-col gap-3.5">
          <span className="text-[13px] font-semibold tracking-[0.14em] text-gold uppercase">{x.eyebrow}</span>
          <h1 className="m-0 font-serif text-[40px] leading-[1.05] font-semibold md:text-[44px]">{x.titulo}</h1>
          <p className="m-0 max-w-[380px] text-base leading-[1.6] text-pale">{x.lead}</p>
        </div>
        {/* Qué encuentra al entrar: lo que de verdad tiene el aula */}
        <ul className="relative m-0 flex max-w-[400px] list-none flex-col gap-4 p-0">
          {x.incluye.map((item, i) => {
            const Icono = ICONOS_AULA[i] || PlayCircle;
            return (
              <li key={item.t} className="flex items-start gap-3.5">
                <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-[12px_12px_12px_3px] border border-gold/30 bg-white/[0.06] text-gold">
                  <Icono size={19} />
                </span>
                <span className="flex flex-col gap-0.5">
                  <strong className="text-[15px] font-semibold">{item.t}</strong>
                  <span className="text-[13.5px] leading-[1.45] text-sage">{item.d}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <a
          href={`https://wa.me/${CURSO_CAFE.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="relative mt-auto inline-flex items-center gap-2.5 self-start rounded-full border border-white/15 px-4 py-2.5 text-[13.5px] text-pale no-underline transition-colors hover:border-gold hover:text-white"
        >
          <MessageCircle size={16} className="text-gold" aria-hidden="true" />
          {x.ayuda}
        </a>
      </AsideShell>
      <main className="box-border flex min-w-0 flex-[999_1_560px] items-center justify-center px-[22px] py-14 md:px-[72px]">
        <div className="flex w-full max-w-[420px] flex-col gap-6">
          <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-[0_28px_0_28px] bg-mist text-ink">
            <HugeiconsIcon icon={Mortarboard01Icon} size={26} />
          </span>
          {children}
          <Link to="/" className="inline-flex min-h-11 items-center self-start text-sm text-muted">
            {x.inicio}
          </Link>
        </div>
      </main>
    </div>
  );
}

export default function Ingresar() {
  const { t } = useI18n();
  const x = t('aula.ingresar');
  const navigate = useNavigate();
  const location = useLocation();
  const [modo, setModo] = useState('entrar'); // entrar | recuperar | enviado
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [yaDentro, setYaDentro] = useState(false);
  const destino = location.state?.from?.startsWith('/aula') ? location.state.from : '/aula';

  // Con una sesión de alumno ya abierta, directo al aula
  useEffect(() => {
    if (!aulaDisponible) return;
    quienSoy().then((q) => q?.activo && setYaDentro(true));
  }, []);

  if (yaDentro) return <Navigate to={destino} replace />;

  if (!aulaDisponible)
    return (
      <MarcoAcceso>
        <p className="m-0 rounded-2xl bg-mist p-5 text-[15px] leading-[1.6] text-muted">{x.demo}</p>
      </MarcoAcceso>
    );

  const entrar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await iniciarSesion(correo, clave);
      const q = await quienSoy();
      if (!q?.activo) {
        await cerrarSesion();
        setError(x.sinAcceso);
      } else navigate(destino, { replace: true });
    } catch {
      setError(x.error);
    }
    setEnviando(false);
  };

  const recuperar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await enviarEnlaceClave(correo);
      setModo('enviado');
    } catch (err) {
      setError(err.codigo === 'espera' ? x.espera : x.errorEnvio);
    }
    setEnviando(false);
  };

  if (modo === 'enviado')
    return (
      <MarcoAcceso>
        <h2 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold">{x.recuperarTitulo}</h2>
        <p role="status" className="m-0 rounded-[14px] bg-mist px-4 py-3 text-[15px] leading-[1.6]">
          {x.enviado}
        </p>
        <Button variant="outline-ink" size="lg" onClick={() => setModo('entrar')}>
          {x.volver}
        </Button>
      </MarcoAcceso>
    );

  const recuperando = modo === 'recuperar';
  return (
    <MarcoAcceso>
      <form onSubmit={recuperando ? recuperar : entrar} className="flex flex-col gap-6" noValidate>
        <div className="flex flex-col gap-2">
          <h2 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold">{recuperando ? x.recuperarTitulo : x.entrar}</h2>
          <p className="m-0 text-[15px] leading-[1.6] text-muted">{recuperando ? x.recuperarTexto : x.sub}</p>
        </div>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.correo}
          <input className="field" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
        </label>
        {!recuperando && (
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            {x.clave}
            <input className="field" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required />
          </label>
        )}
        {error && (
          <p role="alert" className="m-0 rounded-[14px] bg-clay-bg px-4 py-3 text-sm text-clay-ink">
            {error}
          </p>
        )}
        <Button type="submit" variant="gold" size="xl" disabled={!correo || (!recuperando && !clave) || enviando}>
          {recuperando ? x.enviar : x.entrar}
          <HugeiconsIcon icon={ArrowRight01Icon} size={20} aria-hidden="true" />
        </Button>
        <button
          type="button"
          onClick={() => {
            setModo(recuperando ? 'entrar' : 'recuperar');
            setError(null);
          }}
          className="min-h-11 cursor-pointer self-start border-0 bg-transparent p-0 text-left text-sm font-semibold text-ink underline underline-offset-4"
        >
          {recuperando ? x.volver : x.olvide}
        </button>
      </form>
    </MarcoAcceso>
  );
}
