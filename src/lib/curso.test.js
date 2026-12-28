import { describe, expect, it } from 'vitest';
import { nombreArchivo, textoPdf } from './pdfApuntes';
import { apuntesPorLeccion, armarSecuencia, avance, datosVideo, datosVimeo, estadoSecuencia, hilos, limpiarPreguntas, mejoresIntentos, pasoSiguiente, urlReproductor, urlReproductorVimeo, validarTest, duracionTotal, enlaceWeb } from './curso';

describe('datosVideo (OneDrive)', () => {
  it('reconoce enlaces de OneDrive y arma el de inserción', () => {
    const od = 'https://1drv.ms/v/c/3c466660697661fa/IQD6YXZpYGZGIIA8654JAAAAAXUPUs5dXK2JbBBhDyqXJmo?e=hf1EgF';
    expect(datosVideo(od)).toEqual({ tipo: 'onedrive' });
    expect(urlReproductor(od)).toBe(od + '&embed=1');
    expect(datosVideo('https://vimeo.com/123456789')).toEqual({ tipo: 'vimeo', id: '123456789' });
    expect(datosVideo('https://drive.google.com/x')).toBeNull();
  });
  it('reconoce enlaces de YouTube', () => {
    expect(datosVideo('https://www.youtube.com/watch?v=1jLw6zGm76Q')).toEqual({ tipo: 'youtube', id: '1jLw6zGm76Q' });
    expect(datosVideo('https://youtu.be/1jLw6zGm76Q?t=3')).toEqual({ tipo: 'youtube', id: '1jLw6zGm76Q' });
    expect(datosVideo('youtube.com/shorts/1jLw6zGm76Q')).toEqual({ tipo: 'youtube', id: '1jLw6zGm76Q' });
    expect(datosVideo('https://youtube.com/watch?v=corto')).toBeNull();
  });
});

describe('datosVimeo', () => {
  it('reconoce los formatos habituales', () => {
    expect(datosVimeo('https://vimeo.com/123456789')).toEqual({ id: '123456789', hash: null });
    expect(datosVimeo('https://vimeo.com/123456789/ab12cd34ef')).toEqual({ id: '123456789', hash: 'ab12cd34ef' });
    expect(datosVimeo('https://player.vimeo.com/video/123456789?h=ab12cd34ef&badge=0')).toEqual({ id: '123456789', hash: 'ab12cd34ef' });
    expect(datosVimeo('vimeo.com/channels/staffpicks/123456789')).toEqual({ id: '123456789', hash: null });
    expect(datosVimeo('123456789')).toEqual({ id: '123456789', hash: null });
  });
  it('rechaza lo que no es de Vimeo', () => {
    expect(datosVimeo('https://youtube.com/watch?v=123456789')).toBeNull();
    expect(datosVimeo('https://vimeo.com/usuario')).toBeNull();
    expect(datosVimeo('')).toBeNull();
  });
  it('arma la URL del reproductor con el hash de privacidad', () => {
    expect(urlReproductorVimeo('https://vimeo.com/123456789/ab12cd34ef')).toBe('https://player.vimeo.com/video/123456789?h=ab12cd34ef&title=0&byline=0&portrait=0&dnt=1');
  });
});

describe('secuencia del curso', () => {
  const lecciones = [{ id: 'l1' }, { id: 'l2' }, { id: 'l3' }, { id: 'l4' }];
  const tests = [
    { id: 't1', despues_de: 'l2', obligatorio: true },
    { id: 't2', despues_de: 'l4', obligatorio: false },
  ];
  const items = armarSecuencia(lecciones, tests);

  it('ubica cada test justo después de su lección', () => {
    expect(items.map((i) => i.id)).toEqual(['l1', 'l2', 't1', 'l3', 'l4', 't2']);
    expect(items[2].numero).toBe(2);
  });

  it('un test obligatorio sin aprobar bloquea lo que sigue', () => {
    const pasos = estadoSecuencia(items, new Set(['l1', 'l2']), new Set());
    expect(pasos.map((p) => p.bloqueado)).toEqual([false, false, false, true, true, true]);
    expect(pasoSiguiente(pasos).id).toBe('t1');
    expect(avance(pasos)).toBe(33);
  });

  it('al aprobarlo se desbloquea el resto', () => {
    const pasos = estadoSecuencia(items, new Set(['l1', 'l2']), new Set(['t1']));
    expect(pasos.some((p) => p.bloqueado)).toBe(false);
    expect(pasoSiguiente(pasos).id).toBe('l3');
  });
});

