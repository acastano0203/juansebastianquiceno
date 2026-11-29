import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgeCheck, BookOpen, CircleAlert, Clock, Coffee, Gift, Lock, MessageCircle, Play, Scale, ShieldCheck, Store, Users } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowDown01Icon,
  Calendar03Icon,
  Certificate01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  CoffeeBeansIcon,
  ComputerVideoIcon,
  Idea01Icon,
  InformationCircleIcon,
  Location01Icon,
  MentoringIcon,
  NoteEditIcon,
  Plant02Icon,
  Target02Icon,
  TaskDone01Icon,
  TeacherIcon,
  Touch01Icon,
} from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { CURSO_CAFE } from '../../config/cursoCafe';
import { registrarOrigen } from '../../services/academia';
import { pagoDisponible } from '../../services/pagoCurso';
import ModalInscripcionCurso from '../../components/public/ModalInscripcionCurso';
import { Curvas, useArriba } from '../../components/academia/comun';
import { Animaciones, Aparecer, AparecerImagen, Elemento, Grupo } from '../../components/ui/Aparecer';
import AgendaDiagnostico from '../../components/public/AgendaDiagnostico';
import { ANCLA_AGENDA } from '../../lib/contacto';
import ReproductorYouTube from '../../components/public/ReproductorYouTube';
import SiteHeader from '../../components/public/SiteHeader';
import { classes } from '../../components/ui/Button';
import { ArrowRight, Check } from '../../components/ui/Icons';
import fotoTrilladora from '../../assets/curso-cafe/juan-sebastian-trilladora.jpg';
import portadaVideo from '../../assets/curso-cafe/video-presentacion.jpg'; // miniatura del Short de presentación
import caso1 from '../../assets/curso-cafe/caso-1.jpg';
import caso2 from '../../assets/curso-cafe/caso-2.jpg';
import caso3 from '../../assets/curso-cafe/caso-3.jpg';
import caso4 from '../../assets/curso-cafe/caso-4.jpg';

// Landing de campaña (anuncios) del curso pregrabado. Lleva el menú del sitio para que nadie quede
// sin salida; los llamados a comprar se repiten a lo largo de la página y en la barra fija del celular.

// Videos de los casos, en el orden de t('curso.evidencia.casos') (los mismos de la página anterior)
const CASOS = [
  { id: 'O-pb-PaJLHg', img: caso1 },
  { id: 'WkOULNobMjc', img: caso2 },
  { id: 'dniROcVlIbQ', img: caso3 },
  { id: 'rMyKAaA8OnM', img: caso4 },
];
const ICONOS_PROBLEMA = [Scale, CircleAlert, CircleAlert];
const ICONOS_PERFIL = [Coffee, Store, Users];

const precioTexto = (n) => (n ? `$${n.toLocaleString('es-CO')} COP` : '');
const wa = (mensaje) => `https://wa.me/${CURSO_CAFE.whatsapp}?text=${encodeURIComponent(mensaje)}`;

function useFecha(iso) {
  const { lang } = useI18n();
  if (!iso) return null;
  const [a, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'long' }).format(new Date(a, m - 1, d));
}

// Abre el formulario de inscripción (paso previo a Stripe) desde cualquier botón de compra de la página
const Compra = createContext(null);

/**
 * Botón de compra. Con pagos activos (Supabase + Stripe configurados): abre el formulario de inscripción.
 * Si no: Hotmart si hay enlace; si tampoco, WhatsApp con el mensaje de inscripción.
 */
function BotonComprar({ children, variant = 'gold', size = 'lg', className = '' }) {
  const { t } = useI18n();
  const abrir = useContext(Compra);
  if (pagoDisponible) {
    return (
      <button type="button" onClick={abrir} className={classes({ variant, size, lift: true, className })}>
        {children}
        <ArrowRight />
      </button>
    );
  }
  const href = CURSO_CAFE.checkout || wa(t('curso.msgInscripcion'));
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes({ variant, size, lift: true, className })}>
      {children}
      <ArrowRight />
    </a>
  );
}

/**
 * Aparece al entrar en pantalla con la misma animación de la portada (Motion: fundido + desplazamiento corto,
 * una sola vez, respeta "reducir movimiento"). retraso en milisegundos.
 */
function Revelar({ retraso = 0, ...rest }) {
  return <Aparecer retraso={retraso / 1000} {...rest} />;
}

function Eyebrow({ children, claro = false }) {
  return <p className={'m-0 text-xs font-semibold tracking-[0.18em] uppercase ' + (claro ? 'text-gold' : 'text-clay')}>{children}</p>;
}

function H2({ t1, em, claro = false, className = '' }) {
  return (
    <h2 className={'m-0 font-serif text-[30px] leading-[1.1] font-semibold tracking-[-0.01em] text-balance md:text-[44px] ' + (claro ? 'text-white ' : 'text-ink ') + className}>
      {t1}
      {em && <em className={claro ? 'text-gold italic' : 'text-clay italic'}>{em}</em>}
    </h2>
  );
}

