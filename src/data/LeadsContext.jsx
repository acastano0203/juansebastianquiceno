import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { seedLeads } from './seed';
import { TIPOS, puntaje } from './catalog';
import { lotePorId } from '../config/cafeVerde';
import { useAuth } from '../lib/AuthContext';
import { obtenerSupabase, supabaseConfigurado } from '../lib/supabase';

const KEY = 'jsq.leads.v1';
const LeadsContext = createContext(null);

// Datos guardados por versiones anteriores: la actividad usaba texto en español en vez de códigos
const ACT_CODES = {
  'Completó el diagnóstico': 'diag',
  'Agendó la llamada': 'agendo',
  'Confirmó por WhatsApp': 'confirmo',
  'Recordatorio programado': 'recordatorio',
  Calificado: 'calificado',
  'Llamada de diagnóstico': 'llamada',
  'Llamada agendada': 'agendada',
  'Propuesta enviada': 'propuesta',
  Cerrado: 'cerrado',
  'Devuelto a nuevo': 'nuevo',
  'Cambió el horario de la llamada': 'reagendo',
};

// Los prospectos de ejemplo de versiones anteriores se descartan: el tablero solo muestra los que llegan por la landing
const IDS_EJEMPLO = new Set(seedLeads().map((l) => l.id));

function migrate(leads) {
  return leads.filter((l) => !IDS_EJEMPLO.has(l.id)).map((l) => ({
    ...l,
    lugar: l.lugar === 'Sin ciudad' ? '' : l.lugar,
    activity: (l.activity || []).map(({ t, ...a }) => (a.k ? a : { ...a, k: ACT_CODES[t] || 'diag' })),
  }));
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch {
    // almacenamiento no disponible: el tablero arranca vacío
  }
  return [];
}

function slug(s) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const digitos = (x) => (x || '').replace(/\D/g, '').slice(-10);

// ¿Es la misma persona? El mismo teléfono no basta (una oficina o una familia pueden compartirlo, y en pruebas se
// repite): además debe coincidir el correo o el nombre. Así no se juntan dos clientes distintos en una tarjeta.
export function mismaPersona(lead, { whatsapp, correo, nombre }) {
  const d = digitos(whatsapp);
  if (d.length < 7 || digitos(lead.whatsapp) !== d) return false;
  const c = (correo || '').trim().toLowerCase();
  if (c && c === (lead.correo || '').trim().toLowerCase()) return true;
  const n = slug(nombre || '');
  return !!n && n === slug(lead.nombre || '');
}

export function nuevoLeadId(nombre) {
  return slug(nombre) + '-' + Date.now().toString(36);
}

// Id fijo para la tarjeta de una solicitud guardada en Supabase (reserva, inscripción…): siempre el mismo
function idDeSolicitud(nombre, solicitudId) {
  return (slug(nombre) || 'prospecto').slice(0, 60) + '-' + String(solicitudId).replace(/-/g, '').slice(0, 10);
}

// Datos del café verde pedido en la agenda (tema «cafe»): filas para el brief y la ficha, en ES y EN.
// El valor (USD) va aquí y no en «valor», que está en pesos.
const ENTREGA_TXT = {
  es: { fob: 'En Colombia (FOB)', cif: 'Puerto de EE. UU. (CIF)', miami: 'Bodega en Miami', nose: 'Aún no sabe' },
  en: { fob: 'In Colombia (FOB)', cif: 'US port (CIF)', miami: 'Miami warehouse', nose: 'Not sure yet' },
};

function datosCafe({ lote, sacos, entrega = 'nose' }) {
  const usd = (n) => 'US$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const solicitudCafe = { loteId: lote.id, lote: lote.nombre, sacos, entrega, precioLb: lote.precioLb, valorUsd: sacos * lote.precioSaco };
  const filas = (es) => [
    [es ? 'Lote' : 'Lot', lote.nombre],
    [es ? 'Sacos' : 'Bags', `${sacos} × ${lote.lbsSaco} lb`],
    [es ? 'Precio de referencia' : 'Reference price', `${usd(lote.precioLb)} / lb`],
    [es ? 'Valor de referencia' : 'Reference value', usd(solicitudCafe.valorUsd)],
    [es ? 'Entrega' : 'Delivery', ENTREGA_TXT[es ? 'es' : 'en'][entrega] || entrega],
    [es ? 'Origen' : 'Source', es ? 'Agenda · café verde' : 'Booking · green coffee'],
  ];
  return { solicitudCafe, detalles: filas(true), en: { detalles: filas(false) } };
}

