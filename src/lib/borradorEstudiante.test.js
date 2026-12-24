import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ESTUDIANTE_VACIO, borrarBorrador, guardarBorrador, leerBorrador } from './borradorEstudiante';

const ana = { ...ESTUDIANTE_VACIO, nombre: 'Ana', monto: '450' };

describe('borrador de nuevo estudiante', () => {
  beforeEach(() => {
    const m = new Map();
    vi.stubGlobal('sessionStorage', { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) });
  });

  it('recupera lo escrito y si la ventana estaba abierta', () => {
    guardarBorrador(ana, true);
    expect(leerBorrador()).toEqual({ datos: ana, abierto: true });
    guardarBorrador(ana, false);
    expect(leerBorrador().abierto).toBe(false);
  });

  it('no guarda un formulario sin tocar, y se puede borrar', () => {
    guardarBorrador(ESTUDIANTE_VACIO, true);
    expect(leerBorrador()).toBeNull();
    guardarBorrador(ana, true);
    borrarBorrador();
    expect(leerBorrador()).toBeNull();
  });

  it('ignora datos dañados y no falla sin almacenamiento', () => {
    sessionStorage.setItem('jsq.borrador.estudiante.v1', '{mal');
    expect(leerBorrador()).toBeNull();
    vi.stubGlobal('sessionStorage', undefined);
    expect(() => guardarBorrador(ana, true)).not.toThrow();
    expect(leerBorrador()).toBeNull();
  });
});
