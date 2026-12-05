import { describe, expect, it } from 'vitest';
import { estadoHerramientas } from './herramientas';

const ahora = new Date('2026-12-05T12:00:00Z');

describe('acceso a las herramientas del aula', () => {
  it('dentro de los 3 meses tiene acceso y cuenta los días que faltan', () => {
    const e = estadoHerramientas({ herramientasHasta: '2027-03-01T12:00:00Z' }, ahora);
    expect(e.acceso).toBe(true);
    expect(e.dias).toBe(86);
  });

  it('vencido no tiene acceso', () => {
    const e = estadoHerramientas({ herramientasHasta: '2026-12-01T00:00:00Z' }, ahora);
    expect(e).toMatchObject({ acceso: false, dias: 0 });
  });

  it('el equipo siempre entra', () => {
    expect(estadoHerramientas({ equipo: true, herramientasHasta: '2020-01-01T00:00:00Z' }, ahora).acceso).toBe(true);
  });

  it('sin fecha (migración pendiente) no bloquea', () => {
    expect(estadoHerramientas({ herramientasHasta: null }, ahora)).toMatchObject({ acceso: true, hasta: null });
  });
});
