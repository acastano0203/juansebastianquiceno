import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarCheck, ChevronDown, ClipboardCheck, FlaskConical, Layers, Leaf, MapPin, ScanSearch, Ship, Truck } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import PaginaSeccion from '../../components/public/PaginaSeccion';
import TarjetaLote, { puntajeTexto } from '../../components/cafe/TarjetaLote';
import PanelPedido from '../../components/cafe/PanelPedido';
import { useAgendaCafe } from '../../components/cafe/useAgendaCafe';
import RootLines from '../../components/ui/RootLines';
import { classes } from '../../components/ui/Button';
import { ArrowRight } from '../../components/ui/Icons';
import { Animaciones, Aparecer, AparecerImagen, Elemento, Grupo } from '../../components/ui/Aparecer';
import { INVENTARIO_ACTUALIZADO, LOTES, PROCESOS } from '../../config/cafeVerde';

// Café verde: presentación simple del programa de exportación de café verde de Acceso Internacional.
// Inventario → cómo funciona → preguntas. No hay formulario propio: «Pedir cotización» lleva a la agenda del pie
// (#agendar-sesion) con el tema «Compra de café verde» y el lote ya elegidos (?tema=cafe&lote=<id>).

const EASE = [0.22, 1, 0.36, 1];
const eyebrow = 'text-[11px] font-medium tracking-[0.12em] text-clay uppercase md:text-[13px] md:tracking-[0.14em]';
const h2 = 'm-0 font-serif text-[30px] leading-[1.1] font-semibold tracking-[-0.015em] text-balance md:text-[40px]';

const irA = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

function Cabecera() {
  const { t, lang } = useI18n();
  const agendar = useAgendaCafe();
  const maximo = Math.max(...LOTES.map((l) => l.puntaje));
  const mejor = LOTES.find((l) => l.puntaje === maximo);
  const cifras = [
    { Icono: Layers, v: t('cafe.cifras.lotes.v', { n: LOTES.length }), d: t('cafe.cifras.lotes.t') },
    { Icono: FlaskConical, v: t('cafe.cifras.puntaje.v', { n: puntajeTexto(mejor, lang) }), d: t('cafe.cifras.puntaje.t') },
    { Icono: ScanSearch, v: t('cafe.cifras.origen.v'), d: t('cafe.cifras.origen.t') },
    { Icono: Ship, v: t('cafe.cifras.ruta.v'), d: t('cafe.cifras.ruta.t') },
  ];
  return (
    <section className="mx-auto grid max-w-[1240px] items-center gap-12 px-[22px] py-12 md:px-10 md:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <Grupo className="flex min-w-0 flex-col gap-5 md:gap-6">
        <Elemento as="span" className={eyebrow}>
          {t('cafe.eyebrow')}
        </Elemento>
        <Elemento as="h1" className="m-0 font-serif text-[34px] leading-[1.06] font-semibold tracking-[-0.015em] text-balance md:text-[52px]">
          {t('cafe.titulo1')}
          <em className="font-normal text-clay italic">{t('cafe.tituloEm')}</em>
          {t('cafe.titulo2')}
        </Elemento>
        <Elemento as="p" className="m-0 max-w-[600px] text-base leading-[1.6] text-muted md:text-[18px]">
          {t('cafe.intro')}
        </Elemento>
        <Elemento as="ul" className="m-0 flex list-none flex-wrap gap-2 p-0">
          {t('cafe.sellos').map((s) => (
            <li key={s} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-mist px-3 py-1.5 text-[13px] font-medium">
              <Leaf size={14} className="text-good" aria-hidden="true" />
              {s}
            </li>
          ))}
        </Elemento>
        <Elemento className="mt-1 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button type="button" onClick={() => irA('lotes')} className={classes({ variant: 'gold', size: 'lg', lift: true })}>
            {t('cafe.verLotes')}
            <ArrowRight />
          </button>
          <button type="button" onClick={() => agendar()} className={classes({ variant: 'outline-ink', size: 'lg' })}>
            {t('cafe.solicitar')}
          </button>
        </Elemento>
      </Grupo>

      <AparecerImagen retraso={0.15} className="relative">
        <div aria-hidden="true" className="absolute -top-6 -right-3 size-[260px] rounded-[0_140px_0_140px] bg-sage/45" />
        <div className="relative overflow-hidden rounded-[32px_32px_32px_6px] bg-ink p-6 text-white shadow-[0_30px_60px_rgba(4,20,21,.18)] md:p-8">
          <RootLines variant="small" opacity={0.22} className="-right-[80px] -bottom-12" />
          <Grupo as="dl" pausa={0.1} retraso={0.25} className="relative m-0 grid grid-cols-2 gap-3">
            {cifras.map(({ Icono, v, d }) => (
              <Elemento key={d} className="flex flex-col gap-2 rounded-[20px] border border-white/10 bg-white/[0.06] p-4 md:p-5">
                <Icono size={20} className="text-gold" aria-hidden="true" />
                <dt className="font-serif text-[22px] leading-[1.1] font-semibold md:text-[26px]">{v}</dt>
                <dd className="m-0 text-[13px] leading-[1.4] text-pale">{d}</dd>
              </Elemento>
            ))}
          </Grupo>
        </div>
      </AparecerImagen>
    </section>
  );
}

