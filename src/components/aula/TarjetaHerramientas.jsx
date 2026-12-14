import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  Calculator01Icon,
  ContainerTruckIcon,
  Maximize01Icon,
  Pdf01Icon,
  SquareLock02Icon,
  WeightScaleIcon,
} from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { estadoHerramientas } from '../../lib/herramientas';
import { fechaLarga } from './AccesoHerramientas';
import DemoCubicaje from './DemoCubicaje';

const ICONOS_BENEFICIO = [Maximize01Icon, WeightScaleIcon, Pdf01Icon];

// Inicio del aula: las herramientas incluidas con el curso. El Cubicaje va destacado (qué hace, para qué
// sirve y una animación de un contenedor cargándose) y el Simulador debajo, en una tarjeta más sencilla.
// Arriba, cuántos días de acceso le quedan al alumno.
export default function TarjetaHerramientas({ alumno }) {
  const { t, lang } = useI18n();
  const h = t('aula.herramientas');
  const cd = h.cubicajeDestacado;
  const e = estadoHerramientas(alumno);
  const estado = e.equipo
    ? h.equipo
    : !e.hasta
      ? null
      : e.acceso
        ? `${e.dias === 1 ? h.quedaUno : t('aula.herramientas.quedan', { n: e.dias })} · ${t('aula.herramientas.hasta', { fecha: fechaLarga(e.hasta, lang) })}`
        : h.vencidoT;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-bold tracking-[0.12em] text-clay uppercase">{h.eyebrow}</span>
          <h2 className="m-0 font-serif text-[24px] leading-[1.15] font-semibold md:text-[28px]">{h.titulo}</h2>
        </div>
        {estado && (
          <span className={'rounded-full px-3 py-1.5 text-[12.5px] font-semibold ' + (e.acceso ? 'bg-mist-3 text-ink' : 'bg-clay text-white')}>{estado}</span>
        )}
      </div>

      {/* Cubicaje destacado */}
      <article className="relative overflow-hidden rounded-[28px_28px_28px_6px] bg-ink text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-ink-3/60 blur-3xl" aria-hidden="true" />
        <div className="relative grid gap-8 p-6 md:p-9 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 self-start rounded-full bg-gold/15 px-3 py-1 text-[11.5px] font-bold tracking-[0.1em] text-gold uppercase">
                <HugeiconsIcon icon={ContainerTruckIcon} size={15} aria-hidden="true" />
                {cd.eyebrow}
              </span>
              <h3 className="m-0 font-serif text-[26px] leading-[1.12] font-semibold md:text-[32px]">{cd.titulo}</h3>
              <p className="m-0 text-[15px] leading-[1.6] text-pale">{cd.texto}</p>
            </div>

            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {cd.beneficios.map((b, i) => (
                <li key={b.t} className="flex gap-3">
                  <span className="grid size-9 flex-none place-items-center rounded-xl bg-white/[0.08] text-gold">
                    <HugeiconsIcon icon={ICONOS_BENEFICIO[i]} size={18} aria-hidden="true" />
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[14.5px] font-semibold">{b.t}</span>
                    <span className="text-[13.5px] leading-[1.5] text-pale">{b.d}</span>
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
              <Link
                to="/aula/cubicaje"
                className="group cta-lift inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 text-[15px] font-semibold text-ink no-underline"
              >
                <HugeiconsIcon icon={e.acceso ? ContainerTruckIcon : SquareLock02Icon} size={18} aria-hidden="true" />
                {cd.cta}
                <HugeiconsIcon icon={ArrowRight01Icon} size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <ol className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[12.5px] text-faint">
                {cd.pasos.map((paso, i) => (
                  <li key={paso} className="flex items-center gap-1.5">
                    <span className="grid size-5 place-items-center rounded-full border border-white/20 text-[11px] font-semibold text-sage">{i + 1}</span>
                    {paso}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <DemoCubicaje
            etiquetaContenedor={cd.demoContenedor}
            etiquetaOcupacion={cd.demoOcupacion}
            etiquetaCajas={(n) => t('aula.herramientas.cubicajeDestacado.demoCajas', { n })}
          />
        </div>
      </article>

      {/* Simulador */}
      <Link
        to="/aula/simulador"
        className="group flex items-center gap-4 rounded-2xl bg-white p-4 text-ink no-underline transition-shadow hover:shadow-[0_0_0_1.5px_var(--color-ink)] md:p-5"
      >
        <span className="grid size-12 flex-none place-items-center rounded-[0_20px_0_20px] bg-ink text-gold">
          <HugeiconsIcon icon={e.acceso ? Calculator01Icon : SquareLock02Icon} size={22} aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[11px] font-bold tracking-[0.1em] text-muted uppercase">{h.tambien}</span>
          <span className="text-[16px] font-semibold">{h.simulador.t}</span>
          <span className="text-[13.5px] leading-[1.45] text-muted">{h.simulador.d}</span>
        </span>
        <span className="hidden items-center gap-1 text-[14px] font-semibold sm:flex">
          {h.abrir}
          <HugeiconsIcon icon={ArrowRight01Icon} size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
        <HugeiconsIcon icon={ArrowRight01Icon} size={18} className="flex-none sm:hidden" aria-hidden="true" />
      </Link>
    </section>
  );
}
