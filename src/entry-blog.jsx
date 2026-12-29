import { renderToString } from 'react-dom/server';
import { Route, Routes } from 'react-router-dom';
import { StaticRouter } from 'react-router-dom/server';
import { AuthProvider } from './lib/AuthContext';
import { LeadsProvider } from './data/LeadsContext';
import { LanguageProvider } from './i18n/LanguageContext';
import { BlogInicial } from './components/blog/datosBlog';
import Blog from './pages/public/Blog';
import BlogArticulo from './pages/public/BlogArticulo';
import { SITIO, seoArticulo, seoDe } from './config/seo';
import { esSlug, RUTA_BLOG, rutaArticulo } from './lib/blog';
import { armarHtml } from './lib/htmlPagina';
import { leerArticulo, listarPublicados } from './services/blog';

// La función api/blog.js usa este archivo para responder cada visita al blog (en español, como el resto del HTML
// que recibe Google). Mismos proveedores que main.jsx, pero solo las páginas del blog para que arranque rápido.

// Igual que en scripts/prerender.mjs: sin esto lo que aparece al hacer scroll saldría visible y parpadearía al arrancar
globalThis.IntersectionObserver ??= class {};

const HTML = 'text/html; charset=utf-8';

const dibujar = (ruta, datos) =>
  renderToString(
    <StaticRouter location={ruta}>
      <LanguageProvider>
        <AuthProvider>
          <LeadsProvider>
            <BlogInicial.Provider value={datos}>
              <Routes>
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogArticulo />} />
              </Routes>
            </BlogInicial.Provider>
          </LeadsProvider>
        </AuthProvider>
      </LanguageProvider>
    </StaticRouter>,
  );

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

async function sitemap() {
  const lista = await listarPublicados(5000);
  const url = (ruta, fecha) => `  <url><loc>${SITIO}${ruta}</loc>${fecha ? `<lastmod>${xml(fecha)}</lastmod>` : ''}</url>`;
  const ultima = lista.map((a) => a.actualizado_en).sort().at(-1);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[url(RUTA_BLOG, ultima), ...lista.map((a) => url(rutaArticulo(a.slug), a.actualizado_en))].join('\n')}
</urlset>
`;
}

/** { estado, tipo, cuerpo, guardar } para /blog (sin slug), /blog/<slug> o el sitemap del blog. */
export async function responder({ slug, sitemap: esSitemap } = {}, plantilla) {
  try {
    if (esSitemap) return { estado: 200, tipo: 'application/xml; charset=utf-8', cuerpo: await sitemap(), guardar: true };
    if (slug === undefined) {
      const datos = { lista: await listarPublicados() };
      return { estado: 200, tipo: HTML, cuerpo: armarHtml(plantilla, seoDe(RUTA_BLOG), dibujar(RUTA_BLOG, datos), datos), guardar: true };
    }
    const [articulo, lista] = esSlug(slug) ? await Promise.all([leerArticulo(slug), listarPublicados(60)]) : [null, []];
    const datos = { articulo, slug: String(slug), lista };
    const cuerpo = armarHtml(plantilla, seoArticulo(articulo), dibujar(rutaArticulo(encodeURIComponent(slug)), datos), articulo ? datos : null);
    return { estado: articulo ? 200 : 404, tipo: HTML, cuerpo, guardar: true };
  } catch (e) {
    // La base no respondió: 503 le dice a Google que vuelva más tarde (no borra la página). En el navegador
    // la página se abre igual y vuelve a pedir los artículos.
    console.error('blog', e);
    if (esSitemap) return { estado: 503, tipo: 'text/plain; charset=utf-8', cuerpo: 'No disponible', guardar: false };
    const seo = { ...seoDe(RUTA_BLOG), canonica: null, datos: null };
    return { estado: 503, tipo: HTML, cuerpo: armarHtml(plantilla, seo, ''), guardar: false };
  }
}
