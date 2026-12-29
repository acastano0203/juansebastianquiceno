import { createContext, useContext, useEffect, useState } from 'react';
import { leerArticulo, listarPublicados } from '../../services/blog';

// Datos con los que el servidor dibujó la página: { lista } o { articulo, slug, lista }. Llegan dentro del HTML
// (<script id="datos-blog">) para que la primera pantalla no aparezca vacía. Al navegar sin recargar no hay.
export const BlogInicial = createContext(null);

export function leerDatosIniciales() {
  try {
    return JSON.parse(document.getElementById('datos-blog')?.textContent || 'null');
  } catch {
    return null;
  }
}

/**
 * Artículos publicados: { lista, estado: 'cargando' | 'listo' | 'error' }. Aunque ya vengan en el HTML se vuelven a
 * pedir (esa copia puede tener unos minutos): lo que se publica o se retira en el panel se ve de una vez.
 */
export function useArticulos(limite) {
  const inicial = useContext(BlogInicial);
  const [r, setR] = useState(() => (inicial?.lista ? { lista: inicial.lista, estado: 'listo' } : { lista: [], estado: 'cargando' }));

  useEffect(() => {
    let vivo = true;
    listarPublicados(limite).then(
      (lista) => vivo && setR({ lista, estado: 'listo' }),
      () => vivo && setR((x) => (x.estado === 'listo' ? x : { lista: [], estado: 'error' })),
    );
    return () => {
      vivo = false;
    };
  }, [limite]);
  return r;
}

/** Un artículo por su dirección: { articulo (null si no existe), estado }. */
export function useArticulo(slug) {
  const inicial = useContext(BlogInicial);
  const [r, setR] = useState(() => (inicial?.slug === slug ? { slug, articulo: inicial.articulo, estado: 'listo' } : null));

  useEffect(() => {
    let vivo = true;
    leerArticulo(slug).then(
      (articulo) => vivo && setR({ slug, articulo, estado: 'listo' }),
      () => vivo && setR((x) => (x?.slug === slug && x.estado === 'listo' ? x : { slug, articulo: null, estado: 'error' })),
    );
    return () => {
      vivo = false;
    };
  }, [slug]);
  // Al pasar de un artículo a otro, el anterior no se muestra bajo la dirección nueva
  return r?.slug === slug ? r : { articulo: null, estado: 'cargando' };
}
