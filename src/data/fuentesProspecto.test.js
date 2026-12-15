import { describe, expect, it } from 'vitest';
import { aplicarAgenda, aplicarFuente, datosDeFila } from './LeadsContext';

const inscripcion = {
  fuente: 'inscripcion',
  id: '11111111-1111-4111-8111-111111111111',
  creado_en: '2026-12-15T15:00:00+00:00',
  nombre: 'Ana Pérez',
  telefono: '+573001112233',
  correo: 'ana@x.co',
  estado: 'pendiente',
  ciudad: 'Pereira',
  pais: 'Colombia',
};

describe('otras solicitudes → tarjeta de prospecto', () => {
  it('una inscripción pendiente crea la tarjeta en «Nuevo»', () => {
    const leads = aplicarFuente([], inscripcion);
    expect(leads).toHaveLength(1);
    expect(leads[0]).toMatchObject({ stage: 0, fuente: 'Curso de café', whatsapp: '+573001112233', agendas: [inscripcion.id] });
    expect(leads[0].detalles.find(([k]) => k === 'Pago')[1]).toBe('Pendiente de pago');
  });

  it('cuando la inscripción se paga después, la tarjeta pasa a «Cerrado» una sola vez', () => {
    let leads = aplicarFuente([], inscripcion);
    leads = aplicarFuente(leads, { ...inscripcion, estado: 'pagado', pagado_en: '2026-12-15T15:10:00+00:00' });
    expect(leads).toHaveLength(1);
    expect(leads[0].stage).toBe(4);
    expect(leads[0].activity.map((a) => a.k)).toEqual(['inscripcion', 'pago']);
    // La siguiente sincronización no repite nada
    expect(aplicarFuente(leads, { ...inscripcion, estado: 'pagado' })).toBe(leads);
  });

  it('si el teléfono ya es un prospecto de la agenda, se suma a esa tarjeta', () => {
    const reserva = {
      id: '22222222-2222-4222-8222-222222222222',
      creado_en: '2026-12-14T15:00:00+00:00',
      nombre: 'Ana',
      whatsapp: '+573001112233',
      correo: 'ana@x.co',
      tema: 'formacion',
      canal_contacto: 'whatsapp',
      cita: '2026-12-16T15:00:00+00:00',
      contactar_antes: '2026-12-14T15:20:00+00:00',
    };
    const { leads: conReserva } = aplicarAgenda([], datosDeFila(reserva), reserva.id);
    const leads = aplicarFuente(conReserva, inscripcion);
    expect(leads).toHaveLength(1);
    expect(leads[0].agendas).toEqual([reserva.id, inscripcion.id]);
    expect(leads[0].activity.at(-1).k).toBe('inscripcion');
  });

  it('masterclass, llamada de la Academia y cubicaje crean su tarjeta', () => {
    let leads = aplicarFuente([], { fuente: 'masterclass', id: 'm1', nombre: 'Luis', telefono: '+573101234567', perfil: 'Productor', volumen: '1-5', pais: 'Colombia' });
    leads = aplicarFuente(leads, { fuente: 'academia', id: 'a1', nombre: 'Sara', telefono: '3209876543', plan: 'vivo', fecha: '2026-12-20', hora: '10:00' });
    leads = aplicarFuente(leads, { fuente: 'cubicaje', id: 'c1', nombre: 'Pedro', telefono: '+573159998877', prospecto_id: 'pedro-abc', cubicaje: 'Envío 1', contenedor: '20' });
    expect(leads.map((l) => l.fuente)).toEqual(['Cubicaje', 'Academia · llamada', 'Masterclass']);
    expect(leads.find((l) => l.fuente === 'Masterclass').answers.perfil).toBe('productor');
    expect(leads.find((l) => l.fuente === 'Cubicaje').id).toBe('pedro-abc');
  });

  it('la misma solicitud convertida en dos pestañas da la misma tarjeta (id fijo)', () => {
    expect(aplicarFuente([], inscripcion)[0].id).toBe(aplicarFuente([], inscripcion)[0].id);
    const reserva = { id: '33333333-3333-4333-8333-333333333333', nombre: 'Yamid', whatsapp: '+573001234567', correo: 'y@x.co', tema: 'comex', cita: '2026-12-16T15:00:00Z', contactar_antes: '2026-12-15T20:00:00Z' };
    const a = aplicarAgenda([], datosDeFila(reserva), reserva.id).leads[0].id;
    const b = aplicarAgenda([], datosDeFila(reserva), reserva.id).leads[0].id;
    expect(a).toBe(b);
  });
});
