import { describe, expect, it } from 'vitest';
import { errorNota, pagoSinCompletar, telefonoInternacional, ultimoMotivo } from './notasProspecto';

describe('notas del prospecto', () => {
  it('pide la causa cuando no pagó, y el texto cuando hace falta', () => {
    expect(errorNota({ tipo: 'no_pago', motivo: null, texto: 'x' })).toBe('motivo');
    expect(errorNota({ tipo: 'no_pago', motivo: 'precio', texto: '' })).toBeNull();
    expect(errorNota({ tipo: 'no_pago', motivo: 'otro', texto: ' ' })).toBe('texto');
    expect(errorNota({ tipo: 'llamada', motivo: null, texto: '  ' })).toBe('texto');
    expect(errorNota({ tipo: 'llamada', motivo: null, texto: 'Llamar el lunes' })).toBeNull();
  });

  it('toma la causa más reciente', () => {
    expect(
      ultimoMotivo([
        { tipo: 'no_pago', motivo: 'tiempo', creado_en: '2026-12-20T10:00:00Z' },
        { tipo: 'no_pago', motivo: 'precio', creado_en: '2026-12-22T10:00:00Z' },
        { tipo: 'llamada', motivo: null, creado_en: '2026-12-23T10:00:00Z' },
      ]),
    ).toBe('precio');
    expect(ultimoMotivo([])).toBeNull();
  });

  it('distingue los pagos sin completar', () => {
    expect(['pendiente', 'abandonado', 'pagado', undefined].map((e) => pagoSinCompletar({ inscripcionEstado: e }))).toEqual([true, true, false, false]);
  });

  it('completa el indicativo de un celular colombiano', () => {
    expect(telefonoInternacional('321 455 6862')).toBe('573214556862');
    expect(telefonoInternacional('+57 321 455 6862')).toBe('573214556862');
    expect(telefonoInternacional('+1 305 555 0100')).toBe('13055550100');
    expect(telefonoInternacional(null)).toBe('');
  });
});