// Pregunta dejada en la agenda (modo «Tengo una pregunta»): va en «detalles» para verla en la tarjeta
function datosPregunta(pregunta) {
  const filas = (es) => [
    [es ? 'Pregunta' : 'Question', pregunta],
    [es ? 'Origen' : 'Source', es ? 'Agenda · pregunta' : 'Booking · question'],
  ];
  return { preguntaWeb: pregunta, detalles: filas(true), en: { detalles: filas(false) } };
}

// Reserva de la web (fila de agendas_diagnostico) → datos para aplicarAgenda
export function datosDeFila(a) {
  const lote = a.tema === 'cafe' && a.lote_id ? lotePorId(a.lote_id) || loteDeFila(a) : null;
  return {
    nombre: a.nombre,
    whatsapp: a.whatsapp,
    correo: a.correo,
    tema: a.tema,
    canal: a.canal_contacto,
    cita: new Date(a.cita),
    contactarAntes: new Date(a.contactar_antes),
    cafe: lote ? { lote, sacos: a.sacos || 1, entrega: a.entrega || 'nose' } : null,
    pregunta: a.tipo === 'pregunta' ? a.pregunta : null,
    at: a.creado_en,
  };
}

// Lote que ya no está en el inventario: se reconstruye con lo que guardó la reserva
function loteDeFila(a) {
  const sacos = a.sacos || 1;
  const precioSaco = a.valor_referencia ? Number(a.valor_referencia) / sacos : 0;
  return { id: a.lote_id, nombre: a.lote_nombre || a.lote_id, lbsSaco: 77.16, precioSaco, precioLb: precioSaco / 77.16 };
}

// Aplica una reserva al tablero: si el WhatsApp ya es un prospecto se le asigna la cita; si no, se crea en «Nuevo».
// contactarAntes: hasta cuándo se prometió el primer contacto (lo muestra la tarjeta). agendaId: fila de Supabase.
// Una pregunta (sin sesión) no fija «cita» ni programa recordatorio: solo marca hasta cuándo contactarlo.
export function aplicarAgenda(leads, { nombre, whatsapp, correo, tema, canal = 'whatsapp', cita, contactarAntes, cafe = null, pregunta = null, at }, agendaId = null) {
  const now = at || new Date().toISOString();
  const extraCafe = cafe ? datosCafe(cafe) : pregunta ? datosPregunta(pregunta) : null;
  const area = tema === 'cafe' ? 'comex' : tema;
  const previo = leads.find((x) => mismaPersona(x, { whatsapp, correo, nombre }));
  const agendas = (l) => (agendaId ? [...(l?.agendas || []), agendaId] : l?.agendas || []);
  const actividad = pregunta
    ? [{ k: 'pregunta', at: now }]
    : [
        ...(cafe ? [{ k: 'cafe', at: now }] : []),
        { k: previo?.cita ? 'reagendo' : 'agendo', at: now },
        { k: 'recordatorio', at: new Date(cita.getTime() - 24 * 3600 * 1000).toISOString(), pending: true },
      ];
  if (previo) {
    return {
      id: previo.id,
      leads: leads.map((l) =>
        l.id === previo.id
          ? {
              ...l,
              cita: pregunta ? l.cita : cita.toISOString(),
              correo: correo || l.correo,
              answers: { ...l.answers, area: l.answers?.area || area },
              ...(extraCafe ? { ...extraCafe, en: { ...(l.en || {}), ...extraCafe.en } } : {}),
              contactarAntes: contactarAntes.toISOString(),
              canalContacto: canal,
              contactado: false,
              nuevo: true,
              activity: [...(l.activity || []), ...actividad],
              agendas: agendas(l),
            }
          : l,
      ),
    };
  }
  const answers = { area };
  const lead = {
    // Con reserva de Supabase el id sale de ella: si dos pestañas la convierten a la vez, crean la misma tarjeta
    id: agendaId ? idDeSolicitud(nombre, agendaId) : nuevoLeadId(nombre),
    stage: 0,
    nombre: nombre.trim(),
    tipoLabel: '',
    lugar: '',
    answers,
    score: puntaje(answers),
    createdAt: now,
    cita: pregunta ? null : cita.toISOString(),
    fuente: 'Agenda web',
    whatsapp: whatsapp.trim(),
    correo: correo || '',
    valor: 0,
    detalles: null,
    alertas: null,
    cita_texto: null,
    preguntasHechas: {},
    propuesta: null,
    nuevo: true,
    contactarAntes: contactarAntes.toISOString(),
    canalContacto: canal,
    contactado: false,
    activity: actividad,
    agendas: agendas(null),
    ...(extraCafe || {}),
  };
  return { id: lead.id, leads: [lead, ...leads] };
}

