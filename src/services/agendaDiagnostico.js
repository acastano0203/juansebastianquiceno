// Sesiones diagnósticas agendadas desde el pie de las páginas.
// Con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY se guardan en Supabase (migración 20261125000000_agendas_diagnostico.sql);
// con tema «cafe» llevan también el lote y los sacos de café verde; además, siempre entran al tablero de prospectos del panel (LeadsContext.registrarAgenda).

import { origenActual } from './academia';
import { conConsentimiento, insertarConConsentimiento } from './consentimiento';

const URL = import.meta.env.VITE_SUPABASE_URL;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;

let clientePromise;
function cliente() {
  clientePromise ||= import('@supabase/supabase-js').then(({ createClient }) => createClient(URL, ANON));
  return clientePromise;
}

/** Guarda la solicitud. Lanza error si Supabase está configurado y falla (la pantalla ofrece reintentar). */
export async function guardarAgendaDiagnostico({ nombre, whatsapp, correo, tema, canal = 'whatsapp', cita, contactarAntes, lang, cafe = null, pregunta = null, consentimiento = null }) {
  const fila = {
    nombre: nombre.trim(),
    whatsapp: whatsapp.replace(/[^\d+]/g, ''),
    correo: correo.trim().toLowerCase(),
    tema,
    canal_contacto: canal,
    cita: cita.toISOString(),
    contactar_antes: contactarAntes.toISOString(),
    pagina: typeof window !== 'undefined' ? window.location.pathname : null,
    origen: origenActual(),
    idioma: lang,
    // Tema «cafe»: lote y sacos de la compra de café verde (migración 20261204000000)
    ...(cafe
      ? { lote_id: cafe.lote.id, lote_nombre: cafe.lote.nombre, sacos: cafe.sacos, entrega: cafe.entrega || 'nose', valor_referencia: Math.round(cafe.sacos * cafe.lote.precioSaco * 100) / 100 }
      : {}),
    // Modo «Tengo una pregunta» (migración 20261214000000): solo se envían estas columnas cuando hay pregunta,
    // así las reservas normales siguen funcionando aunque la migración aún no esté aplicada
    ...(pregunta ? { tipo: 'pregunta', pregunta: pregunta.trim().slice(0, 1000) } : {}),
  };
  if (URL && ANON) {
    const sb = await cliente();
    await insertarConConsentimiento(sb, 'agendas_diagnostico', fila, conConsentimiento(consentimiento));
  }
  return fila;
}
