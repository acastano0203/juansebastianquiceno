import { useId, useRef, useState } from 'react';
import { useI18n } from '../../../i18n/LanguageContext';
import Dialogo from '../Dialogo';
import { Button } from '../../ui/Button';
import ReproductorVimeo from '../../aula/ReproductorVimeo';
import MaterialesLeccion from './MaterialesLeccion';
import { datosVideo, enlaceWeb } from '../../../lib/curso';
import { agregarEnlace, borrarMaterial, editarMaterial, guardarLeccion, subirMaterial } from '../../../services/aula';

const guardarMaterial = (leccionId, m) => (m.tipo === 'enlace' ? agregarEnlace(leccionId, m.titulo, m.url) : subirMaterial(leccionId, m.archivo, m.titulo));

/**
 * Crear o editar una lección: título, descripción, video (cambiarlo = reemplazar el enlace) y materiales.
 * En una lección nueva el material queda pendiente y se sube al guardarla; en una existente cada cambio se guarda enseguida.
 */
export default function ModalLeccion({ leccion, numero, ordenNuevo, materiales, onMateriales, onGuardada, onCerrar }) {
  const { t } = useI18n();
  const x = t('cur.leccion');
  const formId = useId();
  const [f, setF] = useState(() => ({
    titulo: leccion?.titulo ?? '',
    descripcion: leccion?.descripcion ?? '',
    vimeo_url: leccion?.vimeo_url ?? '',
    duracion_min: leccion?.duracion_min ?? '',
    // Una lección nueva se publica al guardarla, salvo que el equipo la deje como borrador
    publicada: leccion?.publicada ?? true,
  }));
  const [id, setId] = useState(leccion?.id ?? null);
  const [pendientes, setPendientes] = useState([]); // material de una lección que aún no existe (o que falló al subir)
  const [enlace, setEnlace] = useState({ titulo: '', url: '' }); // enlace escrito sin pulsar "Agregar": se guarda con la lección
  const cuenta = useRef(0);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const vimeoMal = f.vimeo_url.trim() && !datosVideo(f.vimeo_url);

  const pendiente = (m) => ({ ...m, id: `pendiente-${(cuenta.current += 1)}`, pendiente: true });

  const agregar = async (m) => {
    if (!id) return setPendientes((ps) => [...ps, pendiente(m)]);
    const nuevo = await guardarMaterial(id, m);
    onMateriales((ms) => [...ms, nuevo]);
  };
  const editar = async (m, cambios) => {
    if (m.pendiente) {
      const { archivo, ...resto } = cambios;
      return setPendientes((ps) => ps.map((p) => (p.id === m.id ? { ...p, ...resto, ...(archivo ? { archivo, tamano: archivo.size } : {}) } : p)));
    }
    const nuevo = await editarMaterial(m, cambios);
    onMateriales((ms) => ms.map((v) => (v.id === m.id ? nuevo : v)));
  };
  const quitar = async (m) => {
    if (m.pendiente) return setPendientes((ps) => ps.filter((p) => p.id !== m.id));
    await borrarMaterial(m);
    onMateriales((ms) => ms.filter((v) => v.id !== m.id));
  };

  const guardar = async (e) => {
    e.preventDefault();
    if (guardando || f.titulo.trim().length < 2 || vimeoMal) return;
    let cola = pendientes;
    if (enlace.titulo.trim() || enlace.url.trim()) {
      const url = enlaceWeb(enlace.url);
      if (!enlace.titulo.trim() || !url) return setError(x.enlaceInvalido);
      cola = [...pendientes, pendiente({ tipo: 'enlace', titulo: enlace.titulo.trim(), url })];
      setPendientes(cola);
      setEnlace({ titulo: '', url: '' });
    }
    setGuardando(true);
    setError(null);
    try {
      const l = await guardarLeccion({ ...f, id, orden: ordenNuevo });
      setId(l.id);
      onGuardada(l);
      let fallidos = 0;
      for (const m of cola) {
        try {
          const nuevo = await guardarMaterial(l.id, m);
          onMateriales((ms) => [...ms, nuevo]);
          setPendientes((ps) => ps.filter((p) => p.id !== m.id));
        } catch {
          fallidos += 1;
        }
      }
      if (!fallidos) return onCerrar();
      setError(x.errorPendientes);
    } catch {
      setError(t('cur.errorGuardar'));
    }
    setGuardando(false);
  };

  return (
    <Dialogo titulo={leccion ? x.editar.replace('{n}', numero) : x.nueva} cerrarLabel={t('cur.cerrar')} onCerrar={onCerrar} cerrarAlFondo={false} ancho={720}>
      <form id={formId} onSubmit={guardar} className="flex flex-col gap-5" noValidate>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.titulo}
          <input className="field" value={f.titulo} maxLength={160} onChange={set('titulo')} required />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.vimeo}
          <input className="field" value={f.vimeo_url} maxLength={300} placeholder="https://www.youtube.com/watch?v=…" onChange={set('vimeo_url')} aria-invalid={!!vimeoMal} aria-describedby="vimeo-ayuda" />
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
      </form>

      <section className="mt-6 flex flex-col gap-3 border-t border-line-2 pt-5">
        <h3 className="m-0 font-serif text-[20px] font-semibold">{x.materiales}</h3>
        {!id && <p className="m-0 text-sm text-muted">{x.materialesAntes}</p>}
        <MaterialesLeccion
          items={[...materiales.filter((m) => id && m.leccion_id === id), ...pendientes]}
          enlace={enlace}
          onEnlace={setEnlace}
          onAgregar={agregar}
          onEditar={editar}
          onQuitar={quitar}
          bloqueado={guardando}
        />
      </section>

      <div className="mt-6 flex flex-col gap-3 border-t border-line-2 pt-5">
        {error && (
          <p role="alert" className="m-0 text-sm text-clay-ink">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" form={formId} variant="gold" size="lg" disabled={guardando || f.titulo.trim().length < 2 || !!vimeoMal}>
            {guardando ? t('cur.guardando') : t('cur.guardar')}
          </Button>
          <Button variant="outline" size="lg" onClick={onCerrar}>
            {t('cur.cerrar')}
          </Button>
        </div>
      </div>
    </Dialogo>
  );
}
