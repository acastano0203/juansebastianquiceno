import { useI18n } from '../../i18n/LanguageContext';
import { RUTA_BLOG } from '../../lib/blog';
import { useArticulos } from './datosBlog';
import TarjetaArticulo from './TarjetaArticulo';
import { ButtonLink } from '../ui/Button';
import { ArrowRight } from '../ui/Icons';
import { Aparecer } from '../ui/Aparecer';

// Bloque de la portada: los 3 artículos más recientes. Sin artículos publicados no aparece.
export default function UltimosArticulos() {
  const { t } = useI18n();
  const { lista } = useArticulos(3);
  if (!lista.length) return null;
  return (
    <section aria-labelledby="ultimos-articulos" className="bg-mist">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-9 px-[22px] py-14 md:px-10 md:py-20">
        <Aparecer className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="flex max-w-[640px] flex-col gap-4">
            <span className="text-[11px] font-medium tracking-[0.12em] text-clay uppercase md:text-[13px] md:tracking-[0.14em]">{t('blog.eyebrow')}</span>
            <h2 id="ultimos-articulos" className="m-0 font-serif text-[32px] leading-[1.08] font-semibold tracking-[-0.015em] text-balance md:text-[44px]">
              {t('blog.portadaTitulo')}
            </h2>
          </div>
          <ButtonLink to={RUTA_BLOG} variant="outline-ink" size="lg" className="self-start md:self-auto">
            {t('blog.verTodos')}
            <ArrowRight />
          </ButtonLink>
        </Aparecer>
        <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
          {lista.map((a, i) => (
            <Aparecer as="li" key={a.slug} retraso={i * 0.1}>
              <TarjetaArticulo articulo={a} nivel="h3" />
            </Aparecer>
          ))}
        </ul>
      </div>
    </section>
  );
}