function Inventario({ onPedir, onProceso, filtro, setFiltro }) {
  const { t, lang } = useI18n();
  const visibles = filtro === 'todos' ? LOTES : LOTES.filter((l) => l.proceso === filtro);
  const fecha = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(INVENTARIO_ACTUALIZADO + 'T12:00:00'));
  const opciones = [['todos', t('cafe.inventario.todos'), LOTES.length], ...PROCESOS.map((p) => [p, t(`cafe.procesos.${p}`), LOTES.filter((l) => l.proceso === p).length])];

  return (
    <section id="lotes" className="scroll-mt-4 bg-mist">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-8 px-[22px] py-14 md:px-10 md:py-20">
        <Grupo className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="flex max-w-[640px] flex-col gap-3">
            <Elemento as="span" className={eyebrow}>
              {t('cafe.inventario.eyebrow')}
            </Elemento>
            <Elemento as="h2" className={h2}>
              {t('cafe.inventario.titulo')}
            </Elemento>
            <Elemento as="p" className="m-0 text-base leading-[1.6] text-muted">
              {t('cafe.inventario.intro')}
            </Elemento>
          </div>
          {/* Filtro por proceso: en celular se desliza de lado */}
          <Elemento className="-mx-[22px] flex gap-2 overflow-x-auto px-[22px] pb-1 md:mx-0 md:flex-none md:px-0">
            {opciones.map(([id, nombre, n]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filtro === id}
                onClick={() => setFiltro(id)}
                className={
                  'inline-flex min-h-11 flex-none cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-200 ' +
                  (filtro === id ? 'border-[1.5px] border-ink bg-ink text-white' : 'border border-line bg-white text-ink hover:border-ink')
                }
              >
                {nombre}
                <span className={'rounded-full px-1.5 text-[12px] ' + (filtro === id ? 'bg-white/15' : 'bg-mist')}>{n}</span>
              </button>
            ))}
          </Elemento>
        </Grupo>

        <motion.ul layout className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {visibles.map((lote, i) => (
              <motion.li
                key={lote.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay: Math.min(i, 5) * 0.05 } }}
                exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.2 } }}
                className="min-w-0"
              >
                <TarjetaLote lote={lote} onPedir={onPedir} onProceso={onProceso} filtroActivo={filtro !== 'todos'} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>

        <Aparecer as="p" className="m-0 max-w-[860px] text-[13px] leading-[1.55] text-muted">
          {t('cafe.nota')} {t('cafe.inventario.actualizado', { fecha })}
        </Aparecer>
      </div>
    </section>
  );
}

