import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Delete02Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../../i18n/LanguageContext';
import Dialogo from '../Dialogo';
import { Button } from '../../ui/Button';
import { limpiarPreguntas, validarTest } from '../../../lib/curso';
import { guardarTest } from '../../../services/aula';

const preguntaVacia = () => ({ texto: '', opciones: ['', '', ''], correcta: 0 });

/** Crear o editar un test. La ubicación (después de qué lección) se puede cambiar a cualquier lección. */
export default function ModalTest({ test, despuesDe, lecciones, onGuardado, onCerrar }) {
  const { t } = useI18n();
  const x = t('cur.test');
  const [f, setF] = useState(() => ({
    titulo: test?.titulo ?? '',
    descripcion: test?.descripcion ?? '',
    despues_de: test?.despues_de ?? despuesDe ?? lecciones[0]?.id ?? '',
    nota_minima: test?.nota_minima ?? 70,
    obligatorio: test?.obligatorio ?? true,
    publicado: test?.publicado ?? false,
    preguntas: test?.preguntas?.length ? test.preguntas.map((p) => ({ ...p, opciones: [...p.opciones] })) : [preguntaVacia()],
  }));
  const [errores, setErrores] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [falloGuardar, setFalloGuardar] = useState(false);

  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const cambiarPregunta = (i, cambio) => setF((v) => ({ ...v, preguntas: v.preguntas.map((p, k) => (k === i ? { ...p, ...cambio(p) } : p)) }));

  const guardar = async (e) => {
    e.preventDefault();
    const errs = validarTest(f);
    setErrores(errs);
    if (errs.length) return;
    setGuardando(true);
    setFalloGuardar(false);
    try {
      const g = await guardarTest({ ...f, id: test?.id, preguntas: limpiarPreguntas(f.preguntas) });
      onGuardado(g);
      onCerrar();
    } catch {
      setFalloGuardar(true);
      setGuardando(false);
    }
  };

  const mensajes = errores.map((er) => {
    const [clave, i] = er.split(':');
    return x.errores[clave].replace('{n}', Number(i) + 1);
  });

  return (
    <Dialogo titulo={test ? x.editar : x.nuevo} cerrarLabel={t('cur.cerrar')} onCerrar={onCerrar} ancho={760}>
      <form onSubmit={guardar} className="flex flex-col gap-5" noValidate>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.ubicacion}
          <select className="field" value={f.despues_de} onChange={set('despues_de')}>
            {lecciones.map((l, i) => (
              <option key={l.id} value={l.id}>
                {x.despues.replace('{n}', i + 1).replace('{titulo}', l.titulo)}
              </option>
            ))}
          </select>
          <span className="text-[12px] font-normal text-muted">{x.ubicacionAyuda}</span>
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.titulo}
          <input className="field" value={f.titulo} maxLength={160} onChange={set('titulo')} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.descripcion}
          <textarea className="field min-h-[72px] resize-y py-3" value={f.descripcion} maxLength={2000} onChange={set('descripcion')} />
        </label>
        <div className="flex flex-wrap items-end gap-5">
          <label className="flex w-[200px] flex-col gap-1.5 text-[13px] font-semibold">
            {x.nota}
            <input className="field" type="number" min={0} max={100} value={f.nota_minima} onChange={set('nota_minima')} />
          </label>
          <div className="flex flex-col gap-1">
            <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[15px]">
              <input type="checkbox" className="size-5 accent-[var(--color-ink)]" checked={f.obligatorio} onChange={set('obligatorio')} />
              {x.obligatorio}
            </label>
            <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[15px]">
              <input type="checkbox" className="size-5 accent-[var(--color-ink)]" checked={f.publicado} onChange={set('publicado')} />
              {x.publicado}
            </label>
          </div>
        </div>

        <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
          <legend className="mb-2 p-0 font-serif text-[20px] font-semibold">{x.preguntas}</legend>
          {f.preguntas.map((p, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-2xl bg-mist p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">{x.pregunta.replace('{n}', i + 1)}</span>
                {f.preguntas.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setF((v) => ({ ...v, preguntas: v.preguntas.filter((_, k) => k !== i) }))}
                    aria-label={`${x.quitarPregunta} ${i + 1}`}
                    className="flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-white hover:text-ink"
                  >
                    <HugeiconsIcon icon={Delete02Icon} size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
              <textarea
                className="field min-h-[60px] resize-y bg-white py-3"
                aria-label={x.pregunta.replace('{n}', i + 1)}
                placeholder={x.textoPh}
                value={p.texto}
                maxLength={500}
                onChange={(e) => cambiarPregunta(i, () => ({ texto: e.target.value }))}
              />
              <div role="radiogroup" aria-label={x.correcta} className="flex flex-col gap-2">
                {p.opciones.map((o, j) => (
                  <div key={j} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correcta-${i}`}
                      className="size-5 flex-none accent-[var(--color-good)]"
                      checked={p.correcta === j}
                      onChange={() => cambiarPregunta(i, () => ({ correcta: j }))}
                      aria-label={`${x.correcta}: ${x.opcion.replace('{n}', j + 1)}`}
                      title={x.correcta}
                    />
                    <input
                      className={'field min-h-11 flex-1 bg-white ' + (p.correcta === j ? 'border-good' : '')}
                      placeholder={x.opcion.replace('{n}', j + 1)}
                      aria-label={x.opcion.replace('{n}', j + 1)}
                      value={o}
                      maxLength={300}
                      onChange={(e) => cambiarPregunta(i, (q) => ({ opciones: q.opciones.map((v, k) => (k === j ? e.target.value : v)) }))}
                    />
                    {p.opciones.length > 2 && (
                      <button
                        type="button"
                        aria-label={`${x.quitarOpcion} ${j + 1}`}
                        onClick={() =>
                          cambiarPregunta(i, (q) => ({
                            opciones: q.opciones.filter((_, k) => k !== j),
                            correcta: q.correcta === j ? 0 : q.correcta > j ? q.correcta - 1 : q.correcta,
                          }))
                        }
                        className="flex size-9 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-white hover:text-ink"
                      >
                        <HugeiconsIcon icon={Delete02Icon} size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {p.opciones.length < 6 && (
                <button
                  type="button"
                  onClick={() => cambiarPregunta(i, (q) => ({ opciones: [...q.opciones, ''] }))}
                  className="flex min-h-9 cursor-pointer items-center gap-1.5 self-start border-0 bg-transparent p-0 text-[13px] font-semibold text-ink"
                >
                  <HugeiconsIcon icon={Add01Icon} size={14} aria-hidden="true" />
                  {x.agregarOpcion}
                </button>
              )}
            </div>
          ))}
          <Button variant="outline" size="md" className="self-start" onClick={() => setF((v) => ({ ...v, preguntas: [...v.preguntas, preguntaVacia()] }))}>
            <HugeiconsIcon icon={Add01Icon} size={16} aria-hidden="true" />
            {x.agregarPregunta}
          </Button>
        </fieldset>

        {(mensajes.length > 0 || falloGuardar) && (
          <ul role="alert" className="m-0 flex list-none flex-col gap-1 rounded-[14px] bg-clay-bg px-4 py-3 text-sm text-clay-ink">
            {mensajes.map((m) => (
              <li key={m}>{m}</li>
            ))}
            {falloGuardar && <li>{t('cur.errorGuardar')}</li>}
          </ul>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="gold" size="lg" disabled={guardando}>
            {guardando ? t('cur.guardando') : t('cur.guardar')}
          </Button>
          <Button variant="outline" size="lg" onClick={onCerrar}>
            {t('cur.cancelar')}
          </Button>
        </div>
      </form>
    </Dialogo>
  );
}
