import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { CalendarCheck, FileCheck2, FlaskConical, MapPin, Minus, Package, Plus, ShieldCheck, Ship, X } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { ENTREGAS } from '../../config/cafeVerde';
import { classes } from '../ui/Button';
import { ArrowRight } from '../ui/Icons';
import { puntajeTexto, usd } from './TarjetaLote';

// «Tu pedido»: en vez de pedir cotización, el cliente ve el precio del café al instante (sacos × libras × precio),
// elige dónde lo quiere recibir y entiende qué completa el precio final. «Agendar para reservar este lote» lleva a la agenda
// con lote, sacos y entrega ya elegidos. Panel lateral en escritorio; hoja que sube desde abajo en celular.

const EASE = [0.22, 1, 0.36, 1];
const ICONOS_VARIABLES = [Ship, FileCheck2, FlaskConical, ShieldCheck, Package];
const num = (n, lang, dec = 0) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO', { maximumFractionDigits: dec }).format(n);

function useEscritorio() {
  const consulta = '(min-width: 768px)';
  const [si, setSi] = useState(() => typeof window !== 'undefined' && window.matchMedia(consulta).matches);
  useEffect(() => {
    const mq = window.matchMedia(consulta);
    const cambio = () => setSi(mq.matches);
    mq.addEventListener('change', cambio);
    return () => mq.removeEventListener('change', cambio);
  }, []);
  return si;
}