function Pasos() {
  const { t } = useI18n();
  const iconos = [MapPin, ClipboardCheck, Ship, Truck];
  return (
    <section className="mx-auto flex max-w-[1240px] flex-col gap-10 px-[22px] py-14 md:px-10 md:py-20">
      <Grupo className="mx-auto flex max-w-[720px] flex-col items-center gap-3 text-center">
        <Elemento as="span" className={eyebrow}>
          {t('cafe.pasos.eyebrow')}
        </Elemento>
        <Elemento as="h2" className={h2}>
          {t('cafe.pasos.titulo')}
        </Elemento>
      </Grupo>
      <Grupo as="ol" pausa={0.1} className="relative m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {/* Línea que une los pasos en escritorio */}
        <span aria-hidden="true" className="absolute top-[34px] right-[12%] left-[12%] hidden h-px bg-line lg:block" />
        {t('cafe.pasos.lista').map((p, i) => {
          const Icono = iconos[i];
          return (
            <Elemento as="li" key={p.t} className="relative flex flex-col gap-3 rounded-[24px_24px_24px_6px] border border-line bg-white p-6">
              <span className="relative flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-[0_22px_0_22px] bg-ink text-gold">
                  <Icono size={20} aria-hidden="true" />
                </span>
                <span className="font-serif text-[15px] font-semibold text-clay">0{i + 1}</span>
              </span>
              <h3 className="m-0 font-serif text-[20px] leading-[1.2] font-semibold">{p.t}</h3>
              <p className="m-0 text-[15px] leading-[1.55] text-muted">{p.d}</p>
            </Elemento>
          );
        })}
      </Grupo>
    </section>
  );
}

function Pregunta({ p, r }) {
  return (
    <details className="group rounded-[20px] border border-line bg-white transition-colors open:border-ink/25">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
        {p}
        <ChevronDown size={18} className="flex-none text-clay transition-transform duration-300 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <p className="m-0 px-5 pb-5 text-[15px] leading-[1.6] text-muted">{r}</p>
    </details>
  );
}

function Preguntas() {
  const { t } = useI18n();
  const agendar = useAgendaCafe();
  return (
    <section className="bg-mist">
      <div className="mx-auto grid max-w-[1240px] items-start gap-10 px-[22px] py-14 md:px-10 md:py-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
        <Grupo className="flex flex-col gap-5">
          <Elemento as="span" className={eyebrow}>
            {t('cafe.faq.eyebrow')}
          </Elemento>
          <Elemento as="h2" className={h2}>
            {t('cafe.faq.titulo')}
          </Elemento>
          {/* La cotización se pide en la agenda de abajo: un solo formulario para todo el sitio */}
          <Elemento className="flex flex-col gap-4 rounded-[24px_24px_24px_6px] bg-ink p-6 text-white">
            <span className="flex items-center gap-2.5 font-serif text-[20px] leading-[1.2] font-semibold">
              <CalendarCheck size={22} className="flex-none text-gold" aria-hidden="true" />
              {t('cafe.cta.titulo')}
            </span>
            <p className="m-0 text-[15px] leading-[1.55] text-pale">{t('cafe.cta.texto')}</p>
            <button type="button" onClick={() => agendar()} className={classes({ variant: 'gold', size: 'lg', lift: true, className: 'self-start' })}>
              {t('cafe.solicitar')}
              <ArrowRight />
            </button>
          </Elemento>
        </Grupo>
        <Grupo pausa={0.07} className="flex flex-col gap-3">
          {t('cafe.faq.lista').map((q) => (
            <Elemento key={q.p}>
              <Pregunta {...q} />
            </Elemento>
          ))}
        </Grupo>
      </div>
    </section>
  );
}

export default function CafeVerde() {
  const agendar = useAgendaCafe();
  // ?proceso=natural|honey|lavado llega desde la portada (botón de la etiqueta o doble clic en una tarjeta)
  const [params] = useSearchParams();
  const desdeUrl = PROCESOS.includes(params.get('proceso')) ? params.get('proceso') : 'todos';
  const [filtro, setFiltro] = useState(desdeUrl);
  useEffect(() => setFiltro(desdeUrl), [desdeUrl]);
  const [abierto, setAbierto] = useState(null); // lote de «Tu pedido»
  const cerrar = useCallback(() => setAbierto(null), []);

  // Desde una tarjeta: filtra por su proceso y sube al inicio del inventario
  const verProceso = (p) => {
    setFiltro(p);
    irA('lotes');
  };

  return (
    <Animaciones>
      <PaginaSeccion>
        <Cabecera />
        <Inventario onPedir={setAbierto} onProceso={verProceso} filtro={filtro} setFiltro={setFiltro} />
        <Pasos />
        <Preguntas />
      </PaginaSeccion>
      <PanelPedido
        lote={abierto}
        onCerrar={cerrar}
        onReservar={(pedido) => {
          setAbierto(null);
          agendar(pedido);
        }}
      />
    </Animaciones>
  );
}
