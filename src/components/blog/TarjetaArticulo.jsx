import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n/LanguageContext';
import { fechaBlog, rutaArticulo } from '../../lib/blog';
import { ArrowRight } from '../ui/Icons';
import Portada from './Portada';

export function Categoria({ children }) {
  return <span className="self-start rounded-full bg-gold/20 px-3 py-1 text-[11px] font-bold tracking-[0.1em] text-clay-dark uppercase">{children}</span>;
}

export function Datos({ articulo, className = 'text-muted' }) {
  const { t, lang } = useI18n();
  return (
    <span className={'flex flex-wrap gap-x-2 text-[13px] ' + className}>
      <time dateTime={articulo.publicado_en}>{fechaBlog(articulo.publicado_en, lang)}</time>
      <span aria-hidden="true">·</span>
      <span>{t('blog.minutos', { n: articulo.minutos })}</span>
    </span>
  );
}

/** Tarjeta de un artículo. destacada: el más reciente, a todo el ancho de la página del blog. */
export default function TarjetaArticulo({ articulo, destacada = false, nivel: Titulo = 'h2' }) {
  const { t } = useI18n();
  return (
    <article
      className={
        'group relative flex h-full flex-col overflow-hidden rounded-[24px_24px_24px_6px] border border-line bg-white transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-[0_18px_40px_rgba(18,54,56,.12)]' +
        (destacada ? ' lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center' : '')
      }
    >
      <Portada articulo={articulo} prioridad={destacada} className={destacada ? 'lg:h-full lg:min-h-[340px]' : ''} />
      <div className={'flex flex-1 flex-col gap-3 ' + (destacada ? 'p-6 md:p-9' : 'p-5 md:p-6')}>
        {articulo.categoria && <Categoria>{articulo.categoria}</Categoria>}
        <Titulo className={'m-0 font-serif leading-[1.2] font-semibold text-balance ' + (destacada ? 'text-[26px] md:text-[34px]' : 'text-[21px]')}>
          {/* El enlace cubre toda la tarjeta (after) y Google lee el título como texto del enlace */}
          <Link to={rutaArticulo(articulo.slug)} className="text-ink no-underline after:absolute after:inset-0">
            {articulo.titulo}
          </Link>
        </Titulo>
        <p className={'m-0 leading-[1.6] text-muted ' + (destacada ? 'text-base' : 'line-clamp-3 text-[14.5px]')}>{articulo.resumen}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <Datos articulo={articulo} />
          <span aria-hidden="true" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-clay">
            {t('blog.leer')}
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </article>
  );
}
