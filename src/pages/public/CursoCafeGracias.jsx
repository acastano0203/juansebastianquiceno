import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CircleCheck, MessageCircle } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Refresh01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { CURSO_CAFE } from '../../config/cursoCafe';
import PaginaSeccion from '../../components/public/PaginaSeccion';
import CamposClave from '../../components/aula/CamposClave';
import { classes } from '../../components/ui/Button';
import { aulaDisponible, crearCuentaAlumno, estadoCompra } from '../../services/aula';

// A esta página vuelve Stripe después del pago (success_url con ?session_id=...).
// La función alumno-acceso le pregunta a Stripe si la sesión está pagada; si lo está, la persona define aquí
// su contraseña (obligatorio para entrar) y pasa directo al aula. El estado oficial del pago lo sigue
// escribiendo el webhook de Stripe.
const REINTENTOS = 6; // pagos que tardan en confirmarse: se vuelve a preguntar cada 3 s

export default function CursoCafeGracias() {
  const { t } = useI18n();
  const g = t('curso.gracias');
  const x = t('aula.cuenta');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  // verificando | procesando | crear | tiene_cuenta | invalida | error | sin_sesion
  const [estado, setEstado] = useState(sessionId && aulaDisponible ? 'verificando' : 'sin_sesion');
  const [compra, setCompra] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const intentos = useRef(0);

  const comprobar = useCallback(async () => {
    setEstado('verificando');
    try {
      const r = await estadoCompra(sessionId);
      if (!r.pagado) {
        intentos.current += 1;
        setEstado('procesando');
        return;
      }
      setCompra(r);
      setEstado(r.cuenta ? 'tiene_cuenta' : 'crear');
    } catch (e) {
      setEstado(e.codigo === 'sesion_invalida' ? 'invalida' : 'error');
    }
  }, [sessionId]);

  useEffect(() => {
    if (estado === 'sin_sesion') return;
    comprobar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (estado !== 'procesando' || intentos.current >= REINTENTOS) return undefined;
    const id = setTimeout(comprobar, 3000);
    return () => clearTimeout(id);
  }, [estado, comprobar]);

  const crear = async (clave) => {
    setEnviando(true);
    setError(null);
    try {
      await crearCuentaAlumno(sessionId, clave);
      navigate('/aula', { replace: true });
    } catch (e) {
      if (e.codigo === 'cuenta_existe') setEstado('tiene_cuenta');
      else setError(x.error);
      setEnviando(false);
    }
  };

  const wa = `https://wa.me/${CURSO_CAFE.whatsapp}?text=${encodeURIComponent(t('curso.msgWhatsApp'))}`;
  const ayuda = (
    <a href={wa} target="_blank" rel="noopener noreferrer" className={classes({ variant: 'outline-ink', size: 'lg' })}>
      <MessageCircle size={18} aria-hidden="true" />
      {g.ayuda}
    </a>
  );
  const irAlAula = (
    <Link to="/aula/ingresar" className={classes({ variant: 'gold', size: 'lg', lift: true })}>
      {x.entrar}
      <HugeiconsIcon icon={ArrowRight01Icon} size={18} aria-hidden="true" />
    </Link>
  );

  return (
    <PaginaSeccion>
      <section className="px-[22px] py-16 md:px-10 md:py-24">
        <div className="mx-auto flex max-w-[560px] flex-col items-center gap-5 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-gold/25 text-ink">
            <CircleCheck size={30} aria-hidden="true" />
          </span>
          <p className="m-0 text-xs font-semibold tracking-[0.18em] text-clay uppercase">{estado === 'crear' ? x.eyebrow : g.eyebrow}</p>
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold md:text-[44px]">{estado === 'crear' ? x.titulo : g.titulo}</h1>

          {estado === 'verificando' && (
            <p role="status" aria-busy="true" className="m-0 text-base text-muted">
              {x.verificando}
            </p>
          )}

          {estado === 'procesando' && (
            <>
              <p role="status" className="m-0 text-base leading-[1.65] text-muted">
                {x.procesando}
              </p>
              <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row">
                <button type="button" onClick={comprobar} className={classes({ variant: 'gold', size: 'lg' })}>
                  <HugeiconsIcon icon={Refresh01Icon} size={18} aria-hidden="true" />
                  {x.reintentar}
                </button>
                {ayuda}
              </div>
            </>
          )}

          {estado === 'crear' && (
            <>
              <p className="m-0 text-base leading-[1.65] text-muted md:text-[17px]">{x.texto.replace('{nombre}', compra.nombre.split(' ')[0])}</p>
              <div className="w-full pt-2">
                <CamposClave correo={compra.correo} boton={x.crear} enviando={enviando} error={error} onEnviar={crear} />
              </div>
            </>
          )}

          {estado === 'tiene_cuenta' && (
            <>
              <p className="m-0 text-base leading-[1.65] text-muted">{x.yaTiene.replace('{correo}', compra?.correo ?? '')}</p>
              <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row">{irAlAula}</div>
            </>
          )}

          {(estado === 'invalida' || estado === 'error') && (
            <>
              <p role="alert" className="m-0 text-base leading-[1.65] text-muted">
                {estado === 'invalida' ? x.invalida : x.error}
              </p>
              <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row">
                {estado === 'error' && (
                  <button type="button" onClick={comprobar} className={classes({ variant: 'gold', size: 'lg' })}>
                    <HugeiconsIcon icon={Refresh01Icon} size={18} aria-hidden="true" />
                    {x.reintentar}
                  </button>
                )}
                {ayuda}
              </div>
            </>
          )}

          {estado === 'sin_sesion' && (
            <>
              <p className="m-0 text-base leading-[1.65] text-muted md:text-[17px]">{g.texto}</p>
              <p className="m-0 text-[15px] text-muted">{x.sinSesion}</p>
              <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row">
                {irAlAula}
                {ayuda}
              </div>
            </>
          )}
        </div>
      </section>
    </PaginaSeccion>
  );
}
