import { describe, expect, it } from 'vitest';
import { contarPalabras, crearSlug, encabezados, enlaceSeguro, esSlug, faltaParaPublicar, filtrarArticulos, relacionados, revisarSeo } from './blog';
import { armarHtml, revisarPlantilla } from './htmlPagina';
import { seoArticulo, tituloArticulo } from '../config/seo';

const texto = (t, marks) => ({ type: 'text', text: t, ...(marks ? { marks } : {}) });
const p = (...h) => ({ type: 'paragraph', content: h });
const h = (level, t) => ({ type: 'heading', attrs: { level }, content: [texto(t)] });
const doc = (...content) => ({ type: 'doc', content });

const ARTICULO = {
  slug: 'exportar-cafe',
  titulo: 'Cómo exportar café',
  resumen: 'Los pasos.',
  categoria: 'Café',
  publicado_en: '2026-12-29T15:00:00Z',
  actualizado_en: '2026-12-30T15:00:00Z',
  contenido: doc(p(texto('Hola mundo'))),
};

describe('dirección del artículo', () => {
  it('quita tildes, signos y espacios', () => {
    expect(crearSlug('¿Cómo exportar café a EE. UU.? Año 2027')).toBe('como-exportar-cafe-a-ee-uu-ano-2027');
    expect(crearSlug('¡¿?!')).toBe('');
  });
  it('corta en palabra completa y siempre es válida', () => {
    const s = crearSlug('palabra '.repeat(30));
    expect(s.length).toBeLessThanOrEqual(75);
    expect(s.endsWith('palabra')).toBe(true);
    expect(esSlug(s)).toBe(true);
  });
  it('rechaza direcciones inválidas', () => {
    for (const s of ['', 'Hola', 'a--b', '-a', 'a/b', '../x', undefined, ['a']]) expect(esSlug(s)).toBe(false);
  });
});

describe('contenido', () => {
  it('los subtítulos repetidos tienen anclas distintas y los vacíos no cuentan', () => {
    const d = doc(h(2, 'Costos'), h(3, 'Costos'), { type: 'heading', attrs: { level: 2 } }, h(2, '¿?'));
    expect(encabezados(d).map((x) => x.id)).toEqual(['costos', 'costos-2', 'seccion']);
  });
  it('cuenta palabras sin partir las que tienen formato a la mitad', () => {
    expect(contarPalabras(doc(p(texto('expor'), texto('tar', [{ type: 'bold' }]), texto(' café')), p(texto('ya'))))).toBe(3);
  });
  it('solo acepta enlaces seguros; los del sitio quedan como ruta', () => {
    expect(enlaceSeguro('javascript:alert(1)')).toBeNull();
    expect(enlaceSeguro(' JaVaScRiPt:alert(1)')).toBeNull();
    expect(enlaceSeguro('data:text/html,x')).toBeNull();
    expect(enlaceSeguro('//malo.com')).toBeNull();
    expect(enlaceSeguro('hola')).toBeNull();
    expect(enlaceSeguro('https://www.juansebastianquiceno.com/servicios#a')).toBe('/servicios#a');
    expect(enlaceSeguro('dian.gov.co')).toBe('https://dian.gov.co/');
    expect(enlaceSeguro('/sedes')).toBe('/sedes');
  });
});

describe('listas', () => {
  const lista = [
    { slug: 'a', titulo: 'Logística', resumen: '', categoria: 'X' },
    { slug: 'b', titulo: 'Café', resumen: '', categoria: 'Café' },
    { slug: 'exportar-cafe', titulo: 'C', resumen: '', categoria: 'Café' },
  ];
  it('busca sin importar tildes ni mayúsculas', () => {
    expect(filtrarArticulos(lista, { texto: 'LOGISTICA' }).map((a) => a.slug)).toEqual(['a']);
    expect(filtrarArticulos(lista, { categoria: 'Café' })).toHaveLength(2);
  });
  it('relacionados: misma categoría primero, sin el actual', () => {
    expect(relacionados(lista, ARTICULO).map((a) => a.slug)).toEqual(['b', 'a']);
  });
});

describe('publicar y Google', () => {
  it('dice qué falta', () => {
    expect(faltaParaPublicar(ARTICULO)).toBeNull();
    expect(faltaParaPublicar({ ...ARTICULO, resumen: ' ' })).toBe('resumen');
    expect(faltaParaPublicar({ ...ARTICULO, contenido: doc({ type: 'paragraph' }) })).toBe('contenido');
  });
  it('la revisión reconoce un enlace interno', () => {
    const ok = (a, c) => revisarSeo(a).find((r) => r.clave === c).ok;
    expect(ok(ARTICULO, 'enlaces')).toBe(false);
    expect(ok({ ...ARTICULO, contenido: doc(p(texto('ver', [{ type: 'link', attrs: { href: '/servicios' } }]))) }, 'enlaces')).toBe(true);
  });
  it('etiquetas del artículo', () => {
    const s = seoArticulo(ARTICULO);
    expect(s.canonica).toBe('https://www.juansebastianquiceno.com/blog/exportar-cafe');
    expect(s.etiquetas).toContainEqual(['property', 'og:type', 'article']);
    expect(s.datos['@graph'][0]).toMatchObject({ '@type': 'BlogPosting', headline: 'Cómo exportar café', datePublished: ARTICULO.publicado_en });
    expect(tituloArticulo(ARTICULO)).toBe('Cómo exportar café | Juan Sebastián Quiceno');
    expect(tituloArticulo({ titulo: 'x'.repeat(60) })).toBe('x'.repeat(60));
    expect(seoArticulo(null).etiquetas).toEqual([['name', 'robots', 'noindex']]);
  });
  it('el HTML no se rompe con texto escrito en un artículo', () => {
    const plantilla = '<head><title>x</title></head><body><div id="root"></div></body>';
    expect(() => revisarPlantilla('<div>')).toThrow();
    const malo = { ...ARTICULO, titulo: '</title><script>alert("1")</script> $&' };
    const html = armarHtml(plantilla, seoArticulo(malo), 'C$&', { articulo: malo });
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('<div id="root">C$&</div>');
    const inicial = html.match(/id="datos-blog">(.*?)<\/script>/)[1];
    expect(JSON.parse(inicial).articulo.titulo).toBe(malo.titulo);
  });
});