// ── Otras solicitudes de clientes → tarjeta (función prospectos_fuentes, migración 20261215010000) ──────────────
// Inscripciones al curso, registro a la masterclass, llamada de 15 minutos de la Academia y cubicajes de la landing.
// Igual que la agenda: si el teléfono ya es un prospecto, la solicitud se suma a esa tarjeta en vez de duplicarla.
const PAGADA = new Set(['pagado', 'acceso_enviado']);
const ESTADO_INSCRIPCION = {
  es: { pendiente: 'Pendiente de pago', pagado: 'Pagado', abandonado: 'No completó el pago', reembolsado: 'Reembolsado', acceso_enviado: 'Pagado · acceso enviado' },
  en: { pendiente: 'Payment pending', pagado: 'Paid', abandonado: 'Did not complete payment', reembolsado: 'Refunded', acceso_enviado: 'Paid · access sent' },
};
const PLAN_ACADEMIA = {
  es: { pregrabado: 'Pregrabado', vivo: 'Personalizado en vivo', pro: 'PRO con inventario' },
  en: { pregrabado: 'Recorded', vivo: 'Live and personalized', pro: 'PRO with inventory' },
};
const FUENTE_TXT = { inscripcion: 'Curso de café', masterclass: 'Masterclass', academia: 'Academia · llamada', cubicaje: 'Cubicaje' };

function filasFuente(f, es) {
  const L = es ? 'es' : 'en';
  const fila = (a, b) => (b == null || b === '' ? null : [a, String(b)]);
  const por = {
    inscripcion: () => [
      fila(es ? 'Solicitud' : 'Request', es ? 'Inscripción al Curso de Exportación de Café' : 'Coffee Export Course sign-up'),
      fila(es ? 'Pago' : 'Payment', ESTADO_INSCRIPCION[L][f.estado] || f.estado),
      fila(es ? 'Monto' : 'Amount', f.monto != null ? `${f.monto} ${(f.moneda || '').toUpperCase()}` : null),
      fila(es ? 'Ciudad' : 'City', [f.ciudad, f.pais].filter(Boolean).join(', ')),
    ],
    masterclass: () => [
      fila(es ? 'Solicitud' : 'Request', es ? 'Registro a la masterclass gratis' : 'Free masterclass sign-up'),
      fila(es ? 'Perfil' : 'Profile', f.perfil),
      fila(es ? 'Volumen' : 'Volume', f.volumen),
      fila(es ? 'Ya exportó' : 'Has exported', f.exporto),
      fila(es ? 'País' : 'Country', f.pais),
    ],
    academia: () => [
      fila(es ? 'Solicitud' : 'Request', es ? 'Llamada de 15 minutos (Academia)' : '15-minute call (Academy)'),
      fila('Plan', PLAN_ACADEMIA[L][f.plan] || f.plan),
      fila(es ? 'Fecha pedida' : 'Requested date', [f.fecha, f.hora].filter(Boolean).join(' ')),
    ],
    cubicaje: () => [
      fila(es ? 'Solicitud' : 'Request', es ? 'Cubicaje generado en la web' : 'Load plan made on the website'),
      fila(es ? 'Cubicaje' : 'Load plan', f.cubicaje),
      fila(es ? 'Contenedor' : 'Container', f.contenedor ? `${f.contenedor}'` : null),
      fila(es ? 'Ocupación' : 'Fill', f.ocupacion != null ? `${f.ocupacion} %` : null),
    ],
  };
  return (por[f.fuente]?.() || []).filter(Boolean);
}

