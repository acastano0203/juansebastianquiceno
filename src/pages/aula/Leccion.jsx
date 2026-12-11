import { useState } from 'react';
import ApuntesLeccion from '../../components/aula/Apuntes';
import { Navigate, useOutletContext, useParams } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, ArrowRight01Icon, CheckmarkCircle02Icon, Comment01Icon, Download04Icon, File02Icon, FileAttachmentIcon, Link01Icon, LockIcon, Notebook01Icon, TextAlignLeftIcon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { Button, ButtonLink, classes } from '../../components/ui/Button';
import ReproductorVimeo from '../../components/aula/ReproductorVimeo';
import Comentarios from '../../components/aula/Comentarios';
import { ConTemario, rutaPaso } from '../../components/aula/Temario';
import { enlaceMaterial } from '../../services/aula';

const peso = (b) => (!b ? '' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

/** Paso bloqueado: lleva al test obligatorio que falta aprobar. */
export function Bloqueado({ pasos, indice }) {
  const { t } = useI18n();
  const test = pasos
    .slice(0, indice)
    .reverse()
    .find((p) => p.tipo === 'test' && p.dato.obligatorio && !p.hecho);
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl bg-white p-6">
      <HugeiconsIcon icon={LockIcon} size={28} aria-hidden="true" />
      <h1 className="m-0 font-serif text-[26px] font-semibold">{t('aula.bloqueadaTitulo')}</h1>
      <p className="m-0 text-[15px] text-muted">{t('aula.bloqueadaTexto')}</p>
      {test && (
        <ButtonLink to={rutaPaso(test)} variant="gold" size="md">
          {t('aula.irAlTest')}: {test.dato.titulo}
        </ButtonLink>
      )}
    </div>
  );
}

/** Anterior / siguiente en el orden del curso. */
export function Navegacion({ pasos, indice }) {
  const { t } = useI18n();
  const ant = pasos[indice - 1];
  const sig = pasos[indice + 1];
  return (
    <nav className="flex flex-wrap justify-between gap-3" aria-label={t('aula.temario')}>
      {ant ? (
        <ButtonLink to={rutaPaso(ant)} variant="outline" size="md">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={18} aria-hidden="true" />
          {t('aula.anterior')}
        </ButtonLink>
      ) : (
        <span />
      )}
      {sig && !sig.bloqueado && (
        <ButtonLink to={rutaPaso(sig)} variant="ink" size="md">
          {t('aula.siguiente')}
          <HugeiconsIcon icon={ArrowRight01Icon} size={18} aria-hidden="true" />
        </ButtonLink>
      )}
    </nav>
  );
}

function Materiales({ items }) {
  const { t } = useI18n();
  const x = t('aula.materiales');
  const [error, setError] = useState(false);
  const descargar = async (m) => {
    setError(false);
    try {
      window.location.assign(await enlaceMaterial(m.ruta));
    } catch {
      setError(true);
    }
  };
  if (!items.length) return <p className="m-0 text-[15px] text-muted">{x.vacio}</p>;
  return (
    <div className="flex flex-col gap-3">
      <ul className="m-0 flex list-none flex-col divide-y divide-line-2 p-0">
        {items.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span className="flex min-w-0 items-center gap-3">
              <HugeiconsIcon icon={m.tipo === 'enlace' ? Link01Icon : File02Icon} size={20} className="flex-none text-ink-4" aria-hidden="true" />
              <span className="min-w-0 break-words">
                {m.titulo}
                {m.tamano ? <span className="ml-2 text-[13px] text-muted">{peso(m.tamano)}</span> : null}
              </span>
            </span>
            {m.tipo === 'enlace' ? (
              <a href={m.url} target="_blank" rel="noopener noreferrer" className={classes({ variant: 'outline', size: 'sm' })}>
                <HugeiconsIcon icon={Link01Icon} size={14} aria-hidden="true" />
                {x.abrir}
              </a>
            ) : (
              <Button variant="outline" size="sm" onClick={() => descargar(m)}>
                <HugeiconsIcon icon={Download04Icon} size={14} aria-hidden="true" />
                {x.descargar}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="m-0 text-sm text-clay-ink">
          {x.error}
        </p>
      )}
    </div>
  );
}

/** Pestañas accesibles bajo el video (flechas izquierda/derecha para moverse entre ellas). */
function Pestanas({ items, activa, onCambiar }) {
  const mover = (e, i) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const sig = items[(i + d + items.length) % items.length];
    onCambiar(sig.id);
    document.getElementById(`tab-${sig.id}`)?.focus();
  };
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line px-2 md:px-4">
      {items.map((it, i) => {
        const sel = it.id === activa;
        return (
          <button
            key={it.id}
            id={`tab-${it.id}`}
            type="button"
            role="tab"
            aria-selected={sel}
            aria-controls={`panel-${it.id}`}
            tabIndex={sel ? 0 : -1}
            onClick={() => onCambiar(it.id)}
            onKeyDown={(e) => mover(e, i)}
            className={
              '-mb-px flex min-h-12 flex-none cursor-pointer items-center gap-2 border-0 border-b-[3px] bg-transparent px-3 text-sm whitespace-nowrap transition-colors md:px-4 ' +
              (sel ? 'border-gold font-semibold text-ink' : 'border-transparent text-muted hover:text-ink')
            }
          >
            <HugeiconsIcon icon={it.icono} size={18} aria-hidden="true" />
            {it.texto}
            {it.n > 0 && <span className={'rounded-full px-2 py-0.5 text-[11px] font-semibold ' + (sel ? 'bg-ink text-white' : 'bg-mist-3 text-ink')}>{it.n}</span>}
          </button>
        );
      })}
    </div>
  );
}

