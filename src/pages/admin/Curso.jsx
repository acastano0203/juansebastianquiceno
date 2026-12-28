import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  Attachment01Icon,
  Delete02Icon,
  PencilEdit02Icon,
  Quiz01Icon,
  Refresh01Icon,
  SentIcon,
  Video01Icon,
  ViewIcon,
} from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { MODO_DEMO } from '../../lib/AuthContext';
import { Button } from '../../components/ui/Button';
import ModalLeccion from '../../components/admin/curso/ModalLeccion';
import ModalTest from '../../components/admin/curso/ModalTest';
import ModalClaveAlumno from '../../components/admin/curso/ModalClaveAlumno';
import { fechaCorta } from '../../components/aula/Comentarios';
import { datosVideo, mejoresIntentos } from '../../lib/curso';
import {
  activarAlumno,
  borrarComentario,
  borrarLeccion,
  borrarTest,
  cargarAdminCurso,
  cargarAlumnos,
  comentar,
  listarComentarios,
  reordenarLecciones,
} from '../../services/aula';

// Administración del aula del curso (permiso "curso"):
// · Contenido: lecciones (video de YouTube, Vimeo u OneDrive, descripción, materiales), su orden, y los tests, que se ubican después
//   de cualquier lección con el botón que aparece debajo de cada una (o cambiando "Ubicación" en el test).
// · Alumnos: avance de cada uno; quitar o devolver el acceso; reenviar el enlace para crear la contraseña.
// · Comentarios: lo último que preguntaron, para responder como equipo.

const Icono = ({ i, size = 16 }) => <HugeiconsIcon icon={i} size={size} aria-hidden="true" />;

function BotonIcono({ icon, label, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-line-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
    >
      <Icono i={icon} />
    </button>
  );
}

const Etiqueta = ({ tono, children }) => <span className={'inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold ' + tono}>{children}</span>;

