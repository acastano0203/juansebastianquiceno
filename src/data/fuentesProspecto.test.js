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

  it('mismo teléfono pero otra persona (otro nombre y correo): tarjetas separadas', () => {
    const base = { canal_contacto: 'llamada', cita: '2026-12-18T22:00:00Z', contactar_antes: '2026-12-15T20:50:00Z', tema: 'comex' };
    const antony = { ...base, id: '44444444-4444-4444-8444-444444444444', nombre: 'antony castro', whatsapp: '30145637848', correo: 'antony@gmail.com' };
    const antony2 = { ...antony, id: '55555555-5555-4555-8555-555555555555', tema: 'inversion' };
    const camilo = { ...base, id: '66666666-6666-4666-8666-666666666666', nombre: 'camilo becerra', whatsapp: '30145637848', correo: 'camilo@gmail.com' };
    let leads = [];
    for (const r of [antony, antony2, camilo]) leads = aplicarAgenda(leads, datosDeFila(r), r.id).leads;
    expect(leads).toHaveLength(2);
    expect(leads.find((l) => l.nombre === 'antony castro').agendas).toEqual([antony.id, antony2.id]);
    expect(leads.find((l) => l.nombre === 'camilo becerra').agendas).toEqual([camilo.id]);
  });
});