/** Video con portada propia: YouTube solo se carga al pulsar reproducir */
function Video({ id, img, titulo, etiqueta, children, className = '' }) {
  const { t } = useI18n();
  const [activo, setActivo] = useState(false);
  return (
    <div className={'relative overflow-hidden bg-ink ' + className}>
      {activo ? (
        <ReproductorYouTube
          videoId={id}
          titulo={titulo}
          miniatura={img}
          textos={t('videos.controles')}
          portadaPausa={(reanudar) => (
            <button type="button" onClick={reanudar} aria-label={t('videos.controles.reproducir')} className="absolute inset-0 grid cursor-pointer place-items-center border-0 bg-ink/40 p-0">
              <span className="grid size-16 place-items-center rounded-full bg-gold text-ink shadow-[0_10px_30px_rgba(0,0,0,.35)]">
                <Play size={26} fill="currentColor" aria-hidden="true" />
              </span>
            </button>
          )}
        />
      ) : (
        <button type="button" onClick={() => setActivo(true)} aria-label={etiqueta} className="group absolute inset-0 cursor-pointer border-0 bg-transparent p-0 text-left">
          <img src={img} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
          {children && <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" aria-hidden="true" />}
          <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
            <span className="grid size-16 place-items-center rounded-full bg-gold text-ink shadow-[0_10px_30px_rgba(0,0,0,.35)] transition-transform group-hover:scale-110 md:size-[72px]">
              <Play size={26} fill="currentColor" />
            </span>
          </span>
          {children}
        </button>
      )}
    </div>
  );
}

function Hero() {
  const { t } = useI18n();
  const h = t('curso.hero');
  return (
    <section className="relative overflow-hidden rounded-br-[96px] bg-ink px-[22px] pb-16 md:rounded-br-[220px] md:px-10 md:pb-28">
      <Curvas />
      <div className="relative mx-auto max-w-[1240px]">
        <SiteHeader />
        <div className="grid items-center gap-10 pt-6 md:pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
          <Grupo className="flex min-w-0 flex-col gap-6" pausa={0.1}>
            <Elemento>
              <Eyebrow claro>{h.eyebrow}</Eyebrow>
            </Elemento>
            <Elemento as="h1" className="m-0 font-serif text-[36px] leading-[1.06] font-semibold tracking-[-0.01em] text-balance text-white md:text-[56px]">
              {h.titulo}
              <em className="text-gold italic">{h.tituloEm}</em>
              {h.titulo2}
            </Elemento>
            <Elemento as="p" className="m-0 max-w-[560px] text-base leading-[1.6] text-pale md:text-[18px]">
              {h.lead}
            </Elemento>
            <Elemento as="ul" className="m-0 flex list-none flex-col gap-3 p-0">
              {h.puntos.map((p) => (
                <li key={p} className="flex gap-3 text-[15px] leading-[1.45] text-white">
                  <span className="mt-0.5 grid size-6 flex-none place-items-center rounded-full bg-gold text-ink">
                    <Check size={14} />
                  </span>
                  {p}
                </li>
              ))}
            </Elemento>
            <Elemento className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:gap-5">
              <BotonComprar size="xl" className="whitespace-nowrap">{h.cta}</BotonComprar>
              <p className="m-0 flex items-center gap-2 text-[13px] text-sage">
                <Lock size={14} aria-hidden="true" />
                {h.garantias}
              </p>
            </Elemento>
          </Grupo>
          <AparecerImagen retraso={0.2} className="min-w-0">
            <Video
              id={CURSO_CAFE.videoVenta}
              img={portadaVideo}
              titulo={h.videoTitulo}
              etiqueta={h.video}
              className="mx-auto aspect-[9/16] w-[82%] max-w-[340px] rounded-[24px_64px_24px_6px] border-2 border-gold/40 shadow-[0_30px_60px_rgba(0,0,0,.35)]"
            >
              <span className="absolute bottom-4 left-4 rounded-full bg-white/95 px-3.5 py-2 text-[13px] font-semibold text-ink">{h.video}</span>
            </Video>
          </AparecerImagen>
        </div>
      </div>
    </section>
  );
}

function Cifras() {
  const { t } = useI18n();
  return (
    <section className="px-[22px] py-12 md:px-10 md:py-16">
      <Grupo as="ul" pausa={0.12} className="mx-auto m-0 grid max-w-[1100px] list-none grid-cols-2 gap-x-6 gap-y-8 p-0 md:grid-cols-4">
        {t('curso.cifras').map((c) => (
          <Elemento as="li" key={c.valor} className="flex flex-col items-center gap-1 text-center">
            <span className="font-serif text-[36px] leading-none font-semibold text-ink md:text-[44px]">{c.valor}</span>
            <span className="max-w-[200px] text-[13px] leading-[1.4] text-muted md:text-sm">{c.texto}</span>
          </Elemento>
        ))}
      </Grupo>
    </section>
  );
}

function Problema() {
  const { t } = useI18n();
  const p = t('curso.problema');
  return (
    <section className="bg-clay-bg/60 px-[22px] py-16 md:px-10 md:py-24">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10">
        <Revelar className="flex max-w-[780px] flex-col gap-4">
          <Eyebrow>{p.eyebrow}</Eyebrow>
          <H2 t1={p.titulo} em={p.tituloEm} />
        </Revelar>
        <div className="grid gap-4 md:grid-cols-3">
          {p.items.map((x, i) => {
            const Icono = ICONOS_PROBLEMA[i];
            return (
              <Revelar key={x.t} retraso={i * 90} className="flex flex-col gap-3 rounded-[22px_22px_22px_6px] bg-white p-6 shadow-[0_18px_40px_rgba(4,20,21,.06)]">
                <span className="grid size-11 place-items-center rounded-xl bg-clay-pale text-clay">
                  <Icono size={20} aria-hidden="true" />
                </span>
                <h3 className="m-0 font-serif text-[20px] font-semibold">{x.t}</h3>
                <p className="m-0 text-[15px] leading-[1.6] text-muted">{x.d}</p>
              </Revelar>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Evidencia() {
  const { t } = useI18n();
  const e = t('curso.evidencia');
  return (
    <section id="casos" className="scroll-mt-4 bg-ink px-[22px] py-16 text-white md:px-10 md:py-24">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10">
        <Revelar className="flex max-w-[760px] flex-col gap-4">
          <Eyebrow claro>{e.eyebrow}</Eyebrow>
          <H2 t1={e.titulo} claro />
          <p className="m-0 text-base leading-[1.6] text-pale md:text-[17px]">{e.intro}</p>
        </Revelar>
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:gap-4 lg:grid-cols-4">
          {CASOS.map((c, i) => {
            const caso = e.casos[i];
            return (
              // Las imágenes traen su propio texto abajo: el título va debajo de la tarjeta, no encima
              <AparecerImagen as="figure" key={c.id} retraso={i * 0.1} className="m-0 flex flex-col gap-3">
                <Video
                  id={c.id}
                  img={c.img}
                  titulo={caso.titulo}
                  etiqueta={t('curso.evidencia.reproducir', { titulo: caso.titulo })}
                  className="aspect-square rounded-[22px_22px_22px_6px]"
                />
                <figcaption className="flex flex-col gap-1.5">
                  <span className="self-start rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold tracking-[0.06em] text-ink uppercase">{caso.badge}</span>
                  <span className="font-serif text-[15px] leading-[1.25] font-semibold text-white md:text-[17px]">{caso.titulo}</span>
                </figcaption>
              </AparecerImagen>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const VISTA_PREVIA = 132; // alto (px) del detalle que se ve, difuminado, con la tarjeta cerrada

/**
 * Módulo del curso: cabecera siempre visible y debajo el detalle, recortado y difuminado.
 * Al hacer clic se despliega todo con animación de altura; el contenido se mide para que la animación
 * llegue exacto al final (y se vuelve a medir si cambia el ancho).
 */
function ModuloCard({ modulo: x, i, fecha }) {
  const { t } = useI18n();
  const m = t('curso.temario');
  const [abierto, setAbierto] = useState(false);
  const interior = useRef(null);
  const [alto, setAlto] = useState(0);
  useEffect(() => {
    const el = interior.current;
    if (!el) return undefined;
    const medir = () => setAlto(el.scrollHeight);
    medir();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const alternar = () => setAbierto((v) => !v);
  const meta = [t('curso.temario.semana', { n: i + 1 }), fecha].filter(Boolean).join(' · ');
  return (
    <Revelar as="li" retraso={(i % 2) * 90} className="min-w-0">
      {/* Toda la tarjeta abre/cierra con el clic; el botón del pie es el control accesible (teclado y lector) */}
      <article
        onClick={alternar}
        className={
          'group/mod relative cursor-pointer overflow-hidden rounded-[24px_24px_24px_6px] border bg-white transition-[box-shadow,border-color,transform] duration-300 ' +
          (abierto
            ? 'border-gold/70 shadow-[0_26px_56px_rgba(4,20,21,.14)]'
            : 'border-line shadow-[0_12px_30px_rgba(4,20,21,.05)] hover:-translate-y-1 hover:border-gold/50 hover:shadow-[0_22px_46px_rgba(4,20,21,.1)]')
        }
      >
        {/* Franja dorada que crece al abrir */}
        <span
          aria-hidden="true"
          className={'absolute inset-y-0 left-0 w-1 origin-top bg-gradient-to-b from-gold to-clay transition-transform duration-500 ' + (abierto ? 'scale-y-100' : 'scale-y-0')}
        />

        <header className="flex items-start gap-4 px-5 pt-5 md:px-6 md:pt-6">
          <span
            className={
              'grid size-14 flex-none place-items-center rounded-2xl font-serif text-[22px] font-semibold transition-colors duration-300 ' +
              (abierto ? 'bg-ink text-gold' : 'bg-mist text-ink group-hover/mod:bg-ink group-hover/mod:text-gold')
            }
          >
            {String(i + 1).padStart(2, '0')}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-semibold tracking-[0.08em] text-clay uppercase">
              {t('curso.temario.modulo', { n: i + 1 })}
              <span aria-hidden="true" className="text-line">
                |
              </span>
              {meta}
            </span>
            <h3 className="m-0 font-serif text-[20px] leading-[1.2] font-semibold md:text-[22px]">{x.t}</h3>
            <span className="flex flex-wrap gap-1.5 pt-0.5">
              <span className={'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ' + TIPOS[0].chip}>
                <Hi icon={TeacherIcon} size={12} sw={2} />
                {m.como.items[0].tipo}
              </span>
              <span className={'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ' + TIPOS[1].chip}>
                <Hi icon={TaskDone01Icon} size={12} sw={2} />
                {m.como.items[1].tipo}
              </span>
              {x.inmersion && (
                <span className="inline-flex items-center gap-1 rounded-full bg-good px-2 py-0.5 text-[11px] font-bold text-white">
                  <Hi icon={Plant02Icon} size={12} sw={2} />
                  {m.inmersion}
                </span>
              )}
            </span>
          </span>
        </header>

        {/* Detalle: recortado y difuminado mientras está cerrado */}
        <div
          id={`mod-d${i}`}
          className="relative overflow-hidden transition-[max-height] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
          style={{ maxHeight: abierto ? alto || 'none' : VISTA_PREVIA }}
        >
          <div ref={interior} className="flex flex-col gap-4 px-5 pt-4 pb-2 md:px-6">
            <p className="m-0 flex gap-2.5 text-[15px] leading-[1.6]">
              <Hi icon={Target02Icon} size={19} className="mt-0.5 flex-none text-clay" />
              <span>
                <strong>{m.objetivo}: </strong>
                {x.objetivo}
              </span>
            </p>
            <div className="flex flex-col gap-2.5 rounded-2xl bg-mist p-4">
              <span className="text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
                {m.como.items[0].tipo} · {m.teoria}
              </span>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {x.temas.map((tema, k) => (
                  <li
                    key={tema}
                    style={{ transitionDelay: abierto ? `${120 + k * 60}ms` : '0ms' }}
                    className={
                      'flex gap-2.5 text-[14.5px] leading-[1.5] transition-[opacity,transform] duration-500 motion-reduce:transition-none ' +
                      (abierto ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-60')
                    }
                  >
                    <Hi icon={CheckmarkCircle02Icon} size={18} className="mt-px flex-none text-clay" />
                    {tema}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-1.5 rounded-2xl border-[1.5px] border-dashed border-gold bg-[#FFF8E6] p-4">
              <span className="text-[11px] font-bold tracking-[0.1em] text-clay uppercase">
                {m.como.items[1].tipo} · {m.practica}
              </span>
              <strong className="flex gap-2.5 font-serif text-[16.5px] leading-[1.3]">
                <Hi icon={TaskDone01Icon} size={19} className="mt-0.5 flex-none text-clay" />
                {x.entregable}
              </strong>
            </div>
            <p className="m-0 flex gap-2.5 rounded-2xl bg-line-2 p-4 text-[14px] leading-[1.5]">
              <Hi icon={NoteEditIcon} size={18} className="mt-px flex-none" />
              <span>
                <strong>{m.prepara}: </strong>
                {x.prepara}
              </span>
            </p>
            {x.inmersion && (
              <p className="m-0 flex gap-2.5 rounded-2xl bg-good/10 p-4 text-[14px] leading-[1.5]">
                <Hi icon={Plant02Icon} size={18} className="mt-px flex-none text-good" />
                <span>
                  <strong>{m.inmersion}: </strong>
                  {x.inmersion}
                </span>
              </p>
            )}
          </div>
          {/* Difuminado sobre la parte recortada */}
          <span
            aria-hidden="true"
            className={
              'pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/85 to-transparent transition-opacity duration-300 ' +
              (abierto ? 'opacity-0' : 'opacity-100')
            }
          />
        </div>

        <footer className="px-5 pt-1 pb-5 md:px-6 md:pb-6">
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls={`mod-d${i}`}
            onClick={(e) => {
              e.stopPropagation();
              alternar();
            }}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
          >
            {abierto ? m.menos : m.ver}
            <span className={'grid transition-transform duration-300 ' + (abierto ? 'rotate-180' : '')}>
              <Hi icon={ArrowDown01Icon} size={17} sw={2} />
            </span>
          </button>
        </footer>
      </article>
    </Revelar>
  );
}

function Modulos() {
  const { t } = useI18n();
  const m = t('curso.modulos');
  const { lecciones, horas, acceso } = CURSO_CAFE;
  const cohorte = useCohorte();
  const detalles = [
    lecciones && t('curso.modulos.lecciones', { n: lecciones }),
    horas && t('curso.modulos.horas', { n: horas }),
    acceso === 'vida' ? m.accesoVida : acceso ? t('curso.modulos.accesoMeses', { n: acceso }) : null,
  ].filter(Boolean);
  return (
    <section className="px-[22px] py-16 md:px-10 md:py-24">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10">
        <Revelar className="flex max-w-[780px] flex-col gap-4">
          <Eyebrow>{m.eyebrow}</Eyebrow>
          <H2 t1={m.titulo} em={m.tituloEm} />
          {detalles.length > 0 && (
            <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-muted">
              {detalles.map((d) => (
                <span key={d} className="inline-flex items-center gap-1.5">
                  <Clock size={15} aria-hidden="true" />
                  {d}
                </span>
              ))}
            </p>
          )}
        </Revelar>
        <p className="-mt-4 m-0 flex items-center gap-2 text-[14px] font-medium text-clay">
          <Hi icon={Touch01Icon} size={18} />
          {m.pista}
        </p>
        <ol className="m-0 grid list-none items-start gap-4 p-0 md:gap-5 lg:grid-cols-2">
          {t('curso.temario.sesiones').map((x, i) => (
            <ModuloCard key={x.t} modulo={x} i={i} fecha={cohorte?.cortas[i]} />
          ))}
        </ol>
        <Revelar className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <BotonComprar>{m.cta}</BotonComprar>
          <p className="m-0 text-sm font-medium text-muted">{t('curso.modulos.precio', { precio: precioTexto(CURSO_CAFE.precio) })}</p>
        </Revelar>
      </div>
    </section>
  );
}

const Hi = ({ icon, size = 20, sw = 1.8, className = '' }) => <HugeiconsIcon icon={icon} size={size} strokeWidth={sw} className={className} aria-hidden="true" />;

// Color de cada tipo de aprendizaje (teoría, práctica, acompañamiento), en el orden de t('curso.temario.como.items')
const TIPOS = [
  { icon: TeacherIcon, chip: 'bg-ink text-white', caja: 'bg-ink text-gold' },
  { icon: TaskDone01Icon, chip: 'bg-gold text-ink', caja: 'bg-gold/20 text-clay' },
  { icon: MentoringIcon, chip: 'bg-clay text-white', caja: 'bg-clay-pale text-clay' },
];

/** Los 7 viernes de la cohorte (CURSO_CAFE.cohorte.inicio). null si no hay fecha o la cohorte ya empezó. */
function useCohorte() {
  const { lang } = useI18n();
  const iso = CURSO_CAFE.cohorte?.inicio;
  if (!iso) return null;
  const [a, m, d] = iso.split('-').map(Number);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  if (new Date(a, m - 1, d) < hoy) return null;
  const loc = lang === 'en' ? 'en-US' : 'es-CO';
  const corta = new Intl.DateTimeFormat(loc, { weekday: 'short', day: 'numeric', month: 'short' });
  const larga = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long' });
  const dias = Array.from({ length: 7 }, (_, i) => new Date(a, m - 1, d + i * 7));
  return { cortas: dias.map((x) => corta.format(x)), inicio: larga.format(dias[0]), fin: larga.format(dias[6]) };
}

/** Plan de estudios de la cohorte en vivo: cómo se aprende, la ruta, las 7 sesiones en detalle e inmersiones */
function Temario() {
  const { t } = useI18n();
  const m = t('curso.temario');
  const cohorte = useCohorte();
  return (
    <section id="temario" className="scroll-mt-4 bg-clay-bg/40 px-[22px] py-16 md:px-10 md:py-24">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-14 md:gap-16">
        {/* Cabecera + ficha de la cohorte */}
        <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <Revelar className="flex flex-col gap-4">
            <Eyebrow>{m.eyebrow}</Eyebrow>
            <H2 t1={m.titulo} em={m.tituloEm} />
            <p className="m-0 text-base leading-[1.65] text-muted md:text-[17px]">{m.intro}</p>
          </Revelar>
          <Revelar retraso={120} className="flex flex-col gap-5 rounded-[26px_26px_26px_8px] bg-ink p-6 text-white shadow-[0_24px_50px_rgba(4,20,21,.18)] md:p-7">
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[14.5px]">
              <li className="flex items-start gap-2.5 font-semibold text-gold">
                <Hi icon={Calendar03Icon} size={19} className="mt-px flex-none" />
                {cohorte ? t('curso.temario.cohorte', { inicio: cohorte.inicio, fin: cohorte.fin }) : m.cohortePendiente}
              </li>
              <li className="flex items-start gap-2.5 text-pale">
                <Hi icon={Clock01Icon} size={19} className="mt-px flex-none text-gold" />
                {t('curso.temario.horario', { horario: CURSO_CAFE.cohorte?.horario ?? '' })}
              </li>
              <li className="flex items-start gap-2.5 text-pale">
                <Hi icon={ComputerVideoIcon} size={19} className="mt-px flex-none text-gold" />
                {m.modalidad}
              </li>
            </ul>
            <dl className="m-0 grid grid-cols-2 gap-3">
              {m.datos.map((x) => (
                <div key={x.t} className="flex flex-col gap-1 rounded-2xl bg-white/[.06] p-4">
                  <dt className="font-serif text-[30px] leading-none font-semibold text-white">{x.v}</dt>
                  <dd className="m-0 text-[13px] leading-[1.35] text-sage">{x.t}</dd>
                </div>
              ))}
            </dl>
          </Revelar>
        </div>

        {/* Teoría, práctica y acompañamiento */}
        <div className="flex flex-col gap-6">
          <Revelar>
            <h3 className="m-0 font-serif text-[24px] leading-[1.2] font-semibold md:text-[28px]">{m.como.titulo}</h3>
          </Revelar>
          <div className="grid gap-4 md:grid-cols-3">
            {m.como.items.map((x, i) => (
              <Revelar key={x.t} retraso={i * 90} className="flex flex-col gap-3 rounded-[22px_22px_22px_6px] bg-white p-6 shadow-[0_18px_40px_rgba(4,20,21,.06)]">
                <span className="flex items-center justify-between gap-3">
                  <span className={'grid size-12 place-items-center rounded-xl ' + TIPOS[i].caja}>
                    <Hi icon={TIPOS[i].icon} size={24} />
                  </span>
                  <span className={'rounded-full px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] uppercase ' + TIPOS[i].chip}>{x.tipo}</span>
                </span>
                <h4 className="m-0 font-serif text-[20px] font-semibold">{x.t}</h4>
                <p className="m-0 text-[15px] leading-[1.6] text-muted">{x.d}</p>
              </Revelar>
            ))}
          </div>
        </div>

        {/* La ruta: de origen a comprador */}
        <Revelar className="flex flex-col gap-6 rounded-[26px_26px_26px_8px] border border-line bg-white p-6 md:p-8">
          <h3 className="m-0 font-serif text-[22px] leading-[1.2] font-semibold md:text-[26px]">{m.ruta.titulo}</h3>
          <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {m.ruta.etapas.map((x, i) => (
              <li key={x.t} className="relative flex items-center gap-3 rounded-2xl bg-mist p-4">
                <span className="grid size-9 flex-none place-items-center rounded-full bg-ink font-serif text-[15px] font-semibold text-gold">{i + 1}</span>
                <span className="flex flex-col">
                  <strong className="text-[15px] leading-[1.25]">{x.t}</strong>
                  <span className="text-[12.5px] text-muted">{x.m}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="m-0 flex gap-3 text-[14.5px] leading-[1.6] text-muted">
            <Hi icon={Idea01Icon} size={20} className="mt-0.5 flex-none text-clay" />
            {m.ruta.porQue}
          </p>
        </Revelar>

        {/* Inmersiones presenciales */}
        <Revelar className="relative overflow-hidden rounded-[28px_28px_28px_8px] bg-ink p-6 text-white md:p-10">
          <div className="flex flex-col gap-6">
            <div className="flex max-w-[680px] flex-col gap-3">
              <Eyebrow claro>{m.inmersiones.eyebrow}</Eyebrow>
              <h3 className="m-0 font-serif text-[26px] leading-[1.15] font-semibold md:text-[34px]">{m.inmersiones.titulo}</h3>
              <p className="m-0 text-[15.5px] leading-[1.6] text-pale">{m.inmersiones.intro}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {m.inmersiones.items.map((x, i) => (
                <div key={x.t} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[.05] p-5 md:p-6">
                  <span className="flex items-center justify-between gap-3">
                    <span className="grid size-12 place-items-center rounded-xl bg-gold text-ink">
                      <Hi icon={i === 0 ? Plant02Icon : CoffeeBeansIcon} size={24} />
                    </span>
                    <span className="rounded-full border border-gold/50 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] text-gold uppercase">{x.semana}</span>
                  </span>
                  <h4 className="m-0 font-serif text-[20px] font-semibold">{x.t}</h4>
                  <p className="m-0 text-[14.5px] leading-[1.6] text-pale">{x.d}</p>
                </div>
              ))}
            </div>
            <p className="m-0 flex gap-2.5 text-[13.5px] leading-[1.55] text-sage">
              <Hi icon={Location01Icon} size={18} className="mt-px flex-none text-gold" />
              {m.inmersiones.nota}
            </p>
          </div>
        </Revelar>

        {/* Qué incluye + bueno saber */}
        <div className="grid gap-4 md:grid-cols-2">
          <Revelar className="flex flex-col gap-4 rounded-[22px_22px_22px_6px] bg-white p-6 md:p-7">
            <h3 className="m-0 flex items-center gap-2.5 font-serif text-[21px] font-semibold">
              <Hi icon={Certificate01Icon} size={24} className="text-clay" />
              {m.incluye.titulo}
            </h3>
            <ul className="m-0 grid list-none gap-2.5 p-0 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
              {m.incluye.items.map((x) => (
                <li key={x} className="flex items-center gap-2.5 rounded-xl bg-mist px-3.5 py-3 text-[14.5px] font-medium">
                  <Hi icon={CheckmarkCircle02Icon} size={18} className="flex-none text-good" />
                  {x}
                </li>
              ))}
            </ul>
          </Revelar>
          <Revelar retraso={90} className="flex flex-col gap-4 rounded-[22px_22px_22px_6px] bg-white p-6 md:p-7">
            <h3 className="m-0 flex items-center gap-2.5 font-serif text-[21px] font-semibold">
              <Hi icon={InformationCircleIcon} size={24} className="text-clay" />
              {m.notas.titulo}
            </h3>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {m.notas.items.map((x) => (
                <li key={x} className="flex gap-2.5 text-[14px] leading-[1.55] text-muted">
                  <span className="mt-[9px] size-1.5 flex-none rounded-full bg-gold" aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
          </Revelar>
        </div>

        {/* Cierre de la sección: regla de oro y llamado a inscribirse */}
        <Revelar className="flex flex-col items-center gap-5 text-center">
          <p className="m-0 max-w-[760px] font-serif text-[22px] leading-[1.3] font-semibold text-balance md:text-[28px]">
            <span className="text-clay">“</span>
            {m.regla}
            <span className="text-clay">”</span>
          </p>
          <p className="m-0 max-w-[640px] text-[15.5px] leading-[1.6] text-muted">{m.cierre}</p>
          <BotonComprar size="xl">{m.cta}</BotonComprar>
          <a href={ANCLA_AGENDA} className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-clay underline-offset-4 hover:underline">
            <Hi icon={Calendar03Icon} size={19} />
            {m.agenda}
          </a>
        </Revelar>
      </div>
    </section>
  );
}

function ParaTi() {
  const { t } = useI18n();
  const p = t('curso.paraTi');
  return (
    <section className="bg-mist px-[22px] py-16 md:px-10 md:py-24">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10">
        <Revelar>
          <H2 t1={p.titulo} />
        </Revelar>
        <div className="grid gap-4 md:grid-cols-3">
          {p.items.map((x, i) => {
            const Icono = ICONOS_PERFIL[i];
            return (
              <Revelar key={x.t} retraso={i * 90} className="flex flex-col gap-3 rounded-[22px_22px_22px_6px] bg-white p-6 shadow-[0_18px_40px_rgba(4,20,21,.06)]">
                <span className="grid size-11 place-items-center rounded-xl bg-ink text-gold">
                  <Icono size={20} aria-hidden="true" />
                </span>
                <h3 className="m-0 font-serif text-[20px] font-semibold">{x.t}</h3>
                <p className="m-0 text-[15px] leading-[1.6] text-muted">{x.d}</p>
              </Revelar>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Instructor() {
  const { t } = useI18n();
  const p = t('curso.instructor');
  return (
    <section className="relative overflow-hidden bg-ink px-[22px] py-16 text-white md:px-10 md:py-24">
      <Curvas variante="seccion" />
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <AparecerImagen as="figure" className="m-0 flex flex-col gap-3">
          <img src={fotoTrilladora} alt={t('curso.hero.fotoAlt')} loading="lazy" className="block aspect-[4/3] w-full rounded-[32px_96px_32px_6px] border-2 border-gold/40 object-cover shadow-[0_30px_60px_rgba(0,0,0,.35)]" />
          <figcaption className="text-[13px] text-sage">{p.fotoPie}</figcaption>
        </AparecerImagen>
        <Revelar className="flex flex-col gap-5">
          <Eyebrow claro>{p.eyebrow}</Eyebrow>
          <h2 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold text-balance md:text-[44px]">{p.nombre}</h2>
          <p className="m-0 font-serif text-[18px] text-gold italic">{p.sub}</p>
          <p className="m-0 text-base leading-[1.65] text-pale md:text-[17px]">{p.bio}</p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {p.credenciales.map((c) => (
              <li key={c} className="inline-flex items-center gap-1.5 rounded-full border border-ink-3 bg-ink-2 px-3 py-1.5 text-[13px] text-pale">
                <BadgeCheck size={15} className="text-gold" aria-hidden="true" />
                {c}
              </li>
            ))}
          </ul>
          <blockquote className="m-0 border-l-2 border-gold pl-4 font-serif text-[18px] leading-[1.5] text-white italic">{p.cita}</blockquote>
        </Revelar>
      </div>
    </section>
  );
}

function Testimonios({ onVideo }) {
  const { t } = useI18n();
  const p = t('curso.testimonios');
  return (
    <section className="px-[22px] py-16 md:px-10 md:py-24">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10">
        <Revelar>
          <H2 t1={p.titulo} em={p.tituloEm} />
        </Revelar>
        <div className="grid gap-4 lg:grid-cols-3">
          {p.items.map((x, i) => (
            <Revelar as="figure" key={x.quien} retraso={i * 90} className="m-0 flex flex-col justify-between gap-5 rounded-[22px_22px_22px_6px] border border-line bg-white p-6">
              <blockquote className="m-0 text-[15px] leading-[1.65] text-ink">{x.texto}</blockquote>
              <figcaption className="flex flex-col gap-3">
                {x.video && (
                  <button type="button" onClick={onVideo} className="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start border-0 bg-transparent p-0 text-sm font-semibold text-clay hover:text-clay-dark">
                    <Play size={16} aria-hidden="true" />
                    {p.verVideo}
                  </button>
                )}
                <span className="flex flex-col">
                  <strong className="text-[15px]">{x.quien}</strong>
                  <span className="text-[13px] text-muted">{x.donde}</span>
                </span>
              </figcaption>
            </Revelar>
          ))}
        </div>
        <Revelar className="flex justify-center">
          <BotonComprar variant="ink">{p.cta}</BotonComprar>
        </Revelar>
      </div>
    </section>
  );
}

function Oferta({ cancelado }) {
  const { t } = useI18n();
  const o = t('curso.oferta');
  const fecha = useFecha(CURSO_CAFE.validoHasta);
  return (
    <section id="oferta" className="scroll-mt-4 bg-ink-2 px-[22px] py-16 md:px-10 md:py-24">
      <Revelar className="mx-auto flex max-w-[620px] flex-col gap-6 rounded-[32px_32px_32px_8px] bg-white p-6 text-center text-ink shadow-[0_30px_70px_rgba(0,0,0,.3)] md:p-10">
        {cancelado && (
          <p role="status" className="m-0 rounded-xl bg-clay-bg px-4 py-3 text-left text-sm text-clay-ink">
            {t('curso.cancelado')}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <Eyebrow>{fecha ? t('curso.oferta.eyebrowHasta', { fecha }) : o.eyebrow}</Eyebrow>
          <h2 className="m-0 font-serif text-[30px] leading-[1.1] font-semibold md:text-[38px]">{o.titulo}</h2>
        </div>
        <ul className="m-0 flex list-none flex-col gap-3 p-0 text-left">
          <li className="flex gap-3 rounded-2xl bg-mist p-4">
            <BookOpen size={20} className="mt-0.5 flex-none text-ink" aria-hidden="true" />
            <span className="flex flex-col gap-0.5">
              <strong className="text-[15px]">{o.curso}</strong>
              <span className="text-[13.5px] text-muted">{o.cursoSub}</span>
            </span>
          </li>
          <li className="flex gap-3 rounded-2xl border-[1.5px] border-dashed border-gold bg-[#FFF8E6] p-4">
            <Gift size={20} className="mt-0.5 flex-none text-clay" aria-hidden="true" />
            <span className="flex flex-col gap-0.5">
              <strong className="text-[15px]">{o.bono}</strong>
              <span className="text-[13.5px] text-muted">{o.bonoSub}</span>
            </span>
          </li>
        </ul>
        <div className="flex flex-col items-center gap-1.5">
          {CURSO_CAFE.precioRegular && <span className="text-sm text-muted line-through">{t('curso.oferta.regular', { precio: precioTexto(CURSO_CAFE.precioRegular) })}</span>}
          <span className="font-serif text-[44px] leading-none font-semibold md:text-[56px]">
            ${CURSO_CAFE.precio.toLocaleString('es-CO')} <span className="text-lg font-semibold">COP</span>
          </span>
          {CURSO_CAFE.cuotas && <span className="text-sm text-muted">{t('curso.oferta.cuotas', { n: CURSO_CAFE.cuotas })}</span>}
          {fecha && <span className="text-[13px] font-semibold text-clay">{t('curso.oferta.despues', { fecha })}</span>}
        </div>
        <BotonComprar size="xl" className="w-full">
          {o.cta}
        </BotonComprar>
        <ul className="m-0 flex list-none flex-wrap justify-center gap-x-4 gap-y-1 p-0 text-[13px] text-muted">
          {o.confianza.map((c) => (
            <li key={c} className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-good" aria-hidden="true" />
              {c}
            </li>
          ))}
        </ul>
      </Revelar>
    </section>
  );
}

function Garantia() {
  const { t } = useI18n();
  const g = t('curso.garantia');
  return (
    <section className="px-[22px] py-14 md:px-10 md:py-20">
      <Revelar className="mx-auto flex max-w-[760px] flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <span className="flex size-[104px] flex-none flex-col items-center justify-center rounded-full border-[3px] border-gold text-ink">
          <span className="font-serif text-[40px] leading-none font-semibold">7</span>
          <span className="text-[11px] font-bold tracking-[0.12em] uppercase">{g.dias}</span>
        </span>
        <span className="flex flex-col gap-2">
          <h2 className="m-0 font-serif text-[24px] font-semibold md:text-[28px]">{g.titulo}</h2>
          <p className="m-0 text-[15px] leading-[1.65] text-muted">{g.texto}</p>
        </span>
      </Revelar>
    </section>
  );
}

function Preguntas() {
  const { t } = useI18n();
  const f = t('curso.faq');
  const items = f.items.filter((x) => x.a);
  const [abierta, setAbierta] = useState(0);
  return (
    <section className="bg-line-2 px-[22px] py-16 md:px-10 md:py-24">
      <div className="mx-auto flex max-w-[820px] flex-col gap-8">
        <H2 t1={f.titulo} em={f.tituloEm} />
        <div className="flex flex-col gap-2.5">
          {items.map((x, i) => {
            const on = abierta === i;
            return (
              <div key={x.q} className="rounded-2xl bg-white">
                <h3 className="m-0">
                  <button
                    type="button"
                    id={`faq-q${i}`}
                    aria-expanded={on}
                    aria-controls={`faq-a${i}`}
                    onClick={() => setAbierta(on ? -1 : i)}
                    className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent px-[22px] py-[18px] text-left text-base font-semibold text-ink"
                  >
                    {x.q}
                    <span aria-hidden="true" className={'grid size-8 flex-none place-items-center rounded-full bg-line-2 text-lg transition-transform duration-300 ' + (on ? 'rotate-45' : '')}>
                      +
                    </span>
                  </button>
                </h3>
                <div id={`faq-a${i}`} role="region" aria-labelledby={`faq-q${i}`} hidden={!on}>
                  <p className="m-0 px-[22px] pb-5 text-[15px] leading-[1.6] text-muted">{x.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Cierre() {
  const { t } = useI18n();
  const c = t('curso.cierre');
  return (
    <section className="relative overflow-hidden bg-ink px-[22px] py-16 text-center text-white md:px-10 md:py-24">
      <Curvas variante="seccion" />
      <Revelar className="relative mx-auto flex max-w-[760px] flex-col items-center gap-5">
        <H2 t1={c.titulo} em={c.tituloEm} claro />
        <p className="m-0 text-base text-pale md:text-[18px]">{c.texto}</p>
        <BotonComprar size="xl">{t('curso.cierre.cta', { precio: precioTexto(CURSO_CAFE.precio) })}</BotonComprar>
        <a href={wa(t('curso.msgWhatsApp'))} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-gold underline-offset-4 hover:underline">
          <MessageCircle size={18} aria-hidden="true" />
          {c.whatsapp}
        </a>
      </Revelar>
    </section>
  );
}

function Pie() {
  const { t } = useI18n();
  return (
    <footer className="bg-[#0B2526] px-[22px] pt-6 pb-24 text-[13px] text-sage md:px-10 md:pb-6">
      <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-3 text-center md:flex-row md:text-left">
        <span>{t('curso.pie.derechos')}</span>
        <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <a href="mailto:juan.q@accesointernacional.com" className="text-sage hover:text-white">
            juan.q@accesointernacional.com
          </a>
          <Link to="/" className="text-sage hover:text-white">
            {t('curso.pie.sitio')}
          </Link>
        </span>
      </div>
    </footer>
  );
}

/** Barra fija en celular: precio y botón de compra siempre a mano después de la cabecera */
function BarraMovil() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const ver = () => setVisible(window.scrollY > 640);
    ver();
    window.addEventListener('scroll', ver, { passive: true });
    return () => window.removeEventListener('scroll', ver);
  }, []);
  return (
    <div
      aria-hidden={!visible}
      className={
        'fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-ink-3 bg-ink px-4 py-3 shadow-[0_-10px_30px_rgba(0,0,0,.25)] transition-transform duration-300 md:hidden ' +
        (visible ? 'translate-y-0' : 'pointer-events-none translate-y-full')
      }
    >
      <span className="flex flex-col leading-tight">
        <span className="text-[11px] tracking-[0.08em] text-sage uppercase">{t('curso.barra')}</span>
        <strong className="font-serif text-lg text-white">{precioTexto(CURSO_CAFE.precio)}</strong>
      </span>
      <a href="#oferta" tabIndex={visible ? 0 : -1} className={classes({ variant: 'gold', size: 'md', className: 'whitespace-nowrap' })}>
        {t('curso.ctaHeader')}
      </a>
    </div>
  );
}

export default function CursoCafe() {
  useArriba();
  const [modal, setModal] = useState(false);
  // Stripe devuelve aquí con ?pago=cancelado si la persona cerró el pago sin terminar
  const [params] = useSearchParams();
  const cancelado = params.get('pago') === 'cancelado';
  useEffect(() => {
    registrarOrigen();
  }, []);
  // "Ver testimonio en video" baja a los casos y reproduce el primero (Café Folklord), como en la página anterior
  const verTestimonio = () => {
    const seccion = document.getElementById('casos');
    seccion?.scrollIntoView({ block: 'start' });
    seccion?.querySelector('button')?.click();
  };
  return (
    <Compra.Provider value={() => setModal(true)}>
    <Animaciones>
    <div className="min-w-0 bg-white text-ink">
      <Hero />
      <Cifras />
      <Problema />
      <Evidencia />
      <Modulos />
      <Temario />
      <ParaTi />
      <Instructor />
      <Testimonios onVideo={verTestimonio} />
      <Oferta cancelado={cancelado} />
      <Garantia />
      <AgendaDiagnostico />
      <Preguntas />
      <Cierre />
      <Pie />
      <BarraMovil />
      {modal && <ModalInscripcionCurso onCerrar={() => setModal(false)} />}
    </div>
    </Animaciones>
    </Compra.Provider>
  );
}
