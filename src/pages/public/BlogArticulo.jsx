import { Link, useParams } from 'react-router-dom';
import { useI18n } from '../../i18n/LanguageContext';
import PaginaSeccion from '../../components/public/PaginaSeccion';
import { useArticulo, useArticulos } from '../../components/blog/datosBlog';
import Contenido from '../../components/blog/Contenido';
import Compartir from '../../components/blog/Compartir';
import Portada from '../../components/blog/Portada';
import TarjetaArticulo, { Categoria, Datos } from '../../components/blog/TarjetaArticulo';
import RootLines from '../../components/ui/RootLines';
import { ButtonLink, classes } from '../../components/ui/Button';
import { ChevronRight } from '../../components/ui/Icons';
import { useSeo } from '../../components/ui/Seo';
import { ANCLA_AGENDA } from '../../lib/contacto';
import { encabezados, relacionados, RUTA_BLOG, rutaArticulo } from '../../lib/blog';
import { MARCA, seoArticulo, SITIO } from '../../config/seo';
import foto from '../../assets/juan-sebastian-quiceno-agendar.jpg';

function Indice({ titulos }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t('blog.indice')} className="flex flex-col gap-3 rounded-[20px_20px_20px_6px] bg-mist p-5">
      <span className="text-[11px] font-bold tracking-[0.12em] text-clay uppercase">{t('blog.indice')}</span>
      <ol className="m-0 flex list-none flex-col gap-1 p-0 text-[14px] leading-[1.4]">
        {titulos.map((h) => (
          <li key={h.id} className={h.nivel === 3 ? 'pl-4' : ''}>
            <a href={`#${h.id}`} className="block py-1.5 text-muted no-underline hover:text-ink hover:underline">
              {h.texto}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Articulo({ articulo: a }) {
  const { t } = useI18n();
  const { lista } = useArticulos(60);
  const titulos = encabezados(a.contenido);
  const conIndice = titulos.length >= 3;
  const otros = relacionados(lista, a);

  return (
    <>
      <article lang="es" className="mx-auto flex max-w-[1240px] flex-col gap-9 px-[22px] py-10 md:px-10 md:py-14">
        <header className="mx-auto flex w-full max-w-[860px] flex-col gap-5">
          <nav aria-label={t('blog.ruta')} className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
            <Link to="/" className="no-underline hover:underline">
              {t('blog.inicio')}
            </Link>
            <ChevronRight size={13} />
            <Link to={RUTA_BLOG} className="no-underline hover:underline">
              {t('blog.menu')}
            </Link>
          </nav>
          {a.categoria && <Categoria>{a.categoria}</Categoria>}
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold tracking-[-0.015em] text-balance md:text-[48px]">{a.titulo}</h1>
          <p className="m-0 text-[17px] leading-[1.6] text-muted md:text-[19px]">{a.resumen}</p>
          <div className="flex items-center gap-3">
            <img src={foto} alt="" width="44" height="44" className="size-11 rounded-full object-cover object-top" />
            <div className="flex flex-col">
              <Link to="/sobre-mi" className="text-[14.5px] font-semibold text-ink no-underline hover:underline">
                {MARCA}
              </Link>
              <Datos articulo={a} />
            </div>
          </div>
        </header>

        {a.portada_url && (
          <div className="mx-auto w-full max-w-[1040px]">
            <Portada articulo={a} alt={a.portada_alt || ''} prioridad className="rounded-[28px_28px_28px_6px]" />
          </div>
        )}

        <div className={conIndice ? 'mx-auto grid w-full max-w-[1040px] items-start gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14' : 'mx-auto w-full max-w-[720px]'}>
          {conIndice && (
            <aside className="lg:sticky lg:top-8 lg:max-h-[calc(100vh-64px)] lg:overflow-y-auto">
              <Indice titulos={titulos} />
            </aside>
          )}
          <div className="flex min-w-0 flex-col gap-10">
            <Contenido doc={a.contenido} />
            <div className="border-t border-line pt-6">
              <Compartir url={SITIO + rutaArticulo(a.slug)} titulo={a.titulo} />
            </div>
            <aside className="relative flex flex-col items-start gap-4 overflow-hidden rounded-[28px_28px_28px_6px] bg-ink p-7 text-white md:p-9">
              <RootLines variant="small" opacity={0.18} className="-right-20 -bottom-16" />
              <h2 className="relative m-0 font-serif text-[24px] leading-[1.2] font-semibold md:text-[28px]">{t('blog.cta.titulo')}</h2>
              <p className="relative m-0 max-w-[520px] text-[15px] leading-[1.6] text-pale">{t('blog.cta.texto')}</p>
              <a href={ANCLA_AGENDA} className={classes({ variant: 'gold', size: 'lg', lift: true, className: 'relative' })}>
                {t('blog.cta.boton')}
              </a>
            </aside>
          </div>
        </div>
      </article>

      {otros.length > 0 && (
        <section aria-labelledby="mas-articulos" className="bg-mist">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-7 px-[22px] py-14 md:px-10">
            <h2 id="mas-articulos" className="m-0 font-serif text-[28px] font-semibold md:text-[34px]">
              {t('blog.relacionados')}
            </h2>
            <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
              {otros.map((x) => (
                <li key={x.slug}>
                  <TarjetaArticulo articulo={x} nivel="h3" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

// Un artículo del blog. Con datos de la base; si no existe (o se retiró) lo dice y Google no lo guarda.
export default function BlogArticulo() {
  const { t } = useI18n();
  const { slug } = useParams();
  const { articulo, estado } = useArticulo(slug);
  // Con un error de conexión no se marca "noindex": el artículo puede existir
  useSeo(estado === 'listo' ? seoArticulo(articulo) : null);

  return (
    <PaginaSeccion>
      {articulo ? (
        <Articulo articulo={articulo} />
      ) : estado === 'cargando' ? (
        <div role="status" aria-busy="true" aria-label={t('blog.cargando')} className="mx-auto flex min-h-[60vh] max-w-[860px] flex-col gap-5 px-[22px] py-14">
          <div className="h-12 animate-pulse rounded-xl bg-mist-2" />
          <div className="h-6 w-2/3 animate-pulse rounded-xl bg-mist-2" />
          <div className="aspect-[1200/630] animate-pulse rounded-[28px_28px_28px_6px] bg-mist-2" />
        </div>
      ) : (
        <section className="mx-auto flex max-w-[640px] flex-col items-center gap-5 px-[22px] py-20 text-center">
          <h1 className="m-0 font-serif text-[32px] leading-[1.15] font-semibold">{t(estado === 'error' ? 'blog.errorTitulo' : 'blog.noExiste')}</h1>
          <p className="m-0 text-muted">{t(estado === 'error' ? 'blog.error' : 'blog.noExisteTexto')}</p>
          <ButtonLink to={RUTA_BLOG} variant="ink" size="lg">
            {t('blog.verTodos')}
          </ButtonLink>
        </section>
      )}
    </PaginaSeccion>
  );
}
