import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useI18n } from '../../i18n/LanguageContext';
import { seoDe } from '../../config/seo';
import { RUTA_BLOG } from '../../lib/blog';

function aplicar({ titulo, canonica, datos, etiquetas }) {
  document.title = titulo;
  document.head.querySelectorAll('[data-seo]').forEach((n) => n.remove());
  const poner = (tag, attrs, texto) => {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    n.setAttribute('data-seo', '');
    if (texto) n.textContent = texto;
    document.head.appendChild(n);
  };
  etiquetas.forEach(([atributo, nombre, content]) => poner('meta', { [atributo]: nombre, content }));
  if (canonica) poner('link', { rel: 'canonical', href: canonica });
  if (datos) poner('script', { type: 'application/ld+json' }, JSON.stringify(datos));
}

/** Etiquetas de una página cuyos datos vienen de la base (un artículo). null: todavía cargando, no se toca nada. */
export function useSeo(seo) {
  const clave = seo && JSON.stringify(seo);
  useEffect(() => {
    if (clave) aplicar(JSON.parse(clave));
  }, [clave]);
}

// Mantiene al día el <head> (título, descripción, canónica…) al cambiar de página o de idioma sin recargar.
// La primera página ya trae estas etiquetas en el HTML (scripts/prerender.mjs); aquí se reemplazan por las actuales.
// Los artículos del blog ponen las suyas (useSeo en BlogArticulo.jsx).
export default function Seo() {
  const { pathname } = useLocation();
  const { lang } = useI18n();

  useEffect(() => {
    if (!pathname.startsWith(`${RUTA_BLOG}/`)) aplicar(seoDe(pathname, lang));
  }, [pathname, lang]);

  return null;
}