/** Aplica una solicitud (fila de prospectos_fuentes) al tablero. Si ya es tarjeta, solo actualiza el estado del pago. */
export function aplicarFuente(leads, f) {
  const now = f.creado_en || new Date().toISOString();
  const pagada = f.fuente === 'inscripcion' && PAGADA.has(f.estado);
  const extra = () => ({
    detalles: filasFuente(f, true),
    en: { detalles: filasFuente(f, false) },
    ...(f.fuente === 'inscripcion' ? { inscripcionEstado: f.estado } : {}),
  });

  // Ya convertida: una inscripción que se paga después pasa la tarjeta a «Cerrado»
  const ya = leads.find((l) => (l.agendas || []).includes(f.id));
  if (ya) {
    if (f.fuente !== 'inscripcion' || ya.inscripcionEstado === f.estado) return leads;
    const pagoNuevo = pagada && !PAGADA.has(ya.inscripcionEstado);
    return leads.map((l) =>
      l.id === ya.id
        ? {
            ...l,
            ...extra(),
            ...(pagoNuevo ? { stage: 4, activity: [...(l.activity || []), { k: 'pago', at: f.pagado_en || new Date().toISOString() }] } : {}),
          }
        : l,
    );
  }

  const area = f.fuente === 'cubicaje' ? 'comex' : 'formacion';
  const actividad = [
    { k: { inscripcion: 'inscripcion', masterclass: 'masterclass', academia: 'academia', cubicaje: 'cubicaje' }[f.fuente], at: now },
    ...(pagada ? [{ k: 'pago', at: f.pagado_en || now }] : []),
  ];
  const previo =
    (f.prospecto_id && leads.find((x) => x.id === f.prospecto_id)) || leads.find((x) => mismaPersona(x, { whatsapp: f.telefono, correo: f.correo, nombre: f.nombre }));
  if (previo) {
    return leads.map((l) =>
      l.id === previo.id
        ? {
            ...l,
            correo: l.correo || f.correo || '',
            // Lo que ya tenía la tarjeta (café, pregunta, diagnóstico) no se pisa: solo se suma la actividad
            ...(l.detalles ? {} : extra()),
            ...(f.fuente === 'inscripcion' ? { inscripcionEstado: f.estado } : {}),
            ...(pagada ? { stage: 4 } : {}),
            nuevo: true,
            activity: [...(l.activity || []), ...actividad],
            agendas: [...(l.agendas || []), f.id],
          }
        : l,
    );
  }

  const answers = { area, ...(f.perfil === 'Productor' ? { perfil: 'productor' } : {}) };
  const lead = {
    // El cubicaje del diagnóstico conserva el id que ya tiene en la base, así su enlace al prospecto funciona
    id: f.prospecto_id || idDeSolicitud(f.nombre || 'prospecto', f.id),
    stage: pagada ? 4 : 0,
    nombre: (f.nombre || '').trim() || 'Sin nombre',
    tipoLabel: '',
    lugar: f.ciudad || f.pais || '',
    answers,
    score: puntaje(answers),
    createdAt: now,
    cita: null,
    fuente: FUENTE_TXT[f.fuente] || f.fuente,
    whatsapp: (f.telefono || '').trim(),
    correo: f.correo || '',
    valor: 0,
    alertas: null,
    cita_texto: null,
    preguntasHechas: {},
    propuesta: null,
    nuevo: true,
    contactado: false,
    activity: actividad,
    agendas: [f.id],
    ...extra(),
  };
  return [lead, ...leads];
}

