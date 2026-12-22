import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { diaReservable, esFestivo, hoyBogota, proximoDiaHabil, ultimoDiaReservable, ymdDe } from '../../config/agenda';

// Calendario de mes para la agenda: semanas de lunes a domingo, solo se pueden elegir días hábiles sin festivos
// dentro de la ventana de reserva (config/agenda.js). Flechas del teclado para moverse entre días; el cambio de
// mes entra con un deslizamiento corto en la dirección de la flecha.

const locale = (lang) => (lang === 'en' ? 'en-US' : 'es-CO');
const mediodia = (y, m, d) => new Date(y, m, d, 12);
const mismoDia = (a, b) => a && b && ymdDe(a) === ymdDe(b);

function semanasDelMes(anio, mes) {
  const primero = mediodia(anio, mes, 1);
  const desfase = (primero.getDay() + 6) % 7; // lunes = 0
  const total = new Date(anio, mes + 1, 0).getDate();
  const celdas = [...Array(desfase).fill(null), ...Array.from({ length: total }, (_, i) => mediodia(anio, mes, i + 1))];
  while (celdas.length % 7) celdas.push(null);
  return Array.from({ length: celdas.length / 7 }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
}

/** rango { hoy, desde, hasta }: opcional; permite cualquier día entre esas fechas (cohortes) en vez de los días reservables. */
export default function CalendarioAgenda({ valor, onCambio, lang, textos, rango }) {
  const hoyAgenda = useMemo(() => hoyBogota(), []);
  const primeroAgenda = useMemo(() => proximoDiaHabil(), []);
  const ultimoAgenda = useMemo(() => ultimoDiaReservable(), []);
  const hoy = rango?.hoy ?? hoyAgenda;
  const primero = rango?.desde ?? primeroAgenda;
  const ultimo = rango?.hasta ?? ultimoAgenda;
  const elegible = (d) => (rango ? d >= primero && d <= ultimo : diaReservable(d));
  const [vista, setVista] = useState(() => ({ anio: (valor || primero).getFullYear(), mes: (valor || primero).getMonth() }));
  const [dir, setDir] = useState(0);
  const rejilla = useRef(null);

  const semanas = semanasDelMes(vista.anio, vista.mes);
  const titulo = new Intl.DateTimeFormat(locale(lang), { month: 'long', year: 'numeric' }).format(mediodia(vista.anio, vista.mes, 1));
  const diasSemana = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale(lang), { weekday: 'short' }).format(mediodia(2026, 0, 5 + i)).replace('.', ''));
  const nombreLargo = (d) => new Intl.DateTimeFormat(locale(lang), { weekday: 'long', day: 'numeric', month: 'long' }).format(d);

  const indice = vista.anio * 12 + vista.mes;
  const hayAnterior = indice > primero.getFullYear() * 12 + primero.getMonth();
  const haySiguiente = indice < ultimo.getFullYear() * 12 + ultimo.getMonth();
  const mover = (paso) => {
    setDir(paso);
    setVista(({ anio, mes }) => {
      const m = mes + paso;
      return { anio: anio + Math.floor(m / 12), mes: ((m % 12) + 12) % 12 };
    });
  };

  // Día que recibe el foco con Tab: el elegido si está en este mes; si no, el primero reservable del mes
  const diasMes = semanas.flat().filter(Boolean);
  const enfocable = diasMes.find((d) => mismoDia(d, valor) && elegible(d)) || diasMes.find((d) => elegible(d));

  const teclado = (e, d) => {
    const pasos = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!pasos) return;
    e.preventDefault();
    const x = new Date(d);
    // Avanza en la dirección pedida hasta un día reservable (máximo 2 semanas)
    for (let i = 0; i < 14; i++) {
      x.setDate(x.getDate() + pasos);
      if (x < primero || x > ultimo) return;
      if (elegible(x)) break;
    }
    if (!elegible(x)) return;
    onCambio(new Date(x));
    if (x.getMonth() !== vista.mes) mover(x > d ? 1 : -1);
    requestAnimationFrame(() => requestAnimationFrame(() => rejilla.current?.querySelector(`[data-dia="${ymdDe(x)}"]`)?.focus()));
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => mover(-1)} disabled={!hayAnterior} aria-label={textos.mesAnterior} className="grid size-10 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent">
          <ChevronLeft size={18} />
        </button>
        <span aria-live="polite" className="font-serif text-[18px] font-semibold first-letter:uppercase">
          {titulo}
        </span>
        <button type="button" onClick={() => mover(1)} disabled={!haySiguiente} aria-label={textos.mesSiguiente} className="grid size-10 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-[11px] font-semibold tracking-[0.06em] text-muted uppercase" aria-hidden="true">
        {diasSemana.map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>

      <div className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={indice}
            ref={rejilla}
            custom={dir}
            variants={{ entra: (d) => ({ opacity: 0, x: d * 18 }), quieto: { opacity: 1, x: 0 }, sale: (d) => ({ opacity: 0, x: d * -18 }) }}
            initial="entra"
            animate="quieto"
            exit="sale"
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            role="group"
            aria-label={titulo}
            className="flex flex-col gap-1"
          >
            {semanas.map((semana, i) => (
              <div key={i} className="grid grid-cols-7 gap-1">
                {semana.map((d, j) => {
                  if (!d) return <span key={j} />;
                  const libre = elegible(d);
                  const elegido = mismoDia(d, valor);
                  const esHoy = mismoDia(d, hoy);
                  const festivo = esFestivo(d);
                  return (
                    <button
                      key={j}
                      type="button"
                      data-dia={ymdDe(d)}
                      disabled={!libre}
                      tabIndex={mismoDia(d, enfocable) ? 0 : -1}
                      aria-pressed={elegido}
                      aria-label={nombreLargo(d) + (festivo ? ` · ${textos.festivo}` : '')}
                      title={festivo ? textos.festivo : undefined}
                      onClick={() => onCambio(d)}
                      onKeyDown={(e) => teclado(e, d)}
                      className={
                        'relative mx-auto grid aspect-square w-full max-w-11 cursor-pointer place-items-center rounded-full border-0 text-[14px] transition-[background-color,color,transform] duration-200 ' +
                        (elegido
                          ? 'scale-105 bg-ink font-semibold text-white shadow-[0_8px_18px_rgba(18,54,56,.28)]'
                          : libre
                            ? 'bg-mist font-semibold text-ink hover:bg-sage/70'
                            : 'cursor-default bg-transparent font-normal text-[#A9B9B6]' + (festivo ? ' line-through decoration-clay/50' : ''))
                      }
                    >
                      {d.getDate()}
                      {esHoy && <span aria-hidden="true" className={'absolute bottom-1 size-1 rounded-full ' + (elegido ? 'bg-gold' : 'bg-clay')} />}
                    </button>
                  );
                })}
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {!rango && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[12px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-mist ring-1 ring-sage" />
          {textos.disponible}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-clay" />
          {textos.hoy}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="text-[#A9B9B6] line-through decoration-clay/50">8</span>
          {textos.festivo}
        </span>
      </div>}
    </div>
    </MotionConfig>
  );
}
