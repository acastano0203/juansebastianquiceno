import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// El Meta Pixel (index.html) registra un PageView solo al abrir el sitio. Como React Router cambia
// de página sin recargar, aquí se envía un PageView cada vez que cambia la ruta (no al cambiar solo el #ancla).
// La primera página no se repite: ya la registró el script del <head>.
export default function MetaPixelRutas() {
  const { pathname, search } = useLocation();
  const ultima = useRef(pathname + search);

  useEffect(() => {
    const actual = pathname + search;
    if (actual === ultima.current) return;
    ultima.current = actual;
    if (typeof window.fbq === 'function') window.fbq('track', 'PageView');
  }, [pathname, search]);

  return null;
}
