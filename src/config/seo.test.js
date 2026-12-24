import { describe, expect, it } from 'vitest';
import { ENLACES_SITIO } from './menu';
import { PAGINAS_SEO, seoDe } from './seo';

const paginas = Object.entries(PAGINAS_SEO);

describe('SEO de las páginas públicas', () => {
  it('toda página del menú tiene título y descripción', () => {
    for (const { to } of ENLACES_SITIO) expect(PAGINAS_SEO[to], to).toBeDefined();
  });

  it('títulos y descripciones son únicos y de un largo que Google muestra casi completo', () => {
    for (const lang of ['es', 'en']) {
      expect(new Set(paginas.map(([, p]) => p[lang].titulo)).size).toBe(paginas.length);
      expect(new Set(paginas.map(([, p]) => p[lang].descripcion)).size).toBe(paginas.length);
      for (const [ruta, p] of paginas) {
        expect(p[lang].titulo.length, ruta).toBeLessThanOrEqual(75);
        expect(p[lang].descripcion.length, ruta).toBeLessThanOrEqual(170);
      }
    }
  });

  it('lo privado y lo desconocido no se indexa', () => {
    for (const ruta of ['/admin', '/aula/ingresar', '/curso-exportacion-cafe/gracias', '/academia', '/no-existe']) {
      expect(seoDe(ruta).etiquetas).toContainEqual(['name', 'robots', 'noindex']);
      expect(seoDe(ruta).canonica).toBeNull();
    }
  });

  it('la canónica no lleva barra final, salvo la portada', () => {
    expect(seoDe('/servicios/').canonica).toBe('https://www.juansebastianquiceno.com/servicios');
    expect(seoDe('/').canonica).toBe('https://www.juansebastianquiceno.com/');
  });
});
