// Función de Vercel: entrega /blog, /blog/<artículo> y /sitemap-blog.xml con el HTML completo (vercel.json las envía
// aquí). Así un artículo publicado en el panel sale en el sitio y lo lee Google sin volver a compilar.
// dist-blog/ se genera con `npm run build` a partir de src/entry-blog.jsx.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { responder } from '../dist-blog/entry-blog.js';

const plantilla = readFileSync(join(process.cwd(), 'dist-blog', 'plantilla.html'), 'utf8');

export default async function handler(req, res) {
  const { estado, tipo, cuerpo, guardar } = await responder(req.query, plantilla);
  res.statusCode = estado;
  res.setHeader('Content-Type', tipo);
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  // Vercel guarda la respuesta 1 minuto; después entrega la guardada mientras prepara la nueva
  res.setHeader('Vercel-CDN-Cache-Control', guardar ? 's-maxage=60, stale-while-revalidate=86400' : 'no-store');
  if (estado === 503) res.setHeader('Retry-After', '120');
  res.end(cuerpo);
}