export default function Leccion() {
  const { id } = useParams();
  const { t } = useI18n();
  const ctx = useOutletContext();
  // La pestaña se conserva al pasar de una lección a otra (quien toma apuntes sigue en "Mis apuntes")
  const [pestana, setPestana] = useState(null);
  const indice = ctx.pasos.findIndex((p) => p.id === id && p.tipo === 'leccion');
  if (indice < 0) return <Navigate to="/aula" replace />;
  const paso = ctx.pasos[indice];
  const l = paso.dato;
  const materiales = ctx.materiales.filter((m) => m.leccion_id === l.id);
  const nApuntes = ctx.apuntes.filter((a) => a.leccion_id === l.id).length;
  const totalLecciones = ctx.pasos.filter((p) => p.tipo === 'leccion').length;

  const pestanas = [
    l.descripcion && { id: 'resumen', icono: TextAlignLeftIcon, texto: t('aula.tabs.resumen') },
    { id: 'apuntes', icono: Notebook01Icon, texto: t('aula.tabs.apuntes'), n: nApuntes },
    { id: 'material', icono: FileAttachmentIcon, texto: t('aula.tabs.material'), n: materiales.length },
    { id: 'comentarios', icono: Comment01Icon, texto: t('aula.tabs.comentarios') },
  ].filter(Boolean);
  const activa = pestanas.some((p) => p.id === pestana) ? pestana : pestanas[0].id;

  return (
    <ConTemario ctx={ctx}>
      {paso.bloqueado ? (
        <Bloqueado pasos={ctx.pasos} indice={indice} />
      ) : (
        <>
          <ReproductorVimeo
            enlace={l.vimeo_url}
            titulo={t('aula.videoTitulo', { titulo: l.titulo })}
            sinVideo={t('aula.sinVideo')}
            onTerminado={() => !paso.hecho && ctx.marcarVista(l.id, true)}
          />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-[13px] font-semibold tracking-[0.1em] text-clay uppercase">
                {t('aula.leccionDe', { n: paso.numero, total: totalLecciones })}
                {l.duracion_min ? ` · ${t('aula.min', { n: l.duracion_min })}` : ''}
              </span>
              <h1 className="m-0 font-serif text-[28px] leading-[1.15] font-semibold md:text-[34px]">{l.titulo}</h1>
            </div>
            {paso.hecho ? (
              <button
                type="button"
                onClick={() => ctx.marcarVista(l.id, false)}
                title={t('aula.desmarcar')}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-0 bg-[#DDF1E2] px-4 text-sm font-semibold text-good"
              >
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} aria-hidden="true" />
                {t('aula.vista')}
              </button>
            ) : (
              <Button variant="gold" size="md" onClick={() => ctx.marcarVista(l.id, true)}>
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} aria-hidden="true" />
                {t('aula.marcarVista')}
              </Button>
            )}
          </div>

          <section className="overflow-hidden rounded-2xl bg-white">
            <Pestanas items={pestanas} activa={activa} onCambiar={setPestana} />
            <div role="tabpanel" id={`panel-${activa}`} aria-labelledby={`tab-${activa}`} className="p-5 md:p-6">
              {activa === 'resumen' && <p className="m-0 text-[15px] leading-[1.75] whitespace-pre-line text-ink-3 md:text-base">{l.descripcion}</p>}
              {activa === 'apuntes' && <ApuntesLeccion ctx={ctx} paso={paso} />}
              {activa === 'material' && <Materiales items={materiales} />}
              {activa === 'comentarios' && <Comentarios leccionId={l.id} alumno={ctx.alumno} embebido />}
            </div>
          </section>

          <Navegacion pasos={ctx.pasos} indice={indice} />
        </>
      )}
    </ConTemario>
  );
}
