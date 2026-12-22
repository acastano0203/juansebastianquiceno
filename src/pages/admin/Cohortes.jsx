import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarClock, RefreshCw, UsersRound } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { MODO_DEMO } from '../../lib/AuthContext';
import { Button } from '../../components/ui/Button';
import { Plus, Trash } from '../../components/ui/Icons';
import ModalCohorte from '../../components/admin/cohortes/ModalCohorte';
import { eliminarCohorte, listarCohortes } from '../../services/cohortes';
import { ciudadZona, proximaSesion, textoSesion } from '../../lib/cohortes';

function Pestana({ activa, onClick, children }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={activa}
      onClick={onClick}
      className={'min-h-11 cursor-pointer border-0 border-b-[3px] bg-transparent px-1 text-[15px] ' + (activa ? 'border-gold font-semibold text-ink' : 'border-transparent text-muted hover:text-ink')}
    >
      {children}
    </button>
  );
}

// Cohortes: grupos de estudiantes con sesiones presenciales o en vivo. Aquí se crean; en la ficha de cada una
// (/admin/cohortes/:id) se programan las sesiones y se agregan los estudiantes (que reciben el horario por correo).
export default function Cohortes() {
  const { t, lang } = useI18n();
  const x = t('coh');
  const navigate = useNavigate();
  const [cohortes, setCohortes] = useState([]);
  const [estado, setEstado] = useState(MODO_DEMO ? 'demo' : 'cargando');
  const [pestana, setPestana] = useState('activas');
  const [nueva, setNueva] = useState(false);
  const [aviso, setAviso] = useState('');
  const [borrando, setBorrando] = useState('');

  const borrar = async (c) => {
    if (!window.confirm(t('coh.confirmarBorrarCohorte', { nombre: c.nombre }))) return;
    setAviso('');
    setBorrando(c.id);
    try {
      await eliminarCohorte(c.id);
      setCohortes((cs) => cs.filter((v) => v.id !== c.id));
    } catch (ex) {
      setAviso(x.errores[ex.codigo] || x.errores.servidor);
    }
    setBorrando('');
  };

  const cargar = useCallback(async () => {
    if (MODO_DEMO) return;
    setEstado('cargando');
    try {
      setCohortes(await listarCohortes());
      setEstado('listo');
    } catch {
      setEstado('error');
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const activas = useMemo(() => cohortes.filter((c) => c.activa), [cohortes]);
  const archivadas = useMemo(() => cohortes.filter((c) => !c.activa), [cohortes]);
  const lista = pestana === 'activas' ? activas : archivadas;
  const cerrar = useCallback(() => setNueva(false), []);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold">{x.titulo}</h1>
          <p className="m-0 max-w-[620px] text-[15px] text-muted">{x.sub}</p>
        </div>
        {estado !== 'demo' && (
          <div className="flex flex-wrap gap-2.5">
            <Button variant="outline" size="md" onClick={cargar}>
              <RefreshCw size={16} aria-hidden="true" />
              {x.actualizar}
            </Button>
            <Button variant="ink" size="md" onClick={() => setNueva(true)} disabled={estado !== 'listo'}>
              <Plus size={16} />
              {x.nueva}
            </Button>
          </div>
        )}
      </header>

      {estado === 'demo' && <p className="m-0 rounded-2xl bg-white p-5 text-[15px] leading-[1.6] text-muted">{x.demo}</p>}
      {estado === 'error' && (
        <p role="alert" className="m-0 rounded-2xl bg-[#FFF7F6] p-5 text-[15px] text-[#8C1D18]">
          {x.error}
        </p>
      )}

      {(estado === 'listo' || estado === 'cargando') && (
        <>
          <div role="tablist" aria-label={x.titulo} className="flex gap-6 border-b border-line">
            <Pestana activa={pestana === 'activas'} onClick={() => setPestana('activas')}>
              {x.pestanas.activas} · {activas.length}
            </Pestana>
            <Pestana activa={pestana === 'archivadas'} onClick={() => setPestana('archivadas')}>
              {x.pestanas.archivadas} · {archivadas.length}
            </Pestana>
          </div>

          {aviso && (
            <p role="alert" className="m-0 rounded-xl border border-[#B3261E]/30 bg-[#FFF7F6] p-3.5 text-sm text-[#8C1D18]">
              {aviso}
            </p>
          )}

          <div role="tabpanel" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {estado === 'cargando' && <p className="m-0 text-muted md:col-span-2 xl:col-span-3">{x.cargando}</p>}
            {estado === 'listo' && !lista.length && (
              <div className="flex flex-col items-start gap-3 rounded-2xl bg-white p-6 md:col-span-2 xl:col-span-3">
                <p className="m-0 text-[15px] text-muted">{pestana === 'activas' ? x.vacio : x.vacioArchivadas}</p>
                {pestana === 'activas' && (
                  <Button variant="ink" size="md" onClick={() => setNueva(true)}>
                    <Plus size={16} />
                    {x.nueva}
                  </Button>
                )}
              </div>
            )}
            {lista.map((c) => {
              const prox = proximaSesion(c.sesiones);
              const tp = prox && textoSesion(prox, lang, c.zona_horaria);
              return (
                <div key={c.id} className="relative">
                <Link
                  to={`/admin/cohortes/${c.id}`}
                  className="flex h-full flex-col gap-4 rounded-2xl bg-white p-5 text-ink no-underline transition-shadow hover:shadow-[0_8px_24px_rgba(18,54,56,0.08)]"
                >
                  <div className="flex flex-col gap-1 pr-12">
                    <h2 className="m-0 text-[17px] font-semibold">{c.nombre}</h2>
                    {c.descripcion && <p className="m-0 line-clamp-2 text-sm text-muted">{c.descripcion}</p>}
                  </div>
                  <div className="rounded-xl bg-mist p-3 text-sm">
                    {prox ? (
                      <>
                        <span className="block text-[11px] font-bold tracking-[0.08em] text-clay uppercase">{x.proxima}</span>
                        <span className="block font-semibold">{prox.tema}</span>
                        <span className="block text-muted first-letter:uppercase">
                          {tp.fecha} · {tp.horas}
                        </span>
                      </>
                    ) : (
                      <span className="text-muted">{c.sesiones.length ? x.sinProximas : x.sinSesiones}</span>
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock size={15} aria-hidden="true" />
                      {t('coh.nSesiones', { n: c.sesiones.length })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <UsersRound size={15} aria-hidden="true" />
                      {t('coh.nEstudiantes', { n: c.estudiantes })}
                    </span>
                    <span>{ciudadZona(c.zona_horaria)}</span>
                  </div>
                </Link>
                {/* Fuera del enlace: un botón no puede ir dentro de un <a> */}
                <button
                  type="button"
                  onClick={() => borrar(c)}
                  disabled={borrando === c.id}
                  aria-label={`${x.eliminarCohorte}: ${c.nombre}`}
                  title={x.eliminarCohorte}
                  className="absolute top-3 right-3 flex size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-[#FFF7F6] hover:text-[#8C1D18] disabled:opacity-50"
                >
                  <Trash size={16} />
                </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {nueva && <ModalCohorte cohorte={null} onCerrar={cerrar} onGuardado={(c) => navigate(`/admin/cohortes/${c.id}`)} />}
    </div>
  );
}
