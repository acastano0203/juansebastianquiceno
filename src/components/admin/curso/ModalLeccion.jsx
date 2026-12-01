import { useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Delete02Icon, File02Icon, Link01Icon, Upload04Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../../i18n/LanguageContext';
import Dialogo from '../Dialogo';
import { Button } from '../../ui/Button';
import ReproductorVimeo from '../../aula/ReproductorVimeo';
import { datosVideo } from '../../../lib/curso';
import { agregarEnlace, borrarMaterial, guardarLeccion, MAX_MATERIAL, subirMaterial } from '../../../services/aula';

const peso = (b) => (!b ? '' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

/** Material adicional de una lección: subir archivos (bucket privado) y agregar enlaces. */
function Materiales({ leccionId, materiales, onCambio }) {
  const { t } = useI18n();
  const x = t('cur.leccion');
  const archivoRef = useRef(null);
  const [tituloArchivo, setTituloArchivo] = useState('');
  const [enlace, setEnlace] = useState({ titulo: '', url: '' });
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);

  const subir = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_MATERIAL) return setError(x.muyGrande);
    setOcupado(true);
    setError(null);
    try {
      const m = await subirMaterial(leccionId, f, tituloArchivo);
      onCambio((ms) => [...ms, m]);
      setTituloArchivo('');
    } catch (err) {
      setError(err.codigo === 'muy_grande' ? x.muyGrande : x.errorSubir);
    }
    setOcupado(false);
  };

  const agregar = async (e) => {
    e.preventDefault();
    if (!enlace.titulo.trim() || !/^https?:\/\/\S+$/i.test(enlace.url.trim())) return setError(x.enlaceInvalido);
    setOcupado(true);
    setError(null);
    try {
      const m = await agregarEnlace(leccionId, enlace.titulo, enlace.url);
      onCambio((ms) => [...ms, m]);
      setEnlace({ titulo: '', url: '' });
    } catch {
      setError(t('cur.errorGuardar'));
    }
    setOcupado(false);
  };

  const borrar = async (m) => {
    if (!window.confirm(t('cur.confirmarMaterial', { titulo: m.titulo }))) return;
    try {
      await borrarMaterial(m);
      onCambio((ms) => ms.filter((x2) => x2.id !== m.id));
    } catch {
      setError(t('cur.errorGuardar'));
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {materiales.length === 0 ? (
        <p className="m-0 text-sm text-muted">{x.sinMateriales}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-line-2 rounded-xl border border-line-2 p-0">
          {materiales.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="flex min-w-0 items-center gap-2 text-sm">
                <HugeiconsIcon icon={m.tipo === 'enlace' ? Link01Icon : File02Icon} size={16} className="flex-none text-ink-4" aria-hidden="true" />
                <span className="truncate">{m.titulo}</span>
                <span className="flex-none text-[12px] text-muted">{m.tipo === 'enlace' ? new URL(m.url).hostname : peso(m.tamano)}</span>
              </span>
              <button
                type="button"
                onClick={() => borrar(m)}
                aria-label={`${t('cur.borrar')}: ${m.titulo}`}
                className="flex size-9 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-line-2 hover:text-ink"
              >
                <HugeiconsIcon icon={Delete02Icon} size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 rounded-xl bg-mist p-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-[12px] font-semibold">
            {x.tituloArchivo}
            <input className="field min-h-11" value={tituloArchivo} maxLength={160} onChange={(e) => setTituloArchivo(e.target.value)} />
          </label>
          <input ref={archivoRef} type="file" className="sr-only" tabIndex={-1} onChange={subir} />
          <Button variant="ink" size="md" disabled={ocupado} onClick={() => archivoRef.current.click()}>
            <HugeiconsIcon icon={Upload04Icon} size={16} aria-hidden="true" />
            {ocupado ? x.subiendo : x.archivo}
          </Button>
        </div>
        <span className="text-[12px] text-muted">{x.archivoAyuda}</span>
      </div>

      <form onSubmit={agregar} className="flex flex-wrap items-end gap-2 rounded-xl bg-mist p-3">
        <label className="flex min-w-[140px] flex-1 flex-col gap-1 text-[12px] font-semibold">
          {x.enlaceTitulo}
          <input className="field min-h-11" value={enlace.titulo} maxLength={160} onChange={(e) => setEnlace((v) => ({ ...v, titulo: e.target.value }))} />
        </label>
        <label className="flex min-w-[180px] flex-[2] flex-col gap-1 text-[12px] font-semibold">
          {x.enlace}
          <input className="field min-h-11" type="url" placeholder={x.enlaceUrl} value={enlace.url} onChange={(e) => setEnlace((v) => ({ ...v, url: e.target.value }))} />
        </label>
        <Button type="submit" variant="outline" size="md" disabled={ocupado}>
          <HugeiconsIcon icon={Add01Icon} size={16} aria-hidden="true" />
          {x.agregar}
        </Button>
      </form>

      {error && (
        <p role="alert" className="m-0 text-sm text-clay-ink">
          {error}
        </p>
      )}
    </div>
  );
}

/** Crear o editar una lección: título, descripción, video de Vimeo (cambiarlo = reemplazar el enlace) y materiales. */
export default function ModalLeccion({ leccion, numero, ordenNuevo, materiales, onMateriales, onGuardada, onCerrar }) {
  const { t } = useI18n();
  const x = t('cur.leccion');
  const [f, setF] = useState(() => ({
    titulo: leccion?.titulo ?? '',
    descripcion: leccion?.descripcion ?? '',
    vimeo_url: leccion?.vimeo_url ?? '',
    duracion_min: leccion?.duracion_min ?? '',
    publicada: leccion?.publicada ?? false,
  }));
  const [id, setId] = useState(leccion?.id ?? null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const vimeoMal = f.vimeo_url.trim() && !datosVideo(f.vimeo_url);

  const guardar = async (e) => {
    e.preventDefault();
    if (f.titulo.trim().length < 2 || vimeoMal) return;
    setGuardando(true);
    setError(null);
    try {
      const l = await guardarLeccion({ ...f, id, orden: ordenNuevo });
      setId(l.id);
      onGuardada(l);
      // Al crearla se queda abierta para poder agregarle material
      if (id) onCerrar();
    } catch {
      setError(t('cur.errorGuardar'));
    }
    setGuardando(false);
  };

  return (
    <Dialogo titulo={id ? x.editar.replace('{n}', numero) : x.nueva} cerrarLabel={t('cur.cerrar')} onCerrar={onCerrar} ancho={720}>
      <form onSubmit={guardar} className="flex flex-col gap-5" noValidate>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.titulo}
          <input className="field" value={f.titulo} maxLength={160} onChange={set('titulo')} required />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.vimeo}
          <input className="field" value={f.vimeo_url} maxLength={300} placeholder="https://vimeo.com/123456789 · https://1drv.ms/v/…" onChange={set('vimeo_url')} aria-invalid={!!vimeoMal} aria-describedby="vimeo-ayuda" />
          <span id="vimeo-ayuda" className={'text-[12px] font-normal ' + (vimeoMal ? 'text-clay-ink' : 'text-muted')}>
            {vimeoMal ? x.vimeoInvalido : x.vimeoAyuda}
          </span>
        </label>
        {datosVideo(f.vimeo_url) && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{x.vista}</span>
            <ReproductorVimeo enlace={f.vimeo_url} titulo={f.titulo || x.vista} />
          </div>
        )}
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.descripcion}
          <textarea className="field min-h-[110px] resize-y py-3 leading-[1.5]" value={f.descripcion} maxLength={4000} onChange={set('descripcion')} />
          <span className="text-[12px] font-normal text-muted">{x.descripcionAyuda}</span>
        </label>
        <div className="flex flex-wrap items-end gap-5">
          <label className="flex w-[180px] flex-col gap-1.5 text-[13px] font-semibold">
            {x.duracion}
            <input className="field" type="number" min={0} max={600} value={f.duracion_min} onChange={set('duracion_min')} />
          </label>
          <label className="flex min-h-[50px] cursor-pointer items-center gap-2.5 text-[15px]">
            <input type="checkbox" className="size-5 accent-[var(--color-ink)]" checked={f.publicada} onChange={set('publicada')} />
            {x.publicada}
          </label>
        </div>
        {error && (
          <p role="alert" className="m-0 text-sm text-clay-ink">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="gold" size="lg" disabled={guardando || f.titulo.trim().length < 2 || !!vimeoMal}>
            {guardando ? t('cur.guardando') : t('cur.guardar')}
          </Button>
          <Button variant="outline" size="lg" onClick={onCerrar}>
            {t('cur.cerrar')}
          </Button>
        </div>
      </form>

      <section className="mt-6 flex flex-col gap-3 border-t border-line-2 pt-5">
        <h3 className="m-0 font-serif text-[20px] font-semibold">{x.materiales}</h3>
        {id ? <Materiales leccionId={id} materiales={materiales.filter((m) => m.leccion_id === id)} onCambio={onMateriales} /> : <p className="m-0 text-sm text-muted">{x.materialesAntes}</p>}
      </section>
    </Dialogo>
  );
}
