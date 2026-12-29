import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChartLine, GraduationCap, Package, Play, ShieldCheck } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CoffeeBeansIcon, Download04Icon, GiftIcon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { CURSO_CAFE, RUTA_CURSO_CAFE } from '../../config/cursoCafe';
import ReproductorYouTube, { propsPrecalentar, usePrecalentarCerca } from './ReproductorYouTube';
import RootLines from '../ui/RootLines';
import EnlaceDudas from './EnlaceDudas';
import { classes } from '../ui/Button';
import { ArrowRight } from '../ui/Icons';
import { Aparecer, AparecerImagen, Elemento, Grupo } from '../ui/Aparecer';
import foto from '../../assets/curso-cafe/video-presentacion.jpg'; // miniatura del Short de presentación

// Banner del curso de café en la portada (sección #curso-cafe-banner del sitio original, mismo color #995837 = clay).
// El botón lleva a la landing del curso, la misma de la tarjeta en Programas; la tarjeta de la derecha
// reproduce aquí mismo el video de presentación del curso (el de la cabecera de la landing).
const ICONOS = [Package, ChartLine, BookOpen];

function Vitrina() {
  const { t } = useI18n();
  const b = t('curso.banner');
  const [activo, setActivo] = useState(false);
  const cerca = usePrecalentarCerca();
  return (
    <AparecerImagen retraso={0.15} className="relative mx-auto flex w-full max-w-[460px] flex-col lg:mr-0 lg:ml-auto">
      {/* El video es un Short de YouTube: marco vertical 9:16 para que no salga con franjas negras */}
      <div ref={cerca} className="relative ml-auto aspect-[9/16] w-[72%] max-w-[320px] overflow-hidden rounded-[24px_64px_24px_6px] border-2 border-gold/45 bg-ink shadow-[0_30px_60px_rgba(0,0,0,.35)] sm:w-[68%]">
        {activo ? (
          <ReproductorYouTube
            videoId={CURSO_CAFE.videoVenta}
            titulo={b.reproducir}
            vertical
            textos={t('videos.controles')}
            portadaPausa={(reanudar) => (
              <button type="button" onClick={reanudar} aria-label={t('videos.controles.reproducir')} className="absolute inset-0 grid cursor-pointer place-items-center border-0 bg-ink/40 p-0">
                <span className="grid size-16 place-items-center rounded-full bg-gold text-ink">
                  <Play size={26} fill="currentColor" aria-hidden="true" />
                </span>
              </button>
            )}
          />
        ) : (
          <button type="button" onClick={() => setActivo(true)} {...propsPrecalentar} aria-label={b.reproducir} className="group absolute inset-0 cursor-pointer border-0 bg-transparent p-0 text-left">
            <img src={foto} alt={b.fotoAlt} loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
            <span className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-ink/30" aria-hidden="true" />
            <span className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full border border-gold/50 bg-ink/80 px-3 py-1.5 text-[11px] font-bold tracking-[0.1em] text-gold uppercase">
              <span className="size-2 animate-pulse rounded-full bg-[#2E9E5B]" aria-hidden="true" />
              {b.tag}
            </span>
            <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
              <span className="grid size-16 place-items-center rounded-full bg-gold text-ink shadow-[0_10px_30px_rgba(0,0,0,.35)] transition-transform group-hover:scale-110 md:size-[72px]">
                <Play size={26} fill="currentColor" />
              </span>
            </span>
          </button>
        )}
      </div>
      {/* Guía 2026 de regalo: flota sobre la esquina inferior del video; al reproducir baja para no tapar los controles */}
      <Aparecer
        as="figure"
        retraso={0.55}
        y={10}
        className={
          'group/guia relative z-10 mx-0 mb-0 flex w-[88%] max-w-[340px] items-stretch self-start overflow-hidden rounded-[18px_18px_18px_4px] border border-gold/50 bg-ink shadow-[0_24px_48px_rgba(0,0,0,.45)] ring-4 ring-clay transition-[margin] duration-300 sm:-ml-4 ' +
          (activo ? 'mt-4' : '-mt-14')
        }
      >
        {/* Ícono de guía: portada de libro (lomo dorado, café y año) con sello de descarga PDF, íconos de Hugeicons */}
        <span role="img" aria-label={b.guiaAlt} className="relative grid w-[34%] flex-none place-items-center bg-gradient-to-br from-gold/25 via-gold/10 to-transparent py-4">
          <span className="relative flex h-[84px] w-[64px] -rotate-6 overflow-hidden rounded-[4px_10px_10px_4px] border border-gold/60 bg-gradient-to-br from-[#123b3c] to-ink shadow-[6px_10px_22px_rgba(0,0,0,.45)] transition-transform duration-300 group-hover/guia:rotate-0 sm:h-[92px] sm:w-[70px]">
            <span className="w-[9px] flex-none bg-gradient-to-r from-gold to-gold/70 shadow-[inset_-2px_0_3px_rgba(0,0,0,.25)]" />
            <span className="flex flex-1 flex-col items-center justify-center gap-1 border-l border-ink/40">
              <HugeiconsIcon icon={CoffeeBeansIcon} size={28} strokeWidth={1.6} className="text-gold" aria-hidden="true" />
              <span className="h-px w-6 bg-gold/50" />
              <span className="text-[9px] leading-none font-extrabold tracking-[0.12em] text-gold/90">2026</span>
            </span>
          </span>
          <span className="absolute right-[10%] bottom-3 inline-flex items-center gap-1 rounded-full bg-gold px-1.5 py-[3px] text-[9px] leading-none font-extrabold tracking-[0.08em] text-ink shadow-[0_4px_10px_rgba(0,0,0,.35)]">
            <HugeiconsIcon icon={Download04Icon} size={11} strokeWidth={2.2} aria-hidden="true" />
            PDF
          </span>
        </span>
        <figcaption className="flex min-w-0 flex-col gap-1.5 px-3.5 py-3.5 sm:px-4 sm:py-4">
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold tracking-[0.08em] text-ink uppercase">
            <HugeiconsIcon icon={GiftIcon} size={12} strokeWidth={2} className="flex-none" aria-hidden="true" />
            {b.guia}
          </span>
          <strong className="font-serif text-[15px] leading-[1.2] font-semibold text-white sm:text-[16px]">{b.guiaTitulo}</strong>
          <span className="text-[12px] leading-[1.35] text-pale">{b.guiaSub}</span>
        </figcaption>
      </Aparecer>
    </AparecerImagen>
  );
}

