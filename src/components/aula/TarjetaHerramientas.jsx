import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Calculator01Icon, ContainerTruckIcon, SquareLock02Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { estadoHerramientas } from '../../lib/herramientas';
import { fechaLarga } from './AccesoHerramientas';

// Inicio del aula: las herramientas incluidas con el curso y cuántos días de acceso le quedan al alumno
export default function TarjetaHerramientas({ alumno }) {
  const { t, lang } = useI18n();
  const h = t('aula.herramientas');
  const e = estadoHerramientas(alumno);
  const estado = e.equipo
    ? h.equipo
    : !e.hasta
      ? null
      : e.acceso
        ? `${e.dias === 1 ? h.quedaUno : t('aula.herramientas.quedan', { n: e.dias })} · ${t('aula.herramientas.hasta', { fecha: fechaLarga(e.hasta, lang) })}`
        : h.vencidoT;
  const herramientas = [
    { to: '/aula/simulador', icono: Calculator01Icon, ...h.simulador },
    { to: '/aula/cubicaje', icono: ContainerTruckIcon, ...h.cubicaje },
  ];

  return (
    <section className="flex flex-col gap-4 rounded-[28px_28px_28px_6px] bg-ink p-6 text-white md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold tracking-[0.12em] text-gold uppercase">{h.eyebrow}</span>
          <h2 className="m-0 font-serif text-[24px] leading-[1.15] font-semibold md:text-[28px]">{h.titulo}</h2>
          <p className="m-0 max-w-[520px] text-sm leading-[1.55] text-pale">{h.texto}</p>
        </div>
        {estado && (
          <span className={'rounded-full px-3 py-1.5 text-[12.5px] font-semibold ' + (e.acceso ? 'bg-white/10 text-sage' : 'bg-clay text-white')}>{estado}</span>
        )}
      </div>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        {herramientas.map((x) => (
          <li key={x.to}>
            <Link to={x.to} className="group flex h-full items-center gap-4 rounded-2xl bg-white/[0.06] p-4 text-white no-underline transition-colors hover:bg-white/[0.12]">
              <span className="grid size-11 flex-none place-items-center rounded-[0_20px_0_20px] bg-gold text-ink">
                <HugeiconsIcon icon={e.acceso ? x.icono : SquareLock02Icon} size={20} aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold">{x.t}</span>
                <span className="text-[13px] leading-[1.4] text-pale">{x.d}</span>
              </span>
              <HugeiconsIcon icon={ArrowRight01Icon} size={18} className="flex-none text-gold transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
