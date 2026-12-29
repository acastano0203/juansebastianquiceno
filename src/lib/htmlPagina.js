// Arma el HTML de una página a partir de dist/index.html: etiquetas del <head> y contenido ya dibujado.
// Lo usan la compilación (scripts/prerender.mjs) y la función del blog (src/entry-blog.jsx).
const TITULO = /<title>[^<]*<\/title>/;
const RAIZ = '<div id="root"></div>';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// Dentro de <script>, un "</script>" escrito en un artículo no debe cerrar la etiqueta
const json = (d) => JSON.stringify(d).replace(/</g, '\\u003c');

export function revisarPlantilla(plantilla) {
  if (!TITULO.test(plantilla) || !plantilla.includes(RAIZ)) throw new Error('index.html cambió: no encuentro <title> o <div id="root"></div>');
}

/** datosBlog: artículos con los que se dibujó, para que el navegador arranque con ellos (components/blog/datosBlog.js). */
export function armarHtml(plantilla, { titulo, canonica, datos, etiquetas }, contenido, datosBlog) {
  const cabeza = [
    `<title>${esc(titulo)}</title>`,
    ...etiquetas.map(([atributo, nombre, valor]) => `<meta ${atributo}="${nombre}" content="${esc(valor)}" data-seo />`),
    canonica && `<link rel="canonical" href="${esc(canonica)}" data-seo />`,
    datos && `<script type="application/ld+json" data-seo>${json(datos)}</script>`,
  ].filter(Boolean);
  const inicial = datosBlog ? `<script type="application/json" id="datos-blog">${json(datosBlog)}</script>` : '';
  return plantilla.replace(TITULO, () => cabeza.join('\n    ')).replace(RAIZ, () => `<div id="root">${contenido}</div>${inicial}`);
}
