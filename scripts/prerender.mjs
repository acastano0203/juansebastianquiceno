// Último paso de `npm run build`: escribe en dist/ el HTML completo de cada página pública (con su título,
// descripción y contenido), el sitemap y la página base para lo privado.
//   dist/index.html, dist/servicios/index.html…  páginas de src/config/seo.js
//   dist/app.html   panel, aula y demás rutas privadas (vercel.json las envía aquí): vacía y con noindex
//   dist/404.html   Vercel la entrega con estado 404 en direcciones que no existen
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

// React en modo producción: más rápido y sin avisos de desarrollo
process.env.NODE_ENV = 'production';

// Sin esto, los bloques que aparecen al hacer scroll saldrían visibles, y al arrancar React parpadearían.
globalThis.IntersectionObserver ??= class {};

const raiz = new URL('../', import.meta.url);
const dist = new URL('dist/', raiz);
const ssr = new URL('dist-ssr/', raiz);

const { PAGINAS_SEO, SITIO, renderizar, seoDe } = await import(new URL('entry-server.js', ssr));
const plantilla = await readFile(new URL('index.html', dist), 'utf8');

const TITULO = /<title>[^<]*<\/title>/;
const RAIZ = '<div id="root"></div>';
if (!TITULO.test(plantilla) || !plantilla.includes(RAIZ)) throw new Error('index.html cambió: no encuentro <title> o <div id="root"></div>');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function pagina(ruta, contenido) {
  const { titulo, canonica, datos, etiquetas } = seoDe(ruta);
  const cabeza = [
    `<title>${esc(titulo)}</title>`,
    ...etiquetas.map(([atributo, nombre, valor]) => `<meta ${atributo}="${nombre}" content="${esc(valor)}" data-seo />`),
    canonica && `<link rel="canonical" href="${canonica}" data-seo />`,
    datos && `<script type="application/ld+json" data-seo>${JSON.stringify(datos).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean);
  return plantilla.replace(TITULO, () => cabeza.join('\n    ')).replace(RAIZ, () => `<div id="root">${contenido}</div>`);
}

const rutas = Object.keys(PAGINAS_SEO);
for (const ruta of rutas) {
  const html = renderizar(ruta);
  if (!html.includes('<h1')) throw new Error(`${ruta}: el HTML generado no tiene <h1>`);
  const carpeta = new URL(`.${ruta === '/' ? '' : ruta}/`, dist);
  await mkdir(carpeta, { recursive: true });
  await writeFile(new URL('index.html', carpeta), pagina(ruta, html));
}

const base = pagina('/404', '');
await writeFile(new URL('app.html', dist), base);
await writeFile(new URL('404.html', dist), base);

await writeFile(
  new URL('sitemap.xml', dist),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rutas.map((r) => `  <url><loc>${SITIO}${r}</loc></url>`).join('\n')}
</urlset>
`,
);

await rm(ssr, { recursive: true });
console.log(`Prerender: ${rutas.length} páginas, sitemap.xml, app.html y 404.html`);
