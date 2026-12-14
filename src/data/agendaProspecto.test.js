import { describe, expect, it } from 'vitest';
import { aplicarAgenda, datosDeFila } from './LeadsContext';

const fila = {
  id: '0b6f1a52-1111-4c3a-9a55-2f0e5c1d2e3f',
  creado_en: '2026-12-07T21:00:00+00:00',
  nombre: 'Prueba Celular',
  whatsapp: '+573001234567',
  correo: 'x@y.co',
  tema: 'cafe',
  canal_contacto: 'whatsapp',
  cita: '2026-12-09T14:30:00+00:00',
  contactar_antes: '2026-12-07T21:20:00+00:00',
  estado: 'pendiente',
  lote_id: 'natural-230-apia',
  lote_nombre: 'Natural + 230',
  sacos: 2,
  entrega: 'nose',
  valor_referencia: 1104.94,
};

describe('reserva de la web → tarjeta de prospecto', () => {
  it('crea la tarjeta en «Nuevo» con el café y la reserva', () => {
    const { leads } = aplicarAgenda([], datosDeFila(fila), fila.id);
    expect(leads).toHaveLength(1);
    expect(leads[0].stage).toBe(0);
    expect(leads[0].solicitudCafe.sacos).toBe(2);
    expect(leads[0].agendas).toEqual([fila.id]);
  });

  it('con lote que ya no está en el inventario, igual crea la tarjeta', () => {
    const { leads } = aplicarAgenda([], datosDeFila({ ...fila, lote_id: 'viejo' }), fila.id);
    expect(leads[0].solicitudCafe.lote).toBe('Natural + 230');
  });

  it('sin café (otro tema)', () => {
    const { leads } = aplicarAgenda([], datosDeFila({ ...fila, tema: 'comex', lote_id: null, sacos: null }), fila.id);
    expect(leads[0].answers.area).toBe('comex');
  });
});

describe('pregunta de la web → tarjeta de prospecto', () => {
  const preguntaFila = { ...fila, tema: 'formacion', lote_id: null, sacos: null, tipo: 'pregunta', pregunta: '¿El curso sirve si no tengo marca?' };

  it('crea la tarjeta sin cita, con la pregunta en los detalles y sin recordatorio', () => {
    const { leads } = aplicarAgenda([], datosDeFila(preguntaFila), preguntaFila.id);
    expect(leads[0].cita).toBeNull();
    expect(leads[0].preguntaWeb).toBe('¿El curso sirve si no tengo marca?');
    expect(leads[0].detalles[0]).toEqual(['Pregunta', '¿El curso sirve si no tengo marca?']);
    expect(leads[0].activity.map((a) => a.k)).toEqual(['pregunta']);
  });

  it('si ya era prospecto con una sesión, conserva su cita', () => {
    const { leads: previos } = aplicarAgenda([], datosDeFila({ ...fila, tema: 'comex', lote_id: null, sacos: null }), 'a1');
    const { leads } = aplicarAgenda(previos, datosDeFila(preguntaFila), 'a2');
    expect(leads).toHaveLength(1);
    expect(leads[0].cita).toBe(new Date(fila.cita).toISOString());
    expect(leads[0].agendas).toEqual(['a1', 'a2']);
  });
});
