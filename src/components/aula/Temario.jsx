import { NavLink } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkCircle02Icon, LockIcon, PlayCircleIcon, Quiz01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';

export const rutaPaso = (p) => (p.tipo === 'leccion' ? `/aula/leccion/${p.id}` : `/aula/test/${p.id}`);

function Icono({ paso }) {
  if (paso.bloqueado) return <HugeiconsIcon icon={LockIcon} size={18} className="text-off" aria-hidden="true" />;
  if (paso.hecho) return <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} className="text-good" aria-hidden="true" />;
  return <HugeiconsIcon icon={paso.tipo === 'test' ? Quiz01Icon : PlayCircleIcon} size={18} className="text-ink-4" aria-hidden="true" />;
}

/** Lista de lecciones y tests en orden, con su estado. compacta: para la columna lateral. */
export default function Temario({ pasos, mejores, compacta = false }) {
  const { t } = useI18n();
  return (
    <ol className="m-0 flex list-none flex-col gap-1 p-0">
      {pasos.map((p) => {
        const etiqueta = p.tipo === 'leccion' ? t('aula.leccion', { n: p.numero }) : t('aula.test');
        const estado = p.bloqueado ? t('aula.bloqueado') : p.hecho ? (p.tipo === 'test' ? t('aula.aprobado') : t('aula.visto')) : null;
        const contenido = (
          <>
            <span className="mt-0.5 flex-none">
              <Icono paso={p} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">
                {etiqueta}
                {p.tipo === 'leccion' && p.dato.duracion_min ? ` · ${t('aula.min', { n: p.dato.duracion_min })}` : ''}
                {p.tipo === 'test' && mejores[p.id] ? ` · ${mejores[p.id].puntaje}%` : ''}
              </span>
              <span className={'leading-[1.35] ' + (compacta ? 'text-sm' : 'text-[15px] font-medium')}>{p.dato.titulo}</span>
              {estado && <span className="sr-only">({estado})</span>}
            </span>
          </>
        );
        const base = 'flex items-start gap-3 rounded-xl px-3 py-2.5 no-underline ' + (p.tipo === 'test' ? 'ml-4 ' : '');
        return (
          <li key={p.id}>
            {p.bloqueado ? (
              <span className={base + 'cursor-not-allowed opacity-60'} title={t('aula.bloqueado')}>
                {contenido}
              </span>
            ) : (
              <NavLink
                to={rutaPaso(p)}
                className={({ isActive }) => base + (isActive ? 'bg-white font-semibold shadow-[0_0_0_1.5px_var(--color-ink)]' : 'hover:bg-white')}
              >
                {contenido}
              </NavLink>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Barra de avance del curso */
export function BarraAvance({ valor, etiqueta }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold">{etiqueta}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100} aria-label={etiqueta}>
        <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${valor}%` }} />
      </div>
    </div>
  );
}

/** Columna lateral con el temario (en pantallas grandes) para las páginas de lección y test. */
export function ConTemario({ ctx, children }) {
  const { t } = useI18n();
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-8">{children}</div>
      <aside className="flex flex-col gap-4 self-start rounded-2xl bg-mist-2 p-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-48px)] lg:overflow-y-auto">
        <BarraAvance valor={ctx.avance} etiqueta={t('aula.inicio.avance', { n: ctx.avance })} />
        <h2 className="m-0 px-3 text-[13px] font-semibold tracking-[0.1em] text-muted uppercase">{t('aula.temario')}</h2>
        <Temario pasos={ctx.pasos} mejores={ctx.mejores} compacta />
      </aside>
    </div>
  );
}
