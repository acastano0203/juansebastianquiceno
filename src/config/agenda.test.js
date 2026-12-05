import { describe, expect, it } from 'vitest';
import { diaReservable, proximoDiaHabil, ultimoDiaReservable, ymdDe } from './agenda';

// Jueves 3 de diciembre de 2026, 10:00 a. m. en Colombia
const ahora = new Date('2026-12-03T10:00:00-05:00');
const dia = (ymd) => new Date(ymd + 'T12:00:00');

describe('calendario de la agenda', () => {
  it('el primer día reservable es el siguiente día hábil', () => {
    expect(ymdDe(proximoDiaHabil(ahora))).toBe('2026-12-04');
    expect(diaReservable(dia('2026-12-03'), ahora)).toBe(false);
    expect(diaReservable(dia('2026-12-04'), ahora)).toBe(true);
  });

  it('no deja reservar fines de semana ni festivos', () => {
    expect(diaReservable(dia('2026-12-05'), ahora)).toBe(false); // sábado
    expect(diaReservable(dia('2026-12-06'), ahora)).toBe(false); // domingo
    expect(diaReservable(dia('2026-12-08'), ahora)).toBe(false); // Inmaculada Concepción
    expect(diaReservable(dia('2026-12-09'), ahora)).toBe(true);
  });

  it('el siguiente día hábil salta festivos', () => {
    expect(ymdDe(proximoDiaHabil(new Date('2026-12-07T10:00:00-05:00')))).toBe('2026-12-09');
  });

  it('respeta la ventana de reserva', () => {
    expect(ymdDe(ultimoDiaReservable(ahora))).toBe('2027-02-01');
    expect(diaReservable(dia('2027-02-01'), ahora)).toBe(true);
    expect(diaReservable(dia('2027-02-02'), ahora)).toBe(false);
  });
});
