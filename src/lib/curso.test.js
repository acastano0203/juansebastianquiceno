import { describe, expect, it } from 'vitest';
import { armarSecuencia, avance, datosVideo, datosVimeo, estadoSecuencia, hilos, limpiarPreguntas, mejoresIntentos, pasoSiguiente, urlReproductor, urlReproductorVimeo, validarTest } from './curso';

describe('datosVideo (OneDrive)', () => {
  it('reconoce enlaces de OneDrive y arma el de inserción', () => {
    const od = 'https://1drv.ms/v/c/3c466660697661fa/IQD6YXZpYGZGIIA8654JAAAAAXUPUs5dXK2JbBBhDyqXJmo?e=hf1EgF';
    expect(datosVideo(od)).toEqual({ tipo: 'onedrive' });
    expect(urlReproductor(od)).toBe(od + '&embed=1');
    expect(datosVideo('https://vimeo.com/123456789')).toEqual({ tipo: 'vimeo', id: '123456789' });
    expect(datosVideo('https://drive.google.com/x')).toBeNull();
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
