import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { Calculator01Icon, ContainerTruckIcon, Home01Icon, Logout03Icon, Notebook01Icon, UserGroupIcon, ViewIcon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import LanguageSwitcher from '../../components/ui/LanguageSwitcher';
import { Button } from '../../components/ui/Button';
import { obtenerSupabase } from '../../lib/supabase';
import { armarSecuencia, avance, estadoSecuencia, mejoresIntentos } from '../../lib/curso';
import { Imagotipo } from '../../components/ui/Logo';
import { aulaDisponible, borrarApunte, cargarAula, cerrarSesion, crearApunte, editarApunte, marcarLeccion, quienSoy } from '../../services/aula';

// Aula del curso. Solo entra un alumno activo (compró y creó su contraseña) o alguien del equipo con permiso
// "curso" (vista previa). Carga una vez todo el curso y lo comparte con las páginas hijas por el contexto del Outlet.
export default function AulaLayout() {
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [alumno, setAlumno] = useState(undefined); // undefined: cargando · null: sin sesión
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!aulaDisponible) return undefined;
    let vivo = true;
    let sub;
    quienSoy().then((q) => vivo && setAlumno(q));
    obtenerSupabase().then((sb) => {
      sub = sb.auth.onAuthStateChange((evento) => {
        if (evento === 'SIGNED_OUT' && vivo) setAlumno(null);
      }).data.subscription;
    });
    return () => {
      vivo = false;
      sub?.unsubscribe();
    };
  }, []);

  const cargar = useCallback(async () => {
    setError(false);
    try {
      const d = await cargarAula(alumno.id);
      setDatos({ ...d, completadas: new Set(d.completadas) });
    } catch {
      setError(true);
    }
  }, [alumno?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (alumno?.activo) cargar();
  }, [alumno?.activo, cargar]);

  const ctx = useMemo(() => {
    if (!datos) return null;
    const mejores = mejoresIntentos(datos.intentos);
    const aprobados = new Set(Object.entries(mejores).filter(([, m]) => m.aprobado).map(([id]) => id));
    const pasos = estadoSecuencia(armarSecuencia(datos.lecciones, datos.tests), datos.completadas, aprobados);
    return {
      alumno,
      ...datos,
      pasos,
      mejores,
      avance: avance(pasos),
      /** Marca o desmarca una lección (actualiza la pantalla de una vez y revierte si falla). */
      marcarVista: async (id, vista) => {
        const cambiar = (v) =>
          setDatos((d) => {
            const s = new Set(d.completadas);
            if (v) s.add(id);
            else s.delete(id);
            return { ...d, completadas: s };
          });
        cambiar(vista);
        try {
          await marcarLeccion(id, vista);
        } catch {
          cambiar(!vista);
        }
      },
      /** Apuntes personales: la lista vive aquí para que la lección, el inicio y "Mis apuntes" estén siempre al día. */
      agregarApunte: async (leccionId, texto) => {
        const nuevo = await crearApunte(leccionId, texto);
        setDatos((d) => ({ ...d, apuntes: [...d.apuntes, nuevo] }));
      },
      cambiarApunte: async (id, texto) => {
        const nuevo = await editarApunte(id, texto);
        setDatos((d) => ({ ...d, apuntes: d.apuntes.map((a) => (a.id === id ? nuevo : a)) }));
      },
      quitarApunte: async (id) => {
        await borrarApunte(id);
        setDatos((d) => ({ ...d, apuntes: d.apuntes.filter((a) => a.id !== id) }));
      },
      registrarIntento: (testId, r) =>
        setDatos((d) => ({ ...d, intentos: [...d.intentos, { test_id: testId, puntaje: r.puntaje, aprobado: r.aprobado, creado_en: new Date().toISOString() }] })),
    };
  }, [datos, alumno]);

  if (!aulaDisponible || alumno === null) return <Navigate to="/aula/ingresar" replace state={{ from: location.pathname }} />;
  if (alumno === undefined) return <div className="min-h-screen bg-mist" aria-busy="true" />;

  const ruta = location.pathname;
  const enApuntes = ruta.startsWith('/aula/apuntes');
  const enSimulador = ruta.startsWith('/aula/simulador');
  const enCubicaje = ruta.startsWith('/aula/cubicaje');
  const enCohortes = ruta.startsWith('/aula/cohortes');
  const salir = async () => {
    await cerrarSesion();
    navigate('/aula/ingresar', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-mist text-ink">
      <header className="bg-ink text-white print:hidden">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-[22px] py-4 md:px-10">
          <Link to="/aula" aria-label={`Juan Sebastián Quiceno · ${t('aula.marca')}`} className="flex items-center gap-3 text-white no-underline md:gap-4">
            <Imagotipo className="h-9 w-auto flex-none md:h-10" />
            <span aria-hidden="true" className="hidden h-9 w-px flex-none bg-white/20 sm:block" />
            <span className="hidden max-w-[150px] text-[13px] leading-[1.35] text-sage sm:block">{t('aula.marca')}</span>
          </Link>
          {alumno.activo && (
            <nav aria-label={t('aula.nav.titulo')} className="order-last -mx-1 flex w-full gap-1 overflow-x-auto px-1 lg:order-none lg:mx-0 lg:w-auto lg:px-0">
              {[
                { to: '/aula', icono: Home01Icon, texto: t('aula.nav.curso'), activo: !enApuntes && !enSimulador && !enCubicaje && !enCohortes },
                { to: '/aula/apuntes', icono: Notebook01Icon, texto: t('aula.nav.apuntes'), activo: enApuntes },
                // Sesiones presenciales o en vivo en las que el equipo programó al alumno (/admin/cohortes)
                { to: '/aula/cohortes', icono: UserGroupIcon, texto: t('aula.nav.cohortes'), activo: enCohortes },
                // Herramientas incluidas con el curso (3 meses desde la compra; ver lib/herramientas.js)
                { to: '/aula/simulador', icono: Calculator01Icon, texto: t('aula.nav.simulador'), activo: enSimulador },
                { to: '/aula/cubicaje', icono: ContainerTruckIcon, texto: t('aula.nav.cubicaje'), activo: enCubicaje },
              ].map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  aria-current={n.activo ? 'page' : undefined}
                  className={
                    'flex min-h-11 flex-none items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap no-underline transition-colors ' +
                    (n.activo ? 'bg-white/10 font-semibold text-white' : 'text-sage hover:text-white')
                  }
                >
                  <HugeiconsIcon icon={n.icono} size={18} aria-hidden="true" />
                  {n.texto}
                </Link>
              ))}
            </nav>
          )}
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <span className="hidden max-w-[180px] truncate text-sm text-pale md:inline">{alumno.nombre}</span>
            <button
              type="button"
              onClick={salir}
              aria-label={t('aula.salir')}
              title={t('aula.salir')}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-sage hover:bg-ink-2 hover:text-white"
            >
              <HugeiconsIcon icon={Logout03Icon} size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {alumno.equipo && (
        <p className="m-0 flex items-center justify-center gap-2 bg-gold/30 px-4 py-2 text-center text-[13px] print:hidden">
          <HugeiconsIcon icon={ViewIcon} size={16} aria-hidden="true" />
          {t('aula.vistaPrevia')}
        </p>
      )}

      <main className="mx-auto box-border w-full max-w-[1280px] flex-1 px-[22px] pt-8 pb-16 md:px-10">
        {!alumno.activo ? (
          <div className="mx-auto flex max-w-[520px] flex-col gap-4 rounded-2xl bg-white p-6">
            <p className="m-0 text-[15px] leading-[1.6]">{t('aula.ingresar.sinAcceso')}</p>
            <Button variant="outline-ink" size="md" onClick={salir} className="self-start">
              {t('aula.salir')}
            </Button>
          </div>
        ) : error ? (
          <div role="alert" className="mx-auto flex max-w-[520px] flex-col gap-4 rounded-2xl bg-white p-6">
            <p className="m-0 text-[15px]">{t('aula.errorCarga')}</p>
            <Button variant="ink" size="md" onClick={cargar} className="self-start">
              {t('aula.reintentar')}
            </Button>
          </div>
        ) : !ctx ? (
          <p className="m-0 text-muted" aria-busy="true">
            {t('aula.cargando')}
          </p>
        ) : (
          <Outlet context={ctx} />
        )}
      </main>
    </div>
  );
}