export function LeadsProvider({ children }) {
  const [leads, setLeads] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(leads));
    } catch {
      // sin persistencia
    }
  }, [leads]);

  // Con Supabase la base es la fuente de verdad (ver la sincronización más abajo)
  const remotoRef = useRef(false);
  // Tarjetas que alguien borró a mano: solo estas se marcan como eliminadas en Supabase. Antes se marcaba toda
  // tarjeta que faltara en la lista, y con el sitio y el panel abiertos en dos pestañas cada una reemplazaba la
  // lista de la otra (evento «storage»): las tarjetas nuevas desaparecían del tablero como si se hubieran borrado.
  const borradasRef = useRef(new Set());

  // Sincroniza entre pestañas (solo en modo demostración, sin Supabase): un diagnóstico enviado en la landing
  // aparece en el panel abierto. Con Supabase cada pestaña lee la base al volver a ella y cada minuto.
  useEffect(() => {
    const onStorage = (e) => {
      if (remotoRef.current) return;
      if (e.key === KEY && e.newValue) setLeads(migrate(JSON.parse(e.newValue)));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const updateLead = useCallback((id, patch) => {
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, ...(typeof patch === 'function' ? patch(l) : patch) } : l)));
  }, []);

  // Eliminar un prospecto que no va a seguir el flujo (prueba, duplicado, no interesado)
  const deleteLead = useCallback((id) => {
    borradasRef.current.add(id);
    setLeads((ls) => ls.filter((l) => l.id !== id));
  }, []);

  const moveLead = useCallback((id, stage) => {
    const STAGE_ACT = ['nuevo', 'calificado', 'agendada', 'propuesta', 'cerrado'];
    setLeads((ls) =>
      ls.map((l) =>
        l.id === id && l.stage !== stage
          ? { ...l, stage, activity: [...(l.activity || []), { k: STAGE_ACT[stage], at: new Date().toISOString() }] }
          : l,
      ),
    );
  }, []);

  // Diagnóstico completado y llamada agendada desde la landing
  const addLead = useCallback(({ nombre, whatsapp, answers, cita, conCubicaje = false }) => {
    const now = new Date();
    const tipo = TIPOS[answers.perfil] || TIPOS.empresario;
    const lead = {
      id: slug(nombre) + '-' + now.getTime().toString(36),
      // Todo prospecto que llega por la landing arranca en «Nuevo»
      stage: 0,
      nombre: nombre.trim(),
      tipoLabel: tipo.label,
      lugar: '',
      answers,
      score: puntaje(answers),
      createdAt: now.toISOString(),
      cita: cita.toISOString(),
      fuente: 'Landing',
      whatsapp: whatsapp.trim(),
      correo: '',
      valor: 0,
      detalles: null,
      alertas: null,
      cita_texto: null,
      preguntasHechas: {},
      propuesta: null,
      nuevo: true,
      activity: [
        { k: 'diag', at: now.toISOString() },
        { k: 'agendo', at: now.toISOString() },
        ...(conCubicaje ? [{ k: 'cubicaje', at: now.toISOString() }] : []),
        { k: 'recordatorio', at: new Date(cita.getTime() - 24 * 3600 * 1000).toISOString(), pending: true },
      ],
    };
    setLeads((ls) => [lead, ...ls]);
    return lead;
  }, []);

  // Prospecto existente para un cubicaje de la landing: el que llegó del diagnóstico o el que tiene el mismo WhatsApp
  const resolverLead = useCallback(
    ({ leadId, whatsapp }) => {
      const d = digitos(whatsapp);
      const l = leads.find((x) => x.id === leadId) || (d.length >= 7 && leads.find((x) => digitos(x.whatsapp) === d));
      return l ? l.id : null;
    },
    [leads],
  );

  // Registra que el prospecto generó un cubicaje; si no existe, lo crea en «Nuevo» con ese id
  const registrarCubicaje = useCallback(
    ({ leadId, nombre, whatsapp, correo }) => {
      const now = new Date().toISOString();
      if (leads.some((l) => l.id === leadId)) {
        setLeads((ls) => ls.map((l) => (l.id === leadId ? { ...l, correo: l.correo || correo || '', activity: [...(l.activity || []), { k: 'cubicaje', at: now }] } : l)));
        return leadId;
      }
      const answers = { area: 'comex' };
      const lead = {
        id: leadId || nuevoLeadId(nombre),
        stage: 0,
        nombre: nombre.trim(),
        tipoLabel: '',
        lugar: '',
        answers,
        score: puntaje(answers),
        createdAt: now,
        cita: null,
        fuente: 'Cubicaje',
        whatsapp: whatsapp.trim(),
        correo: correo || '',
        valor: 0,
        detalles: null,
        alertas: null,
        cita_texto: null,
        preguntasHechas: {},
        propuesta: null,
        nuevo: true,
        activity: [{ k: 'cubicaje', at: now }],
      };
      setLeads((ls) => [lead, ...ls]);
      return lead.id;
    },
    [leads],
  );

  // Sesión diagnóstica agendada desde el pie de las páginas (solo en modo demostración, sin Supabase: con Supabase
  // la reserva llega al tablero desde la base de datos, ver la sincronización más abajo).
  const registrarAgenda = useCallback((datos) => {
    let id = null;
    setLeads((ls) => {
      const r = aplicarAgenda(ls, datos);
      id = r.id;
      return r.leads;
    });
    return id;
  }, []);

  // ── Sincronización con Supabase (tabla prospectos) ──────────────────────────────────────────────────────────
  // Con sesión del equipo y permiso del tablero, los prospectos se leen y guardan en Supabase: todo el equipo ve
  // las mismas tarjetas, y cada reserva nueva de la web (agendas_diagnostico) se convierte en tarjeta.
  const { user, puede } = useAuth();
  const remoto = supabaseConfigurado && !!user && (puede('pipeline') || puede('briefs') || puede('propuestas'));
  remotoRef.current = remoto;
  const sincronizado = useRef(null); // id → JSON guardado en Supabase (null: aún no se ha cargado)
  const [listoRemoto, setListoRemoto] = useState(false);
  // Estado de la conexión con Supabase, visible en el tablero: si algo falla se dice qué, en vez de quedar vacío
  const [sync, setSync] = useState({ estado: 'local', error: null }); // local | cargando | ok | error

  const traer = useCallback(async () => {
    try {
      await traerSinCapturar();
    } catch (e) {
      console.error('[prospectos] sincronización', e);
      setSync({ estado: 'error', error: e?.message || String(e) });
    }
    // traerSinCapturar solo usa setters y refs (estables): basta la versión del primer render
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function traerSinCapturar() {
    setSync((x) => (x.estado === 'ok' ? x : { estado: 'cargando', error: null }));
    const sb = await obtenerSupabase();
    let { data: filas, error } = await sb.from('prospectos').select('id, datos, agendas, eliminado');
    // Sin la tabla (migración sin aplicar) o sin permiso: las reservas se muestran igual, aunque no se guarden
    const sinTabla = !!error;
    if (error) {
      console.error('[prospectos] tabla prospectos', error);
      filas = [];
    }
    const borrados = new Set(filas.filter((f) => f.eliminado).map((f) => f.id));
    let lista = filas.filter((f) => !f.eliminado).map((f) => ({ ...f.datos, id: f.id, agendas: f.agendas || [] }));
    const guardado = new Map(lista.map((l) => [l.id, JSON.stringify(l)]));

    // Primera vez: los prospectos que solo estaban en este navegador se suben (salvo los que el equipo borró)
    if (sincronizado.current === null) {
      const remotos = new Set(filas.map((f) => f.id));
      lista = [...lista, ...load().filter((l) => !remotos.has(l.id) && !borrados.has(l.id))];
    }

    // Reservas de la web que aún no son tarjeta (si el permiso deja leerlas)
    const usadas = new Set(filas.flatMap((f) => f.agendas || []));
    const { data: agendas, error: errorAgendas } = await sb.from('agendas_diagnostico').select('*').order('creado_en', { ascending: true }).limit(1000);
    if (errorAgendas) console.error('[prospectos] reservas', errorAgendas);
    for (const a of agendas || []) {
      if (usadas.has(a.id)) continue;
      lista = aplicarAgenda(lista, datosDeFila(a), a.id).leads;
    }

    // Inscripciones al curso, Academia y cubicajes de la landing. Si la función aún no existe (migración sin
    // aplicar) el tablero sigue funcionando con las reservas y avisa el error.
    const { data: fuentes, error: errorFuentes } = await sb.rpc('prospectos_fuentes');
    if (errorFuentes) console.error('[prospectos] otras solicitudes', errorFuentes);
    for (const f of Array.isArray(fuentes) ? fuentes : []) {
      // Tarjeta borrada por el equipo: no vuelve. Tarjeta viva: puede actualizarse (p. ej. el pago del curso).
      if (usadas.has(f.id) && !lista.some((l) => (l.agendas || []).includes(f.id))) continue;
      lista = aplicarFuente(lista, f);
    }

    // Las que se acaban de borrar y aún no se marcan en la base no deben reaparecer
    lista = lista.filter((l) => !borradasRef.current.has(l.id));
    setLeads(lista.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    if (sinTabla) {
      sincronizado.current = null;
      setListoRemoto(false);
      setSync({ estado: 'error', error: `prospectos: ${error.message}` });
      return;
    }
    sincronizado.current = guardado;
    setListoRemoto(true);
    setSync(
      errorAgendas
        ? { estado: 'error', error: `reservas: ${errorAgendas.message}` }
        : errorFuentes
          ? { estado: 'error', error: `otras solicitudes: ${errorFuentes.message}` }
          : { estado: 'ok', error: null },
    );
  }

  useEffect(() => {
    if (!remoto) {
      sincronizado.current = null;
      setListoRemoto(false);
      setSync({ estado: 'local', error: null });
      return undefined;
    }
    traer();
    // Reservas nuevas y cambios de otros: al volver a la pestaña y cada minuto
    const alVolver = () => document.visibilityState === 'visible' && traer();
    document.addEventListener('visibilitychange', alVolver);
    const intervalo = setInterval(alVolver, 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', alVolver);
      clearInterval(intervalo);
    };
  }, [remoto, traer]);

  // Guarda en Supabase lo que cambió (crear, editar, mover) y marca como eliminadas las tarjetas que se borraron
  useEffect(() => {
    if (!remoto || !listoRemoto || !sincronizado.current) return undefined;
    const t = setTimeout(async () => {
      const previo = sincronizado.current;
      const ahora = new Map(leads.map((l) => [l.id, JSON.stringify(l)]));
      const cambios = leads.filter((l) => previo.get(l.id) !== ahora.get(l.id));
      // Solo las borradas a mano; una tarjeta que simplemente falta en la lista vuelve en la próxima lectura
      const borrados = [...borradasRef.current].filter((id) => previo.has(id) && !ahora.has(id));
      borradasRef.current.forEach((id) => !previo.has(id) && borradasRef.current.delete(id));
      if (!cambios.length && !borrados.length) return;
      const sb = await obtenerSupabase();
      const stamp = new Date().toISOString();
      if (cambios.length) {
        const { error } = await sb
          .from('prospectos')
          .upsert(cambios.map((l) => ({ id: l.id, datos: l, agendas: l.agendas || [], eliminado: false, actualizado_en: stamp })));
        if (!error) cambios.forEach((l) => previo.set(l.id, ahora.get(l.id)));
        else setSync({ estado: 'error', error: `guardar: ${error.message}` });
      }
      if (borrados.length) {
        const { error } = await sb.from('prospectos').update({ eliminado: true, actualizado_en: stamp }).in('id', borrados);
        if (!error)
          borrados.forEach((id) => {
            previo.delete(id);
            borradasRef.current.delete(id);
          });
      }
    }, 600);
    return () => clearTimeout(t);
  }, [leads, remoto, listoRemoto]);

  const value = useMemo(
    () => ({ leads, updateLead, moveLead, deleteLead, addLead, resolverLead, registrarCubicaje, registrarAgenda, sync, sincronizar: traer }),
    [leads, updateLead, moveLead, deleteLead, addLead, resolverLead, registrarCubicaje, registrarAgenda, sync, traer],
  );
  return <LeadsContext.Provider value={value}>{children}</LeadsContext.Provider>;
}

export function useLeads() {
  const ctx = useContext(LeadsContext);
  if (!ctx) throw new Error('useLeads debe usarse dentro de LeadsProvider');
  return ctx;
}

export function useLead(id) {
  const { leads } = useLeads();
  return leads.find((l) => l.id === id) || null;
}

// Prospecto con la próxima llamada (destino de "Briefs" y "Propuestas" en el menú)
export function useProximoLead() {
  const { leads } = useLeads();
  const conCita = leads.filter((l) => l.stage === 2 && l.cita).sort((a, b) => new Date(a.cita) - new Date(b.cita));
  const futuras = conCita.filter((l) => new Date(l.cita) >= new Date(Date.now() - 3600 * 1000));
  return futuras[0] || conCita[0] || leads.find((l) => l.stage === 3) || leads[0] || null;
}

// Campo del prospecto en el idioma activo (los datos de ejemplo traen versión en inglés en `en`)
export function campo(lead, key, lang) {
  return lang === 'en' && lead.en && lead.en[key] != null ? lead.en[key] : lead[key];
}