function Contenido({ lote, onCerrar, onReservar }) {
  const { t, lang } = useI18n();
  const p = t('cafe.pedido');
  const [sacos, setSacos] = useState(1);
  const [entrega, setEntrega] = useState('nose');
  const cerrarRef = useRef(null);
  const cambiar = (v) => setSacos(Math.min(Math.max(1, v), lote.sacos));
  const rapidos = [...new Set([1, 5, 10].filter((n) => n < lote.sacos))];
  const libras = sacos * lote.lbsSaco;

  useEffect(() => {
    cerrarRef.current?.focus();
  }, []);

  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 md:px-7 md:py-5">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[11px] font-bold tracking-[0.12em] text-clay uppercase">
            {p.titulo} · {t(`cafe.procesos.${lote.proceso}`)} · {puntajeTexto(lote, lang)}
          </span>
          <h2 id="panel-pedido-titulo" className="m-0 font-serif text-[22px] leading-[1.15] font-semibold md:text-[26px]">
            {lote.nombre}
          </h2>
          <span className="flex items-center gap-1.5 text-sm text-muted">
            <MapPin size={14} className="flex-none text-clay" aria-hidden="true" />
            {lote.origen}, Colombia
          </span>
        </div>
        <button ref={cerrarRef} type="button" onClick={onCerrar} aria-label={p.cerrar} className="grid size-11 flex-none cursor-pointer place-items-center rounded-full border-0 bg-mist text-ink transition-colors hover:bg-mist-2">
          <X size={18} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5 md:px-7 md:py-6">
        {/* 1. Precio al instante */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="m-0 text-sm font-semibold">{p.sacos}</h3>
            <span className="text-[13px] text-muted">{t('cafe.pedido.disponibles', { n: lote.sacos })}</span>
          </div>
          <div className="flex items-stretch gap-2">
            <button type="button" aria-label="−1" onClick={() => cambiar(sacos - 1)} disabled={sacos <= 1} className="grid size-12 flex-none cursor-pointer place-items-center rounded-xl border border-[#B8CFC0] bg-white text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40">
              <Minus size={16} />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={lote.sacos}
              value={sacos}
              aria-label={p.sacos}
              onChange={(e) => cambiar(Math.round(Number(e.target.value)) || 1)}
              className="h-12 w-full min-w-0 rounded-xl border border-[#B8CFC0] bg-white px-3 text-center text-[17px] font-semibold text-ink outline-none focus:border-2 focus:border-ink"
            />
            <button type="button" aria-label="+1" onClick={() => cambiar(sacos + 1)} disabled={sacos >= lote.sacos} className="grid size-12 flex-none cursor-pointer place-items-center rounded-xl border border-[#B8CFC0] bg-white text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40">
              <Plus size={16} />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[...rapidos, lote.sacos].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={sacos === n}
                onClick={() => setSacos(n)}
                className={
                  'min-h-9 cursor-pointer rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-200 ' +
                  (sacos === n ? 'border-[1.5px] border-ink bg-ink text-white' : 'border border-line bg-white text-ink hover:border-ink')
                }
              >
                {n === lote.sacos ? `${p.todo} (${n})` : n}
              </button>
            ))}
          </div>

          <div className="relative mt-1 overflow-hidden rounded-[22px_22px_22px_6px] bg-ink p-5 text-white">
            <span className="text-[13px] text-pale">{p.valor}</span>
            <motion.div key={sacos} initial={{ opacity: 0.4, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="font-serif text-[36px] leading-[1.1] font-semibold tracking-[-0.01em] md:text-[40px]">
              {usd(sacos * lote.precioSaco, lang)}
            </motion.div>
            <span className="text-[12.5px] text-sage">{p.valorNota}</span>
            <dl className="m-0 mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-[12.5px]">
              {[
                [p.porLb, usd(lote.precioLb, lang)],
                [p.libras, `${num(libras, lang, 2)} lb`],
                [p.porSaco, usd(lote.precioSaco, lang)],
              ].map(([k, v]) => (
                <div key={k} className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-pale">{k}</dt>
                  <dd className="m-0 text-[14px] font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 2. Dónde lo recibe */}
        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-sm font-semibold">{p.entrega}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {ENTREGAS.map((x) => {
              const e = t(`cafe.entregas.${x}`);
              const on = entrega === x;
              return (
                <button
                  key={x}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setEntrega(x)}
                  className={
                    'flex min-h-14 cursor-pointer flex-col items-start gap-0.5 rounded-xl px-3.5 py-2.5 text-left transition-colors duration-200 ' +
                    (on ? 'border-[1.5px] border-ink bg-ink text-white' : 'border border-[#B8CFC0] bg-white text-ink hover:border-ink')
                  }
                >
                  <span className="text-sm font-semibold">{e.t}</span>
                  <span className={'text-[12px] leading-[1.35] ' + (on ? 'text-pale' : 'text-muted')}>{e.d}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Qué completa el precio final */}
        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-sm font-semibold">{p.completa}</h3>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {p.variables.map((v, i) => {
              const Icono = ICONOS_VARIABLES[i];
              return (
                <motion.li
                  key={v.t}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: EASE, delay: 0.15 + i * 0.05 }}
                  className="flex gap-3 rounded-2xl bg-mist p-3.5"
                >
                  <span className="grid size-9 flex-none place-items-center rounded-[0_16px_0_16px] bg-white text-clay">
                    <Icono size={17} aria-hidden="true" />
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold">{v.t}</span>
                    <span className="text-[13px] leading-[1.45] text-muted">{v.d}</span>
                  </span>
                </motion.li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="flex flex-col gap-2 border-t border-line bg-white px-5 py-4 md:px-7">
        <button type="button" onClick={() => onReservar({ lote, sacos, entrega })} className={classes({ variant: 'gold', size: 'lg', lift: true, className: 'w-full' })}>
          <CalendarCheck size={18} aria-hidden="true" />
          {p.reservar}
          <ArrowRight />
        </button>
        <p className="m-0 text-center text-[12.5px] text-muted">{p.reservarNota}</p>
        <button type="button" onClick={onCerrar} className="min-h-10 cursor-pointer border-0 bg-transparent text-sm font-semibold text-ink underline">
          {p.seguir}
        </button>
      </div>
    </>
  );
}

export default function PanelPedido({ lote, onCerrar, onReservar }) {
  const escritorio = useEscritorio();
  const abierto = !!lote;

  // Esc cierra; el fondo no se desplaza mientras el panel está abierto
  useEffect(() => {
    if (!abierto) return undefined;
    const tecla = (e) => e.key === 'Escape' && onCerrar();
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', tecla);
    return () => {
      document.body.style.overflow = previo;
      window.removeEventListener('keydown', tecla);
    };
  }, [abierto, onCerrar]);

  // Al generar el HTML de la página (scripts/prerender.mjs) no hay document donde montar el panel
  if (typeof document === 'undefined') return null;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {abierto && (
          <div className="fixed inset-0 z-[80]">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onCerrar} className="absolute inset-0 bg-[rgba(9,28,29,0.55)] backdrop-blur-[2px]" />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="panel-pedido-titulo"
              initial={escritorio ? { x: '100%' } : { y: '100%' }}
              animate={escritorio ? { x: 0 } : { y: 0 }}
              exit={escritorio ? { x: '100%' } : { y: '100%' }}
              transition={{ duration: 0.42, ease: EASE }}
              className={
                'absolute flex flex-col overflow-hidden bg-white text-ink shadow-[0_30px_80px_rgba(0,0,0,.3)] ' +
                (escritorio ? 'top-0 right-0 h-full w-[min(500px,100%)] rounded-l-[32px]' : 'inset-x-0 bottom-0 max-h-[92dvh] rounded-t-[28px]')
              }
            >
              {!escritorio && <span aria-hidden="true" className="mx-auto mt-2.5 h-1.5 w-11 flex-none rounded-full bg-line" />}
              <Contenido key={lote.id} lote={lote} onCerrar={onCerrar} onReservar={onReservar} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}
