import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArchiveRestore, CircleCheck, ExternalLink, LoaderCircle, MapPin, Pencil, Send, UserPlus, Video } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { Button } from '../../components/ui/Button';
import { ChevronLeft, Plus, Trash } from '../../components/ui/Icons';
import ModalCohorte from '../../components/admin/cohortes/ModalCohorte';
import ModalSesion from '../../components/admin/cohortes/ModalSesion';
import ModalAgregarEstudiantes from '../../components/admin/cohortes/ModalAgregarEstudiantes';
import { cargarCohorte, eliminarCohorte, eliminarSesion, guardarCohorte, notificarCohorte, quitarEstudiante } from '../../services/cohortes';
import { ciudadZona, estadoSesion, nombreZona, ordenarSesiones, textoSesion } from '../../lib/cohortes';

const fechaCorta = (iso, lang) => new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

/** Texto del resultado de agregar estudiantes o reenviar el horario (lo que respondió cohortes-admin). */
function mensajeEnvio(t, r) {
  const partes = [];
  if (r.agregados) partes.push(t('coh.envio.agregados', { n: r.agregados }));
  if (r.notificar === false) return { ok: true, texto: partes.join(' ') || t('coh.envio.nadaNuevo') };
  if (r.correo === 'ok' && r.enviados) partes.push(t('coh.envio.enviados', { n: r.enviados }));
  else if (r.correo === 'sin_configurar') partes.push(t('coh.envio.sinConfigurar'));
  else if (r.correo === 'sin_sesiones') partes.push(t('coh.envio.sinSesiones'));
  else if (r.correo === 'error') partes.push(t('coh.envio.error'));
  else if (!r.agregados) partes.push(t('coh.envio.nadaNuevo'));
  return { ok: r.correo === 'ok', texto: partes.join(' ') };
}

