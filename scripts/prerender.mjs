// Último paso de `npm run build`: escribe en dist/ el HTML completo de cada página pública (con su título,
// descripción y contenido), los sitemaps y la página base para lo privado.
//   dist/index.html, dist/servicios/index.html…  páginas de src/config/seo.js (menos las dinámicas: el blog)
//   dist/app.html   panel, aula y demás rutas privadas (vercel.json las envía aquí): vacía y con noindex
//   dist/404.html   Vercel la entrega con estado 404 en direcciones que no existen
//   dist/sitemap.xml          índice: apunta a los dos siguientes
//   dist/sitemap-paginas.xml  páginas fijas (sitemap-blog.xml lo genera la función del blog con los artículos)
//   dist-blog/plantilla.html  base con la que api/blog.js arma el blog en cada visita
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

// React en modo producción: más rápido y sin avisos de desarrollo
process.env.NODE_ENV = 'production';

// Sin esto, los bloques que aparecen al hacer scroll saldrían visibles, y al arrancar React parpadearían.
globalThis.IntersectionObserver ??= class {};

const raiz = new URL('../', import.meta.url);
const dist = new URL('dist/', raiz);
const ssr = new URL('dist-ssr/', raiz);

const { PAGINAS_SEO, SITIO, armarHtml, renderizar, revisarPlantilla, seoDe } = await import(new URL('entry-server.js', ssr));
const plantilla = await readFile(new URL('index.html', dist), 'utf8');
revisarPlantilla(plantilla);
await writeFile(new URL('dist-blog/plantilla.html', raiz), plantilla);

const rutas = Object.keys(PAGINAS_SEO).filter((r) => !PAGINAS_SEO[r].dinamica);
for (const ruta of rutas) {
  const html = renderizar(ruta);
  if (!html.includes('<h1')) throw new Error(`${ruta}: el HTML generado no tiene <h1>`);
  const carpeta = new URL(`.${ruta === '/' ? '' : ruta}/`, dist);
  await mkdir(carpeta, { recursive: true });
  await writeFile(new URL('index.html', carpeta), armarHtml(plantilla, seoDe(ruta), html));
}

const base = armarHtml(plantilla, seoDe('/404'), '');
await writeFile(new URL('app.html', dist), base);
await writeFile(new URL('404.html', dist), base);

const XMLNS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
await writeFile(
  new URL('sitemap-paginas.xml', dist),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset ${XMLNS}>
${rutas.map((r) => `  <url><loc>${SITIO}${r}</loc></url>`).join('\n')}
</urlset>
`,
);
await writeFile(
  new URL('sitemap.xml', dist),
  `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex ${XMLNS}>
  <sitemap><loc>${SITIO}/sitemap-paginas.xml</loc></sitemap>
  <sitemap><loc>${SITIO}/sitemap-blog.xml</loc></sitemap>
</sitemapindex>
`,
);

await rm(ssr, { recursive: true });
console.log(`Prerender: ${rutas.length} páginas, sitemaps, app.html, 404.html y la plantilla del blog`);