export default function BannerCursoCafe() {
  const { t } = useI18n();
  const b = t('curso.banner');
  return (
    <section id="curso-cafe" aria-labelledby="curso-cafe-titulo" className="relative overflow-hidden bg-clay px-[22px] py-16 text-white md:px-10 md:py-24">
      <RootLines variant="hero" opacity={0.12} className="-top-24 -right-24 hidden md:block" />
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14">
        <Grupo className="flex min-w-0 flex-col gap-6">
          <Elemento as="span" className="inline-flex items-center gap-2 self-start rounded-full border border-gold/50 bg-clay-ink/50 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.12em] text-gold uppercase">
            <ShieldCheck size={14} aria-hidden="true" />
            {b.badge}
          </Elemento>
          <Elemento as="h2" id="curso-cafe-titulo" className="m-0 font-serif text-[32px] leading-[1.1] font-semibold text-balance md:text-[46px]">
            {b.titulo}
            <em className="text-gold italic">{b.tituloEm}</em>
          </Elemento>
          <Elemento as="p" className="m-0 max-w-[600px] text-base leading-[1.6] text-clay-pale md:text-[17px]">
            {b.lead1}
            <strong className="text-white">{b.leadNombre}</strong>
            {b.lead2}
          </Elemento>
          <Elemento as="ul" className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3">
            {b.beneficios.map((x, i) => {
              const Icono = ICONOS[i];
              return (
                <li key={x.t} className="flex gap-3 rounded-[16px_16px_16px_4px] bg-clay-ink/45 p-4 sm:flex-col sm:gap-2.5">
                  <span className="grid size-9 flex-none place-items-center rounded-lg bg-gold/20 text-gold">
                    <Icono size={18} aria-hidden="true" />
                  </span>
                  <span className="flex flex-col gap-1">
                    <strong className="text-[14.5px] leading-[1.25]">{x.t}</strong>
                    <span className="text-[13px] leading-[1.45] text-clay-pale/90">{x.d}</span>
                  </span>
                </li>
              );
            })}
          </Elemento>
          <Elemento className="flex flex-col gap-3">
            <Link to={RUTA_CURSO_CAFE} className={classes({ variant: 'gold', size: 'xl', lift: true, className: 'self-stretch sm:self-start' })}>
              <GraduationCap size={20} aria-hidden="true" />
              {b.cta}
              <ArrowRight />
            </Link>
            <p className="m-0 flex items-start gap-2 text-[13px] leading-[1.45] text-clay-pale/90">
              <ShieldCheck size={15} className="mt-px flex-none text-gold" aria-hidden="true" />
              {b.micro}
            </p>
            <EnlaceDudas className="self-start" />
          </Elemento>
        </Grupo>
        <Vitrina />
      </div>
    </section>
  );
}