function Contenido({ datos, setDatos, onError }) {
  const { t } = useI18n();
  const x = t('cur');
  const { lecciones, tests, materiales } = datos;
  const [modalLeccion, setModalLeccion] = useState(null); // { leccion?, numero }
  const [modalTest, setModalTest] = useState(null); // { test?, despuesDe? }

  const mover = async (i, dir) => {
    const movidas = [...lecciones];
    [movidas[i], movidas[i + dir]] = [movidas[i + dir], movidas[i]];
    // Mismos valores que guarda reordenarLecciones: de ellos sale el orden de la próxima lección nueva
    const orden = movidas.map((l, n) => ({ ...l, orden: (n + 1) * 10 }));
    const previo = lecciones;
    setDatos((d) => ({ ...d, lecciones: orden }));
    try {
      await reordenarLecciones(orden.map((l) => l.id));
    } catch {
      setDatos((d) => ({ ...d, lecciones: previo }));
      onError();
    }
  };

  const quitarLeccion = async (l) => {
    if (!window.confirm(x.confirmarLeccion.replace('{titulo}', l.titulo))) return;
    try {
      await borrarLeccion(
        l.id,
        materiales.filter((m) => m.leccion_id === l.id && m.ruta).map((m) => m.ruta),
      );
      setDatos((d) => ({
        lecciones: d.lecciones.filter((v) => v.id !== l.id),
        tests: d.tests.filter((v) => v.despues_de !== l.id),
        materiales: d.materiales.filter((v) => v.leccion_id !== l.id),
      }));
    } catch {
      onError();
    }
  };

  const quitarTest = async (tt) => {
    if (!window.confirm(x.confirmarTest.replace('{titulo}', tt.titulo))) return;
    try {
      await borrarTest(tt.id);
      setDatos((d) => ({ ...d, tests: d.tests.filter((v) => v.id !== tt.id) }));
    } catch {
      onError();
    }
  };

  const guardadaLeccion = (l) =>
    setDatos((d) => ({ ...d, lecciones: d.lecciones.some((v) => v.id === l.id) ? d.lecciones.map((v) => (v.id === l.id ? l : v)) : [...d.lecciones, l] }));
  const guardadoTest = (tt) => setDatos((d) => ({ ...d, tests: d.tests.some((v) => v.id === tt.id) ? d.tests.map((v) => (v.id === tt.id ? tt : v)) : [...d.tests, tt] }));
  const ordenNuevo = (lecciones.reduce((m, l) => Math.max(m, l.orden), 0) || 0) + 10;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <Button variant="gold" size="md" onClick={() => setModalLeccion({ numero: lecciones.length + 1 })}>
          <Icono i={Add01Icon} />
          {x.nuevaLeccion}
        </Button>
      </div>

      {lecciones.length === 0 && <p className="m-0 rounded-2xl bg-white p-5 text-[15px] text-muted">{x.vacio}</p>}

      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {lecciones.map((l, i) => {
          const nMat = materiales.filter((m) => m.leccion_id === l.id).length;
          const testsAqui = tests.filter((tt) => tt.despues_de === l.id);
          return (
            <li key={l.id} className="flex flex-col gap-2">
              <article className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4">
                <span className="flex size-11 flex-none items-center justify-center rounded-full bg-mist font-serif text-lg font-semibold">{i + 1}</span>
                <div className="flex min-w-[200px] flex-1 flex-col gap-1">
                  <strong className="text-[16px] leading-[1.3]">{l.titulo}</strong>
                  <span className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                    <Etiqueta tono={l.publicada ? 'bg-[#DDF1E2] text-good' : 'bg-line-2 text-muted'}>{l.publicada ? x.publicada : x.borrador}</Etiqueta>
                    <span className="flex items-center gap-1">
                      <Icono i={Video01Icon} size={14} />
                      {datosVideo(l.vimeo_url) ? ({ vimeo: `Vimeo ${datosVideo(l.vimeo_url).id}`, youtube: `YouTube ${datosVideo(l.vimeo_url).id}`, onedrive: 'OneDrive' }[datosVideo(l.vimeo_url).tipo]) : x.sinVideo}
                    </span>
                    {l.duracion_min ? <span>· {t('aula.min', { n: l.duracion_min })}</span> : null}
                    <span className="flex items-center gap-1">
                      · <Icono i={Attachment01Icon} size={14} />
                      {x.nMateriales.replace('{n}', nMat)}
                    </span>
                  </span>
                </div>
                <div className="flex items-center">
                  <BotonIcono icon={ArrowUp01Icon} label={x.subir} disabled={i === 0} onClick={() => mover(i, -1)} />
                  <BotonIcono icon={ArrowDown01Icon} label={x.bajar} disabled={i === lecciones.length - 1} onClick={() => mover(i, 1)} />
                  <BotonIcono icon={PencilEdit02Icon} label={x.editar} onClick={() => setModalLeccion({ leccion: l, numero: i + 1 })} />
                  <BotonIcono icon={Delete02Icon} label={x.borrar} onClick={() => quitarLeccion(l)} />
                </div>
              </article>

              {testsAqui.map((tt) => (
                <article key={tt.id} className="ml-6 flex flex-wrap items-center gap-4 rounded-2xl border-[1.5px] border-dashed border-gold bg-[#FFFBEF] p-4 md:ml-14">
                  <span className="flex size-10 flex-none items-center justify-center rounded-full bg-gold/40">
                    <Icono i={Quiz01Icon} size={18} />
                  </span>
                  <div className="flex min-w-[200px] flex-1 flex-col gap-1">
                    <span className="text-[12px] font-semibold tracking-[0.06em] text-clay uppercase">{x.testDespues.replace('{n}', i + 1)}</span>
                    <strong className="text-[15px]">{tt.titulo}</strong>
                    <span className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                      <Etiqueta tono={tt.publicado ? 'bg-[#DDF1E2] text-good' : 'bg-line-2 text-muted'}>{tt.publicado ? x.publicada : x.borrador}</Etiqueta>
                      {tt.obligatorio && <Etiqueta tono="bg-ink text-white">{x.obligatorio}</Etiqueta>}
                      {x.nPreguntas.replace('{n}', tt.preguntas.length).replace('{min}', tt.nota_minima)}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <BotonIcono icon={PencilEdit02Icon} label={x.editar} onClick={() => setModalTest({ test: tt })} />
                    <BotonIcono icon={Delete02Icon} label={x.borrar} onClick={() => quitarTest(tt)} />
                  </div>
                </article>
              ))}

              <button
                type="button"
                onClick={() => setModalTest({ despuesDe: l.id })}
                className="ml-6 flex min-h-10 cursor-pointer items-center gap-2 self-start rounded-full border-[1.5px] border-dashed border-line bg-transparent px-4 text-[13px] font-semibold text-muted hover:border-gold hover:text-ink md:ml-14"
              >
                <Icono i={Add01Icon} size={14} />
                {x.agregarTest.replace('{n}', i + 1)}
              </button>
            </li>
          );
        })}
      </ol>

      {modalLeccion && (
        <ModalLeccion
          leccion={modalLeccion.leccion}
          numero={modalLeccion.numero}
          ordenNuevo={ordenNuevo}
          materiales={materiales}
          onMateriales={(fn) => setDatos((d) => ({ ...d, materiales: fn(d.materiales) }))}
          onGuardada={guardadaLeccion}
          onCerrar={() => setModalLeccion(null)}
        />
      )}
      {modalTest && <ModalTest test={modalTest.test} despuesDe={modalTest.despuesDe} lecciones={lecciones} onGuardado={guardadoTest} onCerrar={() => setModalTest(null)} />}
    </div>
  );
}