// Ficha de una cohorte: sus sesiones (fecha, hora, tema, modalidad) y sus estudiantes.
export default function Cohorte() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const x = t('coh');
  const navigate = useNavigate();
  const [c, setC] = useState(null);
  const [estado, setEstado] = useState('cargando'); // cargando | listo | error | no_existe
  const [modal, setModal] = useState(null); // { tipo: 'cohorte' | 'sesion' | 'agregar', item? }
  const [aviso, setAviso] = useState(null); // { ok, texto }
  const [ocupado, setOcupado] = useState(''); // id de la acción en curso

  const cargar = useCallback(async () => {
    try {
      setC(await cargarCohorte(id));
      setEstado('listo');
    } catch (ex) {
      setEstado(ex.codigo === 'no_existe' ? 'no_existe' : 'error');
    }
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const sesiones = useMemo(() => (c ? ordenarSesiones(c.sesiones) : []), [c]);
  const proximas = sesiones.filter((s) => estadoSesion(s) !== 'pasada');
  const pasadas = sesiones.filter((s) => estadoSesion(s) === 'pasada');
  const yaEstan = useMemo(() => new Set((c?.estudiantes ?? []).map((e) => e.inscripcion_id)), [c]);
  const cerrarModal = useCallback(() => setModal(null), []);
  const errorMsg = (codigo) => x.errores[codigo] || x.errores.servidor;

  const accion = async (clave, fn) => {
    setOcupado(clave);
    setAviso(null);
    try {
      await fn();
    } catch (ex) {
      setAviso({ ok: false, texto: errorMsg(ex.codigo) });
    }
    setOcupado('');
  };

  const reenviar = (alumnoIds) =>
    accion(alumnoIds ? `n-${alumnoIds[0]}` : 'notificar', async () => {
      const r = await notificarCohorte(c.id, alumnoIds);
      setAviso(mensajeEnvio(t, r));
      cargar();
    });

  const borrarSesion = (s) => {
    if (!window.confirm(t('coh.confirmarBorrarSesion', { tema: s.tema }))) return;
    accion(`s-${s.id}`, async () => {
      await eliminarSesion(s.id);
      setC((v) => ({ ...v, sesiones: v.sesiones.filter((y) => y.id !== s.id) }));
    });
  };

  const quitar = (e) => {
    if (!window.confirm(t('coh.confirmarQuitar', { nombre: e.inscrito?.nombre ?? '' }))) return;
    accion(`q-${e.inscripcion_id}`, async () => {
      await quitarEstudiante(c.id, e.inscripcion_id);
      setC((v) => ({ ...v, estudiantes: v.estudiantes.filter((y) => y.inscripcion_id !== e.inscripcion_id) }));
    });
  };

  const archivar = () =>
    accion('archivar', async () => {
      const fila = await guardarCohorte({ ...c, activa: !c.activa });
      setC((v) => ({ ...v, ...fila }));
    });

  const borrarCohorte = () => {
    if (!window.confirm(t('coh.confirmarBorrarCohorte', { nombre: c.nombre }))) return;
    accion('borrar', async () => {
      await eliminarCohorte(c.id);
      navigate('/admin/cohortes', { replace: true });
    });
  };

  const volver = (
    <Link to="/admin/cohortes" className="inline-flex min-h-11 items-center gap-1 self-start text-sm text-muted">
      <ChevronLeft size={16} />
      {x.volver}
    </Link>
  );

  if (estado !== 'listo') {
    return (
      <div className="flex flex-col gap-4">
        {volver}
        {estado === 'cargando' ? (
          <p className="m-0 text-muted" aria-busy="true">
            {x.cargando}
          </p>
        ) : (
          <p role="alert" className="m-0 rounded-2xl bg-white p-5 text-[15px]">
            {estado === 'no_existe' ? x.noExiste : x.error}
          </p>
        )}
      </div>
    );
  }

  const filaSesion = (s, i, pasada) => {
    const tx = textoSesion(s, lang, c.zona_horaria);
    const en = estadoSesion(s) === 'en_curso';
    return (
      <li key={s.id} className={'flex flex-col gap-3 border-b border-line-2 px-5 py-4 last:border-0 md:flex-row md:items-start md:justify-between ' + (pasada ? 'opacity-70' : '')}>
        <div className="flex min-w-0 gap-4">
          <span className="flex size-11 flex-none items-center justify-center rounded-[0_16px_0_16px] bg-ink font-serif text-[17px] font-semibold text-gold">{i + 1}</span>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-[16px]">{s.tema}</strong>
              {en && <span className="rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-bold text-ink">{x.enCurso}</span>}
            </div>
            <span className="text-sm first-letter:uppercase">
              {tx.fecha} · {tx.horas}
            </span>
            <span className="inline-flex items-start gap-1.5 text-[13px] text-muted">
              {s.modalidad === 'presencial' ? <MapPin size={15} className="mt-px flex-none" aria-hidden="true" /> : <Video size={15} className="mt-px flex-none" aria-hidden="true" />}
              <span className="min-w-0 break-words">
                {t(`coh.modalidad.${s.modalidad}`)}
                {s.modalidad === 'presencial' && s.lugar && ` · ${s.lugar}`}
                {s.modalidad === 'en_vivo' &&
                  (s.enlace ? (
                    <>
                      {' · '}
                      <a href={s.enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink">
                        {x.enlace}
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    </>
                  ) : (
                    ` · ${x.sinEnlace}`
                  ))}
              </span>
            </span>
            {s.descripcion && <p className="m-0 text-[13px] leading-[1.5] text-muted">{s.descripcion}</p>}
          </div>
        </div>
        <div className="flex flex-none gap-1.5 md:pl-4">
          <Button variant="outline" size="sm" onClick={() => setModal({ tipo: 'sesion', item: s })} aria-label={`${x.editar}: ${s.tema}`}>
            <Pencil size={14} aria-hidden="true" />
            {x.editar}
          </Button>
          <Button variant="outline" size="sm" onClick={() => borrarSesion(s)} disabled={ocupado === `s-${s.id}`} aria-label={`${x.eliminar}: ${s.tema}`} title={x.eliminar}>
            <Trash size={14} />
          </Button>
        </div>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        {volver}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold">{c.nombre}</h1>
              {!c.activa && <span className="rounded-full bg-line-2 px-2.5 py-1 text-xs font-semibold text-muted">{x.archivada}</span>}
            </div>
            {c.descripcion && <p className="m-0 max-w-[680px] text-[15px] text-muted">{c.descripcion}</p>}
            <p className="m-0 text-[13px] text-muted">{t('coh.horariosEn', { zona: `${ciudadZona(c.zona_horaria)} · ${nombreZona(c.zona_horaria, lang)}` })}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="md" onClick={() => setModal({ tipo: 'cohorte' })}>
              <Pencil size={15} aria-hidden="true" />
              {x.editar}
            </Button>
            <Button variant="outline" size="md" onClick={archivar} disabled={ocupado === 'archivar'}>
              {c.activa ? <Archive size={15} aria-hidden="true" /> : <ArchiveRestore size={15} aria-hidden="true" />}
              {c.activa ? x.archivar : x.reactivar}
            </Button>
            <Button variant="outline" size="md" onClick={borrarCohorte} disabled={ocupado === 'borrar'} className="text-[#8C1D18]">
              {ocupado === 'borrar' ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Trash size={15} />}
              {x.eliminarCohorte}
            </Button>
          </div>
        </header>
      </div>

      {aviso && (
        <div
          role={aviso.ok ? 'status' : 'alert'}
          className={'flex items-start justify-between gap-3 rounded-2xl border p-4 text-[15px] ' + (aviso.ok ? 'border-good/30 bg-[#EEF8F0]' : 'border-[#B3261E]/30 bg-[#FFF7F6] text-[#8C1D18]')}
        >
          <span className="flex items-start gap-2">
            {aviso.ok && <CircleCheck size={18} className="mt-0.5 flex-none" aria-hidden="true" />}
            {aviso.texto}
          </span>
          <button type="button" onClick={() => setAviso(null)} className="min-h-9 flex-none cursor-pointer border-0 bg-transparent font-sans text-[13px] text-muted underline">
            {x.ocultar}
          </button>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* Sesiones */}
        <section className="flex flex-col gap-3" aria-labelledby="coh-sesiones">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="coh-sesiones" className="m-0 font-serif text-[22px] font-semibold">
              {x.sesiones} · {sesiones.length}
            </h2>
            <Button variant="ink" size="sm" onClick={() => setModal({ tipo: 'sesion', item: null })}>
              <Plus size={14} />
              {x.programar}
            </Button>
          </div>
          <div className="rounded-2xl bg-white">
            {!sesiones.length ? (
              <p className="m-0 p-5 text-[15px] text-muted">{x.vacioSesiones}</p>
            ) : (
              <ul className="m-0 list-none p-0">
                {proximas.map((s) => filaSesion(s, sesiones.indexOf(s), false))}
                {pasadas.length > 0 && <li className="border-b border-line-2 bg-mist/60 px-5 py-2 text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">{x.pasadas}</li>}
                {pasadas.map((s) => filaSesion(s, sesiones.indexOf(s), true))}
              </ul>
            )}
          </div>
        </section>

        {/* Estudiantes */}
        <section className="flex flex-col gap-3" aria-labelledby="coh-estudiantes">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="coh-estudiantes" className="m-0 font-serif text-[22px] font-semibold">
              {x.estudiantes} · {c.estudiantes.length}
            </h2>
            <div className="flex flex-wrap gap-2">
              {c.estudiantes.length > 0 && (
                <Button variant="outline" size="sm" onClick={() => reenviar()} disabled={ocupado === 'notificar' || !proximas.length} title={proximas.length ? undefined : x.sinProximas}>
                  {ocupado === 'notificar' ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : <Send size={14} aria-hidden="true" />}
                  {x.reenviarTodos}
                </Button>
              )}
              <Button variant="ink" size="sm" onClick={() => setModal({ tipo: 'agregar' })}>
                <UserPlus size={14} aria-hidden="true" />
                {x.agregarEstudiantes}
              </Button>
            </div>
          </div>
          <div className="rounded-2xl bg-white">
            {!c.estudiantes.length ? (
              <p className="m-0 p-5 text-[15px] text-muted">{x.vacioEstudiantes}</p>
            ) : (
              <ul className="m-0 list-none p-0">
                {c.estudiantes.map((e) => (
                  <li key={e.inscripcion_id} className="flex items-center justify-between gap-3 border-b border-line-2 px-5 py-3 last:border-0">
                    <div className="flex min-w-0 flex-col">
                      <strong className="truncate text-[15px]">
                        {e.inscrito?.nombre ?? '—'}
                        {e.inscrito && !e.inscrito.alumno_id && <span className="ml-1.5 text-xs font-normal text-muted">({x.sinCuenta})</span>}
                        {e.inscrito && !['pagado', 'acceso_enviado'].includes(e.inscrito.estado) && (
                          <span className="ml-1.5 rounded-full bg-clay-pale px-2 py-0.5 text-[11px] font-semibold text-clay-dark">{t(`insc.estados.${e.inscrito.estado}`)}</span>
                        )}
                      </strong>
                      <span className="truncate text-[13px] text-muted">{e.inscrito?.correo}</span>
                      <span className={'text-xs ' + (e.notificado_en ? 'text-good' : 'text-clay')}>
                        {e.notificado_en ? t('coh.notificado', { fecha: fechaCorta(e.notificado_en, lang) }) : x.sinNotificar}
                      </span>
                    </div>
                    <div className="flex flex-none gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => reenviar([e.inscripcion_id])}
                        disabled={ocupado === `n-${e.inscripcion_id}` || !proximas.length}
                        aria-label={`${x.reenviar}: ${e.inscrito?.nombre ?? ''}`}
                        title={x.reenviar}
                      >
                        {ocupado === `n-${e.inscripcion_id}` ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : <Send size={14} aria-hidden="true" />}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => quitar(e)} disabled={ocupado === `q-${e.inscripcion_id}`} aria-label={`${x.quitar}: ${e.inscrito?.nombre ?? ''}`} title={x.quitar}>
                        <Trash size={14} />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {modal?.tipo === 'cohorte' && (
        <ModalCohorte
          cohorte={c}
          onCerrar={cerrarModal}
          onGuardado={(fila) => {
            setModal(null);
            setC((v) => ({ ...v, ...fila }));
          }}
        />
      )}
      {modal?.tipo === 'sesion' && (
        <ModalSesion
          cohorte={c}
          sesion={modal.item}
          anterior={sesiones[sesiones.length - 1]}
          onCerrar={cerrarModal}
          onGuardado={(fila) => {
            setModal(null);
            setC((v) => ({ ...v, sesiones: [...v.sesiones.filter((s) => s.id !== fila.id), fila] }));
            // Si ya hay estudiantes, se les recuerda que el cambio no se envía solo
            if (c.estudiantes.length) setAviso({ ok: true, texto: x.envio.recordarReenvio });
          }}
        />
      )}
      {modal?.tipo === 'agregar' && (
        <ModalAgregarEstudiantes
          cohorte={c}
          yaEstan={yaEstan}
          haySesiones={proximas.length > 0}
          onCerrar={cerrarModal}
          onAgregados={(r) => {
            setModal(null);
            setAviso(mensajeEnvio(t, r));
            cargar();
          }}
        />
      )}
    </div>
  );
}
