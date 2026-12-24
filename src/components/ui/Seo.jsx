import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useI18n } from '../../i18n/LanguageContext';
import { seoDe } from '../../config/seo';

// Mantiene al día el <head> (título, descripción, canónica…) al cambiar de página o de idioma sin recargar.
// La primera página ya trae estas etiquetas en el HTML (scripts/prerender.mjs); aquí se reemplazan por las actuales.
export default function Seo() {
  const { pathname } = useLocation();
  const { lang } = useI18n();

  useEffect(() => {
    const { titulo, canonica, datos, etiquetas } = seoDe(pathname, lang);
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
  }, [pathname, lang]);

  return null;
}
