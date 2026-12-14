import { describe, expect, it } from 'vitest';
import { FACTOR_SACO_70, LIBRAS_SACO_70, precioLibraCop, precioSacoCop } from './precioCafe';

describe('liquidador del precio del café', () => {
  it('un saco de 70 kg son ~154,32 lb, y el factor de liquidación ~1,5432', () => {
    expect(LIBRAS_SACO_70).toBeCloseTo(154.32, 2);
    expect(FACTOR_SACO_70).toBeCloseTo(1.54322, 4);
  });

  it('ejemplo: (380 + 135) ¢/lb con TRM 3.490,60 → COP 17.977 por libra', () => {
    expect(Math.round(precioLibraCop(380, 135, 3490.6))).toBe(17977);
  });

  it('el mismo ejemplo × 1,54322 da el precio del saco de 70 kg, y ÷ 154,32 lb vuelve a la libra', () => {
    const saco = precioSacoCop(380, 135, 3490.6);
    expect(saco).toBeCloseTo(515 * 1.54322 * 3490.6, -2);
    expect(Math.round(saco / LIBRAS_SACO_70)).toBe(17977);
  });
});