function Alumnos({ curso }) {
  const { t, lang } = useI18n();
  const x = t('cur.alumnos');
  const [d, setD] = useState(null);
  const [clave, setClave] = useState(null); // alumno al que se le envía el enlace de contraseña
  const [error, setError] = useState(false);

  useEffect(() => {
    cargarAlumnos()
      .then(setD)
      .catch(() => setError(true));
  }, []);

  const publicadas = curso.lecciones.filter((l) => l.publicada).map((l) => l.id);
  const testsPub = curso.tests.filter((tt) => tt.publicado && publicadas.includes(tt.despues_de));

  const filas = useMemo(() => {
    if (!d) return [];
    return d.alumnos.map((a) => {
      const vistas = d.progreso.filter((p) => p.alumno_id === a.id && publicadas.includes(p.leccion_id)).length;
      const mejores = mejoresIntentos(d.intentos.filter((i) => i.alumno_id === a.id));
      const aprobados = testsPub.filter((tt) => mejores[tt.id]?.aprobado).length;
      const total = publicadas.length + testsPub.length;
      return { ...a, vistas, mejores, avance: total ? Math.round(((vistas + aprobados) * 100) / total) : 0 };
    });
  }, [d, curso]); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiarAcceso = async (a) => {
    try {
      await activarAlumno(a.id, !a.activo);
      setD((v) => ({ ...v, alumnos: v.alumnos.map((y) => (y.id === a.id ? { ...y, activo: !a.activo } : y)) }));
    } catch {
      setError(true);
    }
  };

  if (error)
    return (
      <p role="alert" className="m-0 rounded-2xl bg-[#FFF7F6] p-5 text-[15px] text-[#8C1D18]">
        {t('cur.error')}
      </p>
    );
  if (!d) return <p className="m-0 text-muted">{t('cur.cargando')}</p>;

  const activos = filas.filter((f) => f.activo);
  const promedio = activos.length ? Math.round(activos.reduce((s, f) => s + f.avance, 0) / activos.length) : 0;

  return (
    <div className="flex flex-col gap-4">
      <dl className="m-0 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          [x.kpi.total, filas.length],
          [x.kpi.activos, activos.length],
          [x.kpi.promedio, `${promedio}%`],
          [x.kpi.terminaron, filas.filter((f) => f.avance === 100).length],
        ].map(([k, v]) => (
          <div key={k} className="flex flex-col gap-1 rounded-2xl bg-white p-4">
            <dt className="text-[13px] text-muted">{k}</dt>
            <dd className="m-0 font-serif text-[26px] font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line text-[12px] tracking-[0.06em] text-muted uppercase">
              {x.cols.map((c, i) => (
                <th key={i} scope="col" className="px-4 py-3 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!filas.length && (
              <tr>
                <td colSpan={x.cols.length} className="px-4 py-8 text-center text-muted">
                  {x.vacio}
                </td>
              </tr>
            )}
            {filas.map((a) => (
              <tr key={a.id} className="border-b border-line-2 align-top last:border-0">
                <td className="px-4 py-3">
                  <strong className="block">{a.nombre}</strong>
                  <a href={`mailto:${a.correo}`} className="text-[13px] text-muted">
                    {a.correo}
                  </a>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-muted">{fechaCorta(a.creado_en, lang)}</td>
                <td className="px-4 py-3">
                  <div className="flex w-[160px] flex-col gap-1">
                    <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${a.avance}%` }} />
                    </div>
                    <span className="text-[13px]">
                      {a.avance}% · {x.lecciones.replace('{v}', a.vistas).replace('{t}', publicadas.length)}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {testsPub.length === 0
                    ? x.sinTests
                    : testsPub.map((tt) => {
                        const m = a.mejores[tt.id];
                        return (
                          <span key={tt.id} className="mr-1 mb-1 inline-block">
                            <Etiqueta tono={!m ? 'bg-line-2 text-muted' : m.aprobado ? 'bg-[#DDF1E2] text-good' : 'bg-clay-bg text-clay-ink'}>
                              <span title={tt.titulo}>{m ? `${m.puntaje}%` : '—'}</span>
                            </Etiqueta>
                          </span>
                        );
                      })}
                </td>
                <td className="px-4 py-3">
                  <Etiqueta tono={a.activo ? 'bg-[#DDF1E2] text-good' : 'bg-line-2 text-muted'}>{a.activo ? x.activo : x.inactivo}</Etiqueta>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                    {a.activo && (
                      <Button variant="ink" size="sm" className="whitespace-nowrap" onClick={() => setClave(a)}>
                        {x.clave}
                      </Button>
                    )}
                    <Button variant="outline" size="sm" className="whitespace-nowrap" onClick={() => cambiarAcceso(a)}>
                      {a.activo ? x.desactivar : x.activar}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {clave && <ModalClaveAlumno alumno={clave} onCerrar={() => setClave(null)} />}
    </div>
  );
}

function Comentarios({ curso }) {
  const { t, lang } = useI18n();
  const x = t('cur.comentarios');
  const [lista, setLista] = useState(null);
  const [error, setError] = useState(false);
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [respuesta, setRespuesta] = useState({});

  useEffect(() => {
    listarComentarios()
      .then(setLista)
      .catch(() => setError(true));
  }, []);

  const tituloLeccion = (id) => {
    const i = curso.lecciones.findIndex((l) => l.id === id);
    return i < 0 ? '—' : `${t('aula.leccion', { n: i + 1 })}: ${curso.lecciones[i].titulo}`;
  };

  const responder = async (c) => {
    const texto = respuesta[c.id]?.trim();
    if (!texto) return;
    try {
      const nuevo = await comentar(c.leccion_id, texto, c.id);
      setLista((l) => [nuevo, ...l]);
      setRespuesta((r) => ({ ...r, [c.id]: '' }));
    } catch {
      setError(true);
    }
  };
  const borrar = async (c) => {
    if (!window.confirm(t('aula.comentarios.confirmarBorrar'))) return;
    try {
      await borrarComentario(c.id);
      setLista((l) => l.filter((v) => v.id !== c.id && v.respuesta_a !== c.id));
    } catch {
      setError(true);
    }
  };

  if (error)
    return (
      <p role="alert" className="m-0 rounded-2xl bg-[#FFF7F6] p-5 text-[15px] text-[#8C1D18]">
        {t('cur.error')}
      </p>
    );
  if (!lista) return <p className="m-0 text-muted">{t('cur.cargando')}</p>;

  const principales = lista
    .filter((c) => !c.respuesta_a)
    .map((c) => ({ ...c, respuestas: lista.filter((r) => r.respuesta_a === c.id).sort((a, b) => a.creado_en.localeCompare(b.creado_en)) }))
    .filter((c) => !soloPendientes || (!c.es_equipo && !c.respuestas.some((r) => r.es_equipo)));

  return (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-10 cursor-pointer items-center gap-2.5 self-start text-[15px]">
        <input type="checkbox" className="size-5 accent-[var(--color-ink)]" checked={soloPendientes} onChange={(e) => setSoloPendientes(e.target.checked)} />
        {x.soloPendientes}
      </label>
      {!principales.length && <p className="m-0 rounded-2xl bg-white p-5 text-[15px] text-muted">{x.vacio}</p>}
      {principales.map((c) => {
        const sinResponder = !c.es_equipo && !c.respuestas.some((r) => r.es_equipo);
        return (
          <article key={c.id} className="flex flex-col gap-3 rounded-2xl bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5 text-[13px]">
                <span>
                  <strong>{c.autor_nombre}</strong> <span className="text-muted">· {fechaCorta(c.creado_en, lang)}</span>
                </span>
                <span className="text-muted">{x.en.replace('{leccion}', tituloLeccion(c.leccion_id))}</span>
              </div>
              <div className="flex items-center gap-2">
                {sinResponder && <Etiqueta tono="bg-[#FFF3D6] text-clay-ink">{x.sinResponder}</Etiqueta>}
                <BotonIcono icon={Delete02Icon} label={t('cur.borrar')} onClick={() => borrar(c)} />
              </div>
            </div>
            <p className="m-0 text-[15px] leading-[1.6] whitespace-pre-line">{c.texto}</p>
            {c.respuestas.map((r) => (
              <div key={r.id} className="ml-4 flex items-start justify-between gap-2 border-l-2 border-line-2 pl-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13px]">
                    <strong>{r.autor_nombre}</strong>
                    {r.es_equipo && <span className="ml-1.5 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">{t('aula.comentarios.equipo')}</span>}
                    <span className="text-muted"> · {fechaCorta(r.creado_en, lang)}</span>
                  </span>
                  <p className="m-0 text-[15px] leading-[1.6] whitespace-pre-line">{r.texto}</p>
                </div>
                <BotonIcono icon={Delete02Icon} label={t('cur.borrar')} onClick={() => borrar(r)} />
              </div>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                responder(c);
              }}
              className="flex flex-wrap items-end gap-2"
            >
              <textarea
                className="field min-h-[50px] min-w-[220px] flex-1 resize-y py-3"
                aria-label={x.responder}
                placeholder={x.respuestaPh}
                maxLength={2000}
                value={respuesta[c.id] ?? ''}
                onChange={(e) => setRespuesta((v) => ({ ...v, [c.id]: e.target.value }))}
              />
              <Button type="submit" variant="ink" size="md" disabled={!respuesta[c.id]?.trim()}>
                <Icono i={SentIcon} />
                {x.enviar}
              </Button>
            </form>
          </article>
        );
      })}
    </div>
  );
}

const PESTANAS = ['contenido', 'alumnos', 'comentarios'];

export default function Curso() {
  const { t } = useI18n();
  const x = t('cur');
  const [pestana, setPestana] = useState('contenido');
  const [datos, setDatos] = useState(null);
  const [estado, setEstado] = useState(MODO_DEMO ? 'demo' : 'cargando'); // cargando | listo | error | demo
  const [aviso, setAviso] = useState(false);

  const cargar = useCallback(async () => {
    if (MODO_DEMO) return;
    setEstado('cargando');
    try {
      setDatos(await cargarAdminCurso());
      setEstado('listo');
    } catch {
      setEstado('error');
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const onError = () => {
    setAviso(true);
    setTimeout(() => setAviso(false), 4000);
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold">{x.titulo}</h1>
          <p className="m-0 text-[15px] text-muted">{x.sub}</p>
        </div>
        {estado !== 'demo' && (
          <div className="flex flex-wrap gap-2">
            <Link to="/aula" target="_blank" className="inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-line bg-white px-5 text-sm font-semibold text-ink no-underline">
              <Icono i={ViewIcon} />
              {x.verAula}
            </Link>
            <Button variant="outline" size="md" onClick={cargar}>
              <Icono i={Refresh01Icon} />
              {x.actualizar}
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
      {estado === 'cargando' && <p className="m-0 text-muted">{x.cargando}</p>}

      {estado === 'listo' && datos && (
        <>
          <div role="tablist" aria-label={x.titulo} className="flex flex-wrap gap-2">
            {PESTANAS.map((p) => (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={pestana === p}
                onClick={() => setPestana(p)}
                className={'min-h-10 cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ' + (pestana === p ? 'border-0 bg-ink text-white' : 'border border-line bg-white text-ink hover:border-ink')}
              >
                {x.tabs[p]}
              </button>
            ))}
          </div>
          {aviso && (
            <p role="alert" className="m-0 rounded-[14px] bg-clay-bg px-4 py-3 text-sm text-clay-ink">
              {x.errorGuardar}
            </p>
          )}
          <div role="tabpanel">
            {pestana === 'contenido' && <Contenido datos={datos} setDatos={setDatos} onError={onError} />}
            {pestana === 'alumnos' && <Alumnos curso={datos} />}
            {pestana === 'comentarios' && <Comentarios curso={datos} />}
          </div>
        </>
      )}
    </div>
  );
}
