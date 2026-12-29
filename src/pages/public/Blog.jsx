import { useMemo, useState } from 'react';
import { useI18n } from '../../i18n/LanguageContext';
import PaginaSeccion from '../../components/public/PaginaSeccion';
import { useArticulos } from '../../components/blog/datosBlog';
import TarjetaArticulo from '../../components/blog/TarjetaArticulo';
import { Button } from '../../components/ui/Button';
import { Search } from '../../components/ui/Icons';
import { Animaciones, Aparecer } from '../../components/ui/Aparecer';
import { categoriasDe, filtrarArticulos } from '../../lib/blog';

const POR_PAGINA = 9;

function Filtro({ activo, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={
        'min-h-11 cursor-pointer rounded-full border px-4 text-[14px] font-semibold transition-colors ' +
        (activo ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink')
      }
    >
      {children}
    </button>
  );
}

// Blog: el artículo más reciente destacado y los demás en tarjetas, con filtro por categoría y búsqueda.
// Todo sale de lo que se publica en el panel (/admin/blog); las categorías son las de los artículos publicados.
export default function Blog() {
  const { t } = useI18n();
  const { lista, estado } = useArticulos();
  const [categoria, setCategoria] = useState('');
  const [texto, setTexto] = useState('');
  const [cuantos, setCuantos] = useState(POR_PAGINA);

  const categorias = useMemo(() => categoriasDe(lista), [lista]);
  const filtrados = useMemo(() => filtrarArticulos(lista, { categoria, texto }), [lista, categoria, texto]);
  const sinFiltro = !categoria && !texto.trim();
  const destacado = sinFiltro ? filtrados[0] : null;
  const resto = destacado ? filtrados.slice(1) : filtrados;

  const filtrar = (fn) => {
    fn();
    setCuantos(POR_PAGINA);
  };

  return (
    <Animaciones>
      <PaginaSeccion>
        <section className="mx-auto flex max-w-[1240px] flex-col gap-10 px-[22px] py-12 md:px-10 md:py-20">
          <header className="mx-auto flex max-w-[820px] flex-col items-center gap-4 text-center">
            <span className="text-[11px] font-medium tracking-[0.12em] text-clay uppercase md:text-[13px] md:tracking-[0.14em]">{t('blog.eyebrow')}</span>
            <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold tracking-[-0.015em] text-balance md:text-[46px]">{t('blog.titulo')}</h1>
            <p className="m-0 text-base leading-[1.6] text-muted md:text-[17px]">{t('blog.intro')}</p>
          </header>

          {estado === 'cargando' && (
            <div aria-busy="true" aria-label={t('blog.cargando')} role="status" className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[380px] animate-pulse rounded-[24px_24px_24px_6px] bg-mist-2" />
              ))}
            </div>
          )}
          {estado === 'error' && (
            <p role="alert" className="m-0 rounded-2xl bg-clay-bg p-6 text-center text-clay-ink">
              {t('blog.error')}
            </p>
          )}
          {estado === 'listo' && !lista.length && <p className="m-0 rounded-[24px_24px_24px_6px] bg-mist p-10 text-center text-muted">{t('blog.vacio')}</p>}

          {lista.length > 0 && (
            <>
              {lista.length > 1 && (
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div role="group" aria-label={t('blog.categorias')} className="flex flex-wrap gap-2">
                    {categorias.length > 0 && (
                      <Filtro activo={!categoria} onClick={() => filtrar(() => setCategoria(''))}>
                        {t('blog.todas')}
                      </Filtro>
                    )}
                    {categorias.map((c) => (
                      <Filtro key={c} activo={categoria === c} onClick={() => filtrar(() => setCategoria(c))}>
                        {c}
                      </Filtro>
                    ))}
                  </div>
                  <label className="relative w-full md:w-[280px] md:flex-none">
                    <span className="sr-only">{t('blog.buscar')}</span>
                    <Search size={17} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
                    <input type="search" value={texto} onChange={(e) => filtrar(() => setTexto(e.target.value))} placeholder={t('blog.buscar')} className="field box-border w-full pl-11" />
                  </label>
                </div>
              )}

              {destacado && <TarjetaArticulo articulo={destacado} destacada />}

              <p role="status" className={filtrados.length ? 'sr-only' : 'm-0 rounded-2xl bg-mist p-8 text-center text-muted'}>
                {filtrados.length ? t('blog.resultados', { n: filtrados.length }) : t('blog.sinResultados')}
              </p>

              {resto.length > 0 && (
                <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
                  {resto.slice(0, cuantos).map((a, i) => (
                    <Aparecer as="li" key={a.slug} retraso={(i % 3) * 0.08}>
                      <TarjetaArticulo articulo={a} />
                    </Aparecer>
                  ))}
                </ul>
              )}
              {resto.length > cuantos && (
                <Button variant="outline-ink" size="lg" className="self-center" onClick={() => setCuantos((n) => n + POR_PAGINA)}>
                  {t('blog.verMas')}
                </Button>
              )}
            </>
          )}
        </section>
      </PaginaSeccion>
    </Animaciones>
  );
}