describe('tests', () => {
  it('guarda el mejor intento y si alguna vez aprobó', () => {
    const r = mejoresIntentos([
      { test_id: 'a', puntaje: 40, aprobado: false },
      { test_id: 'a', puntaje: 80, aprobado: true },
      { test_id: 'a', puntaje: 60, aprobado: false },
    ]);
    expect(r.a).toEqual({ puntaje: 80, aprobado: true, intentos: 3 });
  });

  it('valida preguntas, opciones y respuesta correcta', () => {
    const base = { titulo: 'Test', despues_de: 'l1' };
    expect(validarTest({ ...base, preguntas: [] })).toEqual(['sin_preguntas']);
    expect(validarTest({ ...base, preguntas: [{ texto: '¿?', opciones: ['a', ''], correcta: 0 }] })).toEqual(['opciones:0']);
    expect(validarTest({ ...base, preguntas: [{ texto: '¿?', opciones: ['a', 'b', ''], correcta: 2 }] })).toEqual(['correcta:0']);
    expect(validarTest({ ...base, preguntas: [{ texto: '¿?', opciones: ['a', 'b'], correcta: 1 }] })).toEqual([]);
  });

  it('al limpiar opciones vacías la respuesta correcta sigue apuntando a la misma', () => {
    expect(limpiarPreguntas([{ texto: ' ¿? ', opciones: ['a', '', 'c'], correcta: 2 }])).toEqual([{ texto: '¿?', opciones: ['a', 'c'], correcta: 1 }]);
  });
});

it('agrupa respuestas bajo su comentario', () => {
  const r = hilos([
    { id: '1', creado_en: '2026-01-01', respuesta_a: null },
    { id: '2', creado_en: '2026-01-03', respuesta_a: null },
    { id: '3', creado_en: '2026-01-04', respuesta_a: '1' },
  ]);
  expect(r.map((c) => c.id)).toEqual(['2', '1']);
  expect(r[1].respuestas.map((c) => c.id)).toEqual(['3']);
});

describe('apuntesPorLeccion', () => {
  const pasos = [
    { tipo: 'leccion', id: 'l1', dato: { titulo: 'Presentación' } },
    { tipo: 'test', id: 't1', dato: { titulo: 'Test 1' } },
    { tipo: 'leccion', id: 'l2', dato: { titulo: 'Exportación directa' } },
    { tipo: 'leccion', id: 'l3', dato: { titulo: 'Sin apuntes' } },
  ];
  const apuntes = [
    { id: 'b', leccion_id: 'l2', texto: 'Incoterms FOB', creado_en: '2026-12-02' },
    { id: 'a', leccion_id: 'l2', texto: 'Café verde', creado_en: '2026-12-01' },
    { id: 'c', leccion_id: 'l1', texto: 'Objetivos', creado_en: '2026-12-03' },
  ];
  it('agrupa en el orden del curso, sin lecciones vacías', () => {
    const g = apuntesPorLeccion(pasos, apuntes);
    expect(g.map((x) => x.paso.id)).toEqual(['l1', 'l2']);
    expect(g[1].apuntes.map((a) => a.id)).toEqual(['a', 'b']);
  });
  it('busca sin importar tildes, también en el título de la lección', () => {
    expect(apuntesPorLeccion(pasos, apuntes, 'cafe').flatMap((x) => x.apuntes.map((a) => a.id))).toEqual(['a']);
    expect(apuntesPorLeccion(pasos, apuntes, 'EXPORTACION').flatMap((x) => x.apuntes.map((a) => a.id))).toEqual(['a', 'b']);
    expect(apuntesPorLeccion(pasos, apuntes, 'nada')).toEqual([]);
  });
});

describe('duracionTotal', () => {
  it('formatea minutos', () => {
    expect(duracionTotal(0)).toBe('');
    expect(duracionTotal(45)).toBe('45 min');
    expect(duracionTotal(120)).toBe('2 h');
    expect(duracionTotal(135)).toBe('2 h 15 min');
  });
});

describe('pdf de apuntes', () => {
  it('deja solo caracteres que la fuente del PDF puede dibujar', () => {
    expect(textoPdf('“Café” — señal… • ok 😀')).toBe('"Café" - señal... - ok ');
    expect(textoPdf('¿Año?\nlínea')).toBe('¿Año?\nlínea');
  });
  it('arma un nombre de archivo seguro', () => {
    expect(nombreArchivo('Apuntes Curso de Café', 'José Pérez')).toBe('apuntes-curso-de-cafe-jose-perez.pdf');
  });
});

describe('enlaceWeb', () => {
  it('acepta http(s) y completa https:// si falta', () => {
    expect(enlaceWeb(' https://drive.google.com/a?b=1 ')).toBe('https://drive.google.com/a?b=1');
    expect(enlaceWeb('HTTP://ejemplo.com/x')).toBe('http://ejemplo.com/x');
    expect(enlaceWeb('ejemplo.com/guia')).toBe('https://ejemplo.com/guia');
  });
  it('rechaza lo que no es una dirección web', () => {
    for (const v of ['', null, 'hola', 'dos palabras.com', 'javascript:alert(1)', 'https://']) expect(enlaceWeb(v)).toBeNull();
  });
});
