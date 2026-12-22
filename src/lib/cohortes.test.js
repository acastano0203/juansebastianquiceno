import { describe, expect, it } from 'vitest';
import { archivoIcs, bloquesHoras, claveAgendada, enlaceGoogleCalendar, enlaceValido, estadoSesion, localAUtc, proximaSesion, utcALocal } from './cohortes';

const sesion = (inicia_en, extra = {}) => ({ id: inicia_en, inicia_en, duracion_min: 90, tema: 'Incoterms', modalidad: 'en_vivo', ...extra });

describe('zonas horarias de las cohortes', () => {
  it('convierte la hora de Bogotá a UTC y de vuelta', () => {
    expect(localAUtc('2026-12-30T15:00', 'America/Bogota')).toBe('2026-12-30T20:00:00.000Z');
    expect(utcALocal('2026-12-30T20:00:00.000Z', 'America/Bogota')).toBe('2026-12-30T15:00');
  });

  it('respeta el horario de verano de Madrid', () => {
    expect(localAUtc('2027-01-15T10:00', 'Europe/Madrid')).toBe('2027-01-15T09:00:00.000Z');
    expect(localAUtc('2027-07-15T10:00', 'Europe/Madrid')).toBe('2027-07-15T08:00:00.000Z');
  });

  it('rechaza valores vacíos o mal formados', () => {
    expect(localAUtc('', 'America/Bogota')).toBeNull();
    expect(localAUtc('30/12/2026 15:00', 'America/Bogota')).toBeNull();
    expect(utcALocal(null)).toBe('');
  });
});

describe('horas que se ofrecen', () => {
  it('van cada 30 minutos de 6:00 a 21:30, sin repetir', () => {
    const horas = bloquesHoras().flatMap((b) => b.horas);
    expect(horas).toHaveLength(32);
    expect(new Set(horas).size).toBe(32);
    expect([horas[0], horas[1], horas.at(-1)]).toEqual(['06:00', '06:30', '21:30']);
    expect(bloquesHoras()[1].horas[0]).toBe('12:00');
  });
});

describe('sesiones ya agregadas al calendario', () => {
  it('deja de contar como agregada si cambia el horario, no si cambia el tema', () => {
    const s = sesion('2026-12-31T20:00:00Z', { id: 'a' });
    expect(claveAgendada({ ...s, tema: 'Otro', inicia_en: '2026-12-31T20:00:00+00:00' })).toBe(claveAgendada(s));
    expect(claveAgendada({ ...s, inicia_en: '2026-12-31T21:00:00Z' })).not.toBe(claveAgendada(s));
  });
});

describe('estado de las sesiones', () => {
  const ahora = new Date('2026-12-30T20:30:00Z');

  it('distingue próxima, en curso y pasada', () => {
    expect(estadoSesion(sesion('2026-12-31T20:00:00Z'), ahora)).toBe('proxima');
    expect(estadoSesion(sesion('2026-12-30T20:00:00Z'), ahora)).toBe('en_curso');
    expect(estadoSesion(sesion('2026-12-29T20:00:00Z'), ahora)).toBe('pasada');
  });

  it('la próxima sesión es la en curso o la siguiente', () => {
    const lista = [sesion('2027-01-05T20:00:00Z'), sesion('2026-12-29T20:00:00Z'), sesion('2026-12-31T20:00:00Z')];
    expect(proximaSesion(lista, ahora).inicia_en).toBe('2026-12-31T20:00:00Z');
    expect(proximaSesion([sesion('2026-12-29T20:00:00Z')], ahora)).toBeNull();
  });
});

describe('calendario', () => {
  const cohorte = { nombre: 'Cohorte enero' };

  it('arma el enlace de Google Calendar con inicio y fin en UTC', () => {
    const url = new URL(enlaceGoogleCalendar(sesion('2026-12-30T20:00:00.000Z', { enlace: 'https://meet.google.com/abc' }), cohorte));
    expect(url.searchParams.get('dates')).toBe('20261230T200000Z/20261230T213000Z');
    expect(url.searchParams.get('location')).toBe('https://meet.google.com/abc');
  });

  it('el .ics tiene un evento por sesión y escapa comas', () => {
    const ics = archivoIcs(cohorte, [sesion('2026-12-30T20:00:00.000Z', { modalidad: 'presencial', lugar: 'Calle 10, Medellín' }), sesion('2027-01-06T20:00:00.000Z')]);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('LOCATION:Calle 10\\, Medellín');
  });

  it('valida enlaces web', () => {
    expect(enlaceValido('https://zoom.us/j/1')).toBe(true);
    expect(enlaceValido('zoom.us/j/1')).toBe(false);
    expect(enlaceValido('javascript:alert(1)')).toBe(false);
  });
});
