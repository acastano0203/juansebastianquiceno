import { useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Delete02Icon, File02Icon, Link01Icon, PencilEdit02Icon, Upload04Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../../i18n/LanguageContext';
import { Button } from '../../ui/Button';
import { enlaceWeb } from '../../../lib/curso';
import { MAX_MATERIAL } from '../../../services/aula';

const peso = (b) => (!b ? '' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);
const dominio = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

const Icono = ({ i }) => <HugeiconsIcon icon={i} size={16} aria-hidden="true" />;

const BotonFila = ({ icon, label, ...rest }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-line-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
    {...rest}
  >
    <Icono i={icon} />
  </button>
);

/** Cambiar el nombre de un material y su dirección (enlace) o su archivo. */
function EditarMaterial({ m, ocupado, onGuardar, onCancelar, onError }) {
  const { t } = useI18n();
  const x = t('cur.leccion');
  const [titulo, setTitulo] = useState(m.titulo);
  const [url, setUrl] = useState(m.url ?? '');
  const [archivo, setArchivo] = useState(null);
  const archivoRef = useRef(null);

  const elegir = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_MATERIAL) return onError(t('cur.leccion.muyGrande', { n: f.name }));
    onError(null);
    setArchivo(f);
  };
  const enviar = (e) => {
    e.preventDefault();
    const direccion = m.tipo === 'enlace' ? enlaceWeb(url) : undefined;
    if (!titulo.trim() || direccion === null) return onError(x.enlaceInvalido);
    onGuardar({ titulo: titulo.trim(), url: direccion, archivo });
  };

  return (
    <form onSubmit={enviar} className="flex flex-1 flex-col gap-3 py-2" noValidate>
      <label className="flex flex-col gap-1 text-[12px] font-semibold">
        {x.nombreMaterial}
        <input className="field min-h-11" value={titulo} maxLength={160} autoFocus onChange={(e) => setTitulo(e.target.value)} />
      </label>
      {m.tipo === 'enlace' ? (
        <label className="flex flex-col gap-1 text-[12px] font-semibold">
          {x.enlace}
          <input className="field min-h-11" type="url" value={url} placeholder={x.enlaceUrl} onChange={(e) => setUrl(e.target.value)} />
        </label>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <input ref={archivoRef} type="file" className="sr-only" tabIndex={-1} aria-label={x.reemplazar} onChange={elegir} />
          <Button variant="outline" size="sm" disabled={ocupado} onClick={() => archivoRef.current.click()}>
            <Icono i={Upload04Icon} />
            {x.reemplazar}
          </Button>
          {archivo && (
            <span className="min-w-0 text-[13px] break-all text-muted">
              {archivo.name} · {peso(archivo.size)}
            </span>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="ink" size="sm" disabled={ocupado || !titulo.trim()}>
          {ocupado ? t('cur.guardando') : x.guardarMaterial}
        </Button>
        <Button variant="outline" size="sm" disabled={ocupado} onClick={onCancelar}>
          {t('cur.cancelar')}
        </Button>
      </div>
    </form>
  );
}

/**
 * Material adicional de una lección: archivos y enlaces que se agregan, editan y quitan.
 * No sabe dónde se guardan: ModalLeccion decide si van directo a la base (lección existente) o a la lista de
 * pendientes (lección nueva, m.pendiente = true). onAgregar, onEditar y onQuitar son promesas; si fallan se avisa aquí.
 */
export default function MaterialesLeccion({ items, enlace, onEnlace, onAgregar, onEditar, onQuitar, bloqueado }) {
  const { t } = useI18n();
  const x = t('cur.leccion');
  const archivoRef = useRef(null);
  const [editando, setEditando] = useState(null);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState(null);
  const ocupado = trabajando || bloqueado;

  /** Ejecuta un cambio mostrando que está ocupado; devuelve true si salió bien. */
  const intentar = async (fn) => {
    setTrabajando(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (err) {
      setError(err.codigo === 'subir' ? x.errorSubir : t('cur.errorGuardar'));
      return false;
    } finally {
      setTrabajando(false);
    }
  };

  const elegir = async (e) => {
    const archivos = [...(e.target.files ?? [])];
    e.target.value = '';
    if (!archivos.length) return;
    const grandes = archivos.filter((f) => f.size > MAX_MATERIAL);
    const ok = await intentar(async () => {
      for (const f of archivos) if (f.size <= MAX_MATERIAL) await onAgregar({ tipo: 'archivo', titulo: f.name.slice(0, 160), archivo: f, tamano: f.size });
    });
    if (ok && grandes.length) setError(t('cur.leccion.muyGrande', { n: grandes.map((f) => f.name).join(', ') }));
  };

  const agregarEnlace = async (e) => {
    e.preventDefault();
    const url = enlaceWeb(enlace.url);
    if (!enlace.titulo.trim() || !url) return setError(x.enlaceInvalido);
    if (await intentar(() => onAgregar({ tipo: 'enlace', titulo: enlace.titulo.trim(), url }))) onEnlace({ titulo: '', url: '' });
  };

  const quitar = (m) => {
    if (!m.pendiente && !window.confirm(t('cur.confirmarMaterial', { titulo: m.titulo }))) return;
    intentar(() => onQuitar(m));
  };

  return (
    <div className="flex flex-col gap-3">
      {items.length === 0 ? (
        <p className="m-0 text-sm text-muted">{x.sinMateriales}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-line-2 rounded-xl border border-line-2 p-0">
          {items.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-2 px-3 py-1.5">
              {editando === m.id ? (
                <EditarMaterial
                  m={m}
                  ocupado={ocupado}
                  onError={setError}
                  onCancelar={() => {
                    setEditando(null);
                    setError(null);
                  }}
                  onGuardar={async (cambios) => (await intentar(() => onEditar(m, cambios))) && setEditando(null)}
                />
              ) : (
                <>
                  <span className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                    <HugeiconsIcon icon={m.tipo === 'enlace' ? Link01Icon : File02Icon} size={16} className="flex-none text-ink-4" aria-hidden="true" />
                    <span className="flex min-w-0 flex-col">
                      <span className="break-words">{m.titulo}</span>
                      <span className="text-[12px] text-muted">
                        {m.tipo === 'enlace' ? dominio(m.url) : peso(m.tamano)}
                        {m.pendiente && ` · ${x.porSubir}`}
                      </span>
                    </span>
                  </span>
                  <span className="flex flex-none">
                    <BotonFila
                      icon={PencilEdit02Icon}
                      label={`${t('cur.editar')}: ${m.titulo}`}
                      disabled={ocupado}
                      onClick={() => {
                        setEditando(m.id);
                        setError(null);
                      }}
                    />
                    <BotonFila icon={Delete02Icon} label={`${t('cur.borrar')}: ${m.titulo}`} disabled={ocupado} onClick={() => quitar(m)} />
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-mist p-3">
        <input ref={archivoRef} type="file" multiple className="sr-only" tabIndex={-1} aria-label={x.archivo} onChange={elegir} />
        <Button variant="ink" size="md" disabled={ocupado} onClick={() => archivoRef.current.click()}>
          <Icono i={Upload04Icon} />
          {trabajando ? x.subiendo : x.archivo}
        </Button>
        <span className="min-w-[180px] flex-1 text-[12px] text-muted">{x.archivoAyuda}</span>
      </div>

      <form onSubmit={agregarEnlace} className="flex flex-wrap items-end gap-2 rounded-xl bg-mist p-3" noValidate>
        <label className="flex min-w-[140px] flex-1 flex-col gap-1 text-[12px] font-semibold">
          {x.enlaceTitulo}
          <input className="field min-h-11" value={enlace.titulo} maxLength={160} onChange={(e) => onEnlace({ ...enlace, titulo: e.target.value })} />
        </label>
        <label className="flex min-w-[180px] flex-[2] flex-col gap-1 text-[12px] font-semibold">
          {x.enlace}
          <input className="field min-h-11" type="url" placeholder={x.enlaceUrl} value={enlace.url} onChange={(e) => onEnlace({ ...enlace, url: e.target.value })} />
        </label>
        <Button type="submit" variant="outline" size="md" disabled={ocupado}>
          <Icono i={Add01Icon} />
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
