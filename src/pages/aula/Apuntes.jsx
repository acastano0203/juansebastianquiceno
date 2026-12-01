import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Notebook01Icon, PlayCircleIcon, Search01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { ButtonLink } from '../../components/ui/Button';
import { Apunte, BotonExportar, useExportarApuntes } from '../../components/aula/Apuntes';
import { rutaPaso } from '../../components/aula/Temario';
import { apuntesPorLeccion, pasoSiguiente } from '../../lib/curso';

// Cuaderno del alumno: todos sus apuntes ordenados por lección, con búsqueda y exportación a PDF.
export default function Apuntes() {
  const { t } = useI18n();
  const x = t('aula.apuntes');
  const ctx = useOutletContext();
  const [busqueda, setBusqueda] = useState('');
  const { exportar, estado } = useExportarApuntes(ctx);

  const todos = apuntesPorLeccion(ctx.pasos, ctx.apuntes);
  const grupos = busqueda.trim() ? apuntesPorLeccion(ctx.pasos, ctx.apuntes, busqueda) : todos;
  const total = ctx.apuntes.length;
  const siguiente = pasoSiguiente(ctx.pasos.filter((p) => p.tipo === 'leccion'));

  return (
    <div className="mx-auto flex max-w-[1080px] flex-col gap-8">
      <section className="flex flex-wrap items-end justify-between gap-5 rounded-[28px_28px_28px_6px] bg-ink p-6 text-white md:p-8">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="text-[12px] font-semibold tracking-[0.2em] text-gold uppercase">{x.eyebrow}</span>
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold md:text-[40px]">{x.titulo}</h1>
          <p className="m-0 text-[15px] text-sage">{total ? x.resumen.replace('{n}', total).replace('{l}', todos.length) : x.subVacio}</p>
        </div>
        {total > 0 && (
          <BotonExportar
            variant="gold"
            onClick={() => exportar(grupos, busqueda.trim() ? busqueda.trim() : '')}
            estado={estado}
            disabled={!grupos.length}
            texto={busqueda.trim() ? x.exportarFiltro : x.exportarTodo}
          />
        )}
      </section>

      {!ctx.apuntesDisponibles ? (
        <p className="m-0 rounded-2xl bg-white p-6 text-[15px] text-muted">{x.noDisponible}</p>
      ) : total === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-2xl bg-white p-6 md:p-8">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-mist-3 text-ink">
            <HugeiconsIcon icon={Notebook01Icon} size={28} aria-hidden="true" />
          </span>
          <h2 className="m-0 font-serif text-[24px] font-semibold">{x.vacioTitulo}</h2>
          <p className="m-0 max-w-[560px] text-[15px] leading-[1.65] text-muted">{x.vacioTexto}</p>
          {siguiente && (
            <ButtonLink to={rutaPaso(siguiente)} variant="ink" size="md">
              <HugeiconsIcon icon={PlayCircleIcon} size={18} aria-hidden="true" />
              {x.irLeccion}
            </ButtonLink>
          )}
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Índice: salta a la lección dentro del cuaderno */}
          <aside className="flex flex-col gap-4 self-start lg:sticky lg:top-6">
            <label className="relative flex items-center">
              <span className="sr-only">{x.buscar}</span>
              <HugeiconsIcon icon={Search01Icon} size={18} className="pointer-events-none absolute left-4 text-muted" aria-hidden="true" />
              <input type="search" className="field w-full pl-11" placeholder={x.buscar} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </label>
            <nav aria-label={x.indice} className="hidden flex-col gap-1 rounded-2xl bg-mist-2 p-2 lg:flex">
              <span className="px-3 pt-2 pb-1 text-[12px] font-semibold tracking-[0.1em] text-muted uppercase">{x.indice}</span>
              {todos.map((g) => (
                <a key={g.paso.id} href={`#apuntes-${g.paso.id}`} className="flex items-start justify-between gap-3 rounded-xl px-3 py-2 text-sm text-ink no-underline hover:bg-white">
                  <span className="min-w-0 leading-[1.35]">
                    <span className="block text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">{t('aula.leccion', { n: g.paso.numero })}</span>
                    {g.paso.dato.titulo}
                  </span>
                  <span className="mt-0.5 flex-none rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold">{g.apuntes.length}</span>
                </a>
              ))}
            </nav>
          </aside>

          <div className="flex min-w-0 flex-col gap-6" aria-live="polite">
            {grupos.length === 0 && <p className="m-0 rounded-2xl bg-white p-6 text-[15px] text-muted">{x.sinResultados.replace('{q}', busqueda.trim())}</p>}
            {grupos.map((g) => (
              <section key={g.paso.id} id={`apuntes-${g.paso.id}`} className="flex scroll-mt-6 flex-col gap-4 rounded-2xl bg-white p-5 md:p-6">
                <header className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-[12px] font-semibold tracking-[0.1em] text-clay uppercase">{t('aula.leccion', { n: g.paso.numero })}</span>
                    <h2 className="m-0 font-serif text-[22px] leading-[1.2] font-semibold">{g.paso.dato.titulo}</h2>
                  </div>
                  <Link to={rutaPaso(g.paso)} className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink">
                    {x.verLeccion}
                    <HugeiconsIcon icon={ArrowRight01Icon} size={16} aria-hidden="true" />
                  </Link>
                </header>
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {g.apuntes.map((a) => (
                    <Apunte key={a.id} a={a} ctx={ctx} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
