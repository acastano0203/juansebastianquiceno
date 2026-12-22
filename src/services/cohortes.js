// Cohortes: grupos de estudiantes con sesiones presenciales o en vivo.
// · Panel (/admin/cohortes, permiso "cohortes"): crear y editar cohortes y sesiones, quitar estudiantes → directo a
//   Supabase (las políticas solo dejan al equipo). Agregar estudiantes y enviarles el horario → función "cohortes-admin".
// · Los estudiantes son los inscritos al curso de café (inscripciones_curso), hayan pagado o no, tengan o no cuenta
//   en el aula; al entrar al aula con el correo de su inscripción ven sus cohortes.
// · Aula (/aula/cohortes): cada estudiante lee solo sus cohortes (lo filtra la base).
import { obtenerSupabase, SUPABASE_ANON, SUPABASE_URL } from '../lib/supabase';

const fallo = (codigo) => Object.assign(new Error(codigo), { codigo });

const CAMPOS_COHORTE = 'id, nombre, descripcion, zona_horaria, activa, creado_en';
const CAMPOS_SESION = 'id, cohorte_id, inicia_en, duracion_min, tema, descripcion, modalidad, lugar, enlace';

// ── Panel ──────────────────────────────────────────────────────────────────────
/** Cohortes con sus sesiones y cuántos estudiantes tiene cada una. */
export async function listarCohortes() {
  const sb = await obtenerSupabase();
  const { data, error } = await sb
    .from('cohortes')
    .select(`${CAMPOS_COHORTE}, sesiones:cohorte_sesiones(${CAMPOS_SESION}), estudiantes:cohorte_inscritos(count)`)
    .order('creado_en', { ascending: false });
  if (error) throw fallo('cargar');
  return data.map((c) => ({ ...c, estudiantes: c.estudiantes?.[0]?.count ?? 0 }));
}

/** Una cohorte con sus sesiones y sus estudiantes (nombre, correo, cuándo se agregó y se le avisó). */
export async function cargarCohorte(id) {
  const sb = await obtenerSupabase();
  const [c, s, a] = await Promise.all([
    sb.from('cohortes').select(CAMPOS_COHORTE).eq('id', id).maybeSingle(),
    sb.from('cohorte_sesiones').select(CAMPOS_SESION).eq('cohorte_id', id).order('inicia_en'),
    sb.from('cohorte_inscritos').select('inscripcion_id, agregado_en, notificado_en, inscrito:inscripciones_curso(nombre, correo, estado, alumno_id)').eq('cohorte_id', id).order('agregado_en'),
  ]);
  if (c.error || s.error || a.error) throw fallo('cargar');
  if (!c.data) throw fallo('no_existe');
  return { ...c.data, sesiones: s.data, estudiantes: a.data };
}

/** Crea (sin id) o actualiza una cohorte. Devuelve la fila guardada. */
export async function guardarCohorte({ id, nombre, descripcion, zona_horaria, activa = true }) {
  const sb = await obtenerSupabase();
  const fila = { nombre: nombre.trim(), descripcion: descripcion?.trim() || null, zona_horaria, activa };
  const q = id ? sb.from('cohortes').update(fila).eq('id', id) : sb.from('cohortes').insert(fila);
  const { data, error } = await q.select(CAMPOS_COHORTE).single();
  if (error) throw fallo('guardar');
  return data;
}

/** Borra la cohorte con sus sesiones y su lista de estudiantes (las inscripciones no se tocan). */
export async function eliminarCohorte(id) {
  const sb = await obtenerSupabase();
  const { error, count } = await sb.from('cohortes').delete({ count: 'exact' }).eq('id', id);
  if (error) throw fallo('guardar');
  // Sin permiso, Supabase no da error: simplemente no borra nada
  if (!count) throw fallo('no_borrada');
}

export async function guardarSesion({ id, cohorte_id, inicia_en, duracion_min, tema, descripcion, modalidad, lugar, enlace }) {
  const sb = await obtenerSupabase();
  const fila = {
    cohorte_id,
    inicia_en,
    duracion_min: Number(duracion_min),
    tema: tema.trim(),
    descripcion: descripcion?.trim() || null,
    modalidad,
    lugar: lugar?.trim() || null,
    enlace: enlace?.trim() || null,
  };
  const q = id ? sb.from('cohorte_sesiones').update(fila).eq('id', id) : sb.from('cohorte_sesiones').insert(fila);
  const { data, error } = await q.select(CAMPOS_SESION).single();
  if (error) throw fallo('guardar');
  return data;
}

export async function eliminarSesion(id) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('cohorte_sesiones').delete().eq('id', id);
  if (error) throw fallo('guardar');
}

export async function quitarEstudiante(cohorteId, inscripcionId) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('cohorte_inscritos').delete().eq('cohorte_id', cohorteId).eq('inscripcion_id', inscripcionId);
  if (error) throw fallo('guardar');
}

const PAGADAS = ['pagado', 'acceso_enviado'];

/** Inscritos al curso de café (en cualquier estado de pago), para elegir a quién agregar. Un mismo correo sale una
 *  sola vez: la inscripción pagada si tiene alguna; si no, la más reciente. */
export async function listarInscritosCurso() {
  const sb = await obtenerSupabase();
  const { data, error } = await sb
    .from('inscripciones_curso')
    .select('id, nombre, correo, telefono, pais, estado, alumno_id, creado_en')
    .order('creado_en', { ascending: false });
  if (error) throw fallo('cargar');
  const vistos = new Set();
  return data
    .map((i) => ({ ...i, pagado: PAGADAS.includes(i.estado) }))
    .sort((a, b) => Number(b.pagado) - Number(a.pagado))
    .filter((i) => {
      const c = i.correo.trim().toLowerCase();
      if (vistos.has(c)) return false;
      vistos.add(c);
      return true;
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

async function llamar(cuerpo) {
  const sb = await obtenerSupabase();
  if (!sb) throw fallo('sin_configurar');
  const { data } = await sb.auth.getSession();
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/cohortes-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON, Authorization: `Bearer ${data.session?.access_token ?? ''}` },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    throw fallo('red');
  }
  const res = await r.json().catch(() => ({}));
  if (!r.ok) throw fallo(res.error || 'servidor');
  return res;
}

/** Agrega estudiantes y (si notificar) les envía el horario. Devuelve { agregados, enviados, correo }. */
export const agregarEstudiantes = (cohorteId, inscripcionIds, notificar = true) => llamar({ accion: 'agregar', cohorte_id: cohorteId, inscripcion_ids: inscripcionIds, notificar });

/** Reenvía el horario a toda la cohorte (o solo a inscripcionIds). Devuelve { enviados, correo }. */
export const notificarCohorte = (cohorteId, inscripcionIds) => llamar({ accion: 'notificar', cohorte_id: cohorteId, ...(inscripcionIds ? { inscripcion_ids: inscripcionIds } : {}) });

// ── Aula ───────────────────────────────────────────────────────────────────────
/** Cohortes del estudiante conectado con sus sesiones. [] si no está en ninguna (o la migración no está aplicada). */
export async function misCohortes() {
  const sb = await obtenerSupabase();
  const ids = await sb.rpc('aula_mis_cohortes');
  if (ids.error) return { cohortes: [], disponible: false };
  if (!ids.data?.length) return { cohortes: [], disponible: true };
  const { data, error } = await sb.from('cohortes').select(`${CAMPOS_COHORTE}, sesiones:cohorte_sesiones(${CAMPOS_SESION})`).in('id', ids.data);
  if (error) return { cohortes: [], disponible: false };
  return { cohortes: data, disponible: true };
}
