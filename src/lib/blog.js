// Reglas del blog que no dependen de React ni de la base: dirección, lectura del contenido y revisión para Google.
// El contenido es el JSON del editor (TipTap): { type: 'doc', content: [...] }.
import { RESPONSABLE } from '../config/legal';

export const RUTA_BLOG = '/blog';
export const rutaArticulo = (slug) => `${RUTA_BLOG}/${slug}`;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const esSlug = (s) => typeof s === 'string' && s.length <= 90 && SLUG.test(s);

/** "¿Cómo exportar café a EE. UU.?" → "como-exportar-cafe-a-ee-uu" (corta en palabra completa) */
export function crearSlug(texto, max = 75) {
  const s = (texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (s.length <= max) return s;
  const corte = s.lastIndexOf('-', max);
  return s.slice(0, corte > 0 ? corte : max);
}

/** Texto de un nodo, sin formato. */
export function textoDe(nodo) {
  if (!nodo) return '';
  if (nodo.type === 'text') return nodo.text || '';
  if (nodo.type === 'hardBreak') return ' ';
  const enLinea = nodo.type === 'paragraph' || nodo.type === 'heading';
  return (nodo.content || []).map(textoDe).join(enLinea ? '' : ' ');
}

export const contarPalabras = (doc) => textoDe(doc).split(/\s+/).filter(Boolean).length;
export const minutosLectura = (doc) => Math.min(240, Math.max(1, Math.round(contarPalabras(doc) / 200)));

/** Subtítulos del artículo, en orden, con un id único para enlazarlos (#ancla). */
export function encabezados(doc) {
  const usados = new Map();
  return (doc?.content || [])
    .filter((n) => n.type === 'heading' && textoDe(n).trim())
    .map((n) => {
      const texto = textoDe(n).trim();
      const base = crearSlug(texto, 60) || 'seccion';
      const veces = (usados.get(base) || 0) + 1;
      usados.set(base, veces);
      return { id: veces === 1 ? base : `${base}-${veces}`, texto, nivel: n.attrs?.level === 3 ? 3 : 2 };
    });
}

function nodosDe(doc, tipo) {
  const lista = [];
  const recorrer = (n) => {
    if (n.type === tipo) lista.push(n);
    n.content?.forEach(recorrer);
  };
  if (doc) recorrer(doc);
  return lista;
}

const PROPIO = RESPONSABLE.sitio.replace('https://www.', '');
/**
 * Dirección de un enlace del artículo, o null si no es segura (javascript:, data:…).
 * Las del propio sitio quedan como ruta ("/servicios") para abrirse sin recargar.
 */
export function enlaceSeguro(href) {
  const h = (href || '').trim();
  if (/^(#|\/(?![/\\]))/.test(h)) return h;
  if (/^[/\\]/.test(h)) return null; // "//otro-sitio.com"
  if (/^(mailto|tel):/i.test(h)) return h;
  let u;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(h) ? h : `https://${h}`);
  } catch {
    return null;
  }
  if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) return null;
  if (u.hostname.replace(/^www\./, '') === PROPIO) return u.pathname + u.search + u.hash;
  return u.href;
}

/** Fecha de Colombia, igual en el servidor y en el navegador: "29 de diciembre de 2026" */
export const fechaBlog = (iso, lang = 'es') =>
  iso ? new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { dateStyle: 'long', timeZone: 'America/Bogota' }).format(new Date(iso)) : '';

/** Otros artículos para seguir leyendo: primero los de la misma categoría. */
export function relacionados(lista, articulo, n = 3) {
  const otros = (lista || []).filter((a) => a.slug !== articulo.slug);
  const misma = (a) => !!a.categoria && a.categoria === articulo.categoria;
  return [...otros.filter(misma), ...otros.filter((a) => !misma(a))].slice(0, n);
}

const sinTildes = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function filtrarArticulos(lista, { categoria = '', texto = '' } = {}) {
  const q = sinTildes(texto.trim());
  return lista.filter((a) => (!categoria || a.categoria === categoria) && (!q || sinTildes(`${a.titulo} ${a.resumen} ${a.categoria || ''}`).includes(q)));
}

export const categoriasDe = (lista) => [...new Set(lista.map((a) => a.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

export const MIN_PALABRAS = 600;

/** Revisión del artículo para Google. [{ clave, ok }] — los textos están en i18n blogAdmin.revision. */
export function revisarSeo(a) {
  const titulo = (a.seo_titulo || a.titulo || '').trim();
  const descripcion = (a.seo_descripcion || a.resumen || '').trim();
  const imagenes = nodosDe(a.contenido, 'image');
  const enlaces = nodosDe(a.contenido, 'text').flatMap((n) => n.marks || []).filter((m) => m.type === 'link');
  return [
    { clave: 'titulo', ok: titulo.length >= 25 && titulo.length <= 65 },
    { clave: 'descripcion', ok: descripcion.length >= 110 && descripcion.length <= 165 },
    { clave: 'portada', ok: !!a.portada_url && !!a.portada_alt?.trim() },
    { clave: 'extension', ok: contarPalabras(a.contenido) >= MIN_PALABRAS },
    { clave: 'subtitulos', ok: encabezados(a.contenido).filter((h) => h.nivel === 2).length >= 2 },
    { clave: 'enlaces', ok: enlaces.some((m) => enlaceSeguro(m.attrs?.href)?.startsWith('/')) },
    { clave: 'imagenes', ok: imagenes.every((n) => n.attrs?.alt?.trim()) },
  ];
}

/** Qué falta para poder publicar (clave de i18n blogAdmin.errores) o null si está listo. */
export function faltaParaPublicar(a) {
  if ((a.titulo || '').trim().length < 3) return 'titulo';
  if (!esSlug(a.slug)) return 'slug';
  if (!(a.resumen || '').trim()) return 'resumen';
  if (!contarPalabras(a.contenido)) return 'contenido';
  return null;
}
