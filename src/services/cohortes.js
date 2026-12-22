// Cohortes: grupos de estudiantes con sesiones presenciales o en vivo.
// · Panel (/admin/cohortes, permiso "cohortes"): crear y editar cohortes y sesiones, quitar estudiantes → directo a
//   Supabase (las políticas solo dejan al equipo). Agregar estudiantes y enviarles el horario → función "cohortes-admin".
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
    .select(`${CAMPOS_COHORTE}, sesiones:cohorte_sesiones(${CAMPOS_SESION}), estudiantes:cohorte_alumnos(count)`)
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
    sb.from('cohorte_alumnos').select('alumno_id, agregado_en, notificado_en, alumno:alumnos(nombre, correo, activo)').eq('cohorte_id', id).order('agregado_en'),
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

export async function eliminarCohorte(id) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('cohortes').delete().eq('id', id);
  if (error) throw fallo('guardar');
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

export async function quitarEstudiante(cohorteId, alumnoId) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('cohorte_alumnos').delete().eq('cohorte_id', cohorteId).eq('alumno_id', alumnoId);
  if (error) throw fallo('guardar');
}

/** Estudiantes del aula (cuentas activas) para elegir a quién agregar. */
export async function listarEstudiantesAula() {
  const sb = await obtenerSupabase();
  const { data, error } = await sb.from('alumnos').select('id, nombre, correo, creado_en').eq('activo', true).order('nombre');
  if (error) throw fallo('cargar');
  return data;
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
export const agregarEstudiantes = (cohorteId, alumnoIds, notificar = true) => llamar({ accion: 'agregar', cohorte_id: cohorteId, alumno_ids: alumnoIds, notificar });

/** Reenvía el horario a toda la cohorte (o solo a alumnoIds). Devuelve { enviados, correo }. */
export const notificarCohorte = (cohorteId, alumnoIds) => llamar({ accion: 'notificar', cohorte_id: cohorteId, ...(alumnoIds ? { alumno_ids: alumnoIds } : {}) });

// ── Aula ───────────────────────────────────────────────────────────────────────
/** Cohortes del estudiante conectado con sus sesiones. [] si no está en ninguna (o la migración no está aplicada). */
export async function misCohortes(alumnoId) {
  const sb = await obtenerSupabase();
  const { data, error } = await sb
    .from('cohorte_alumnos')
    .select(`agregado_en, cohorte:cohortes(${CAMPOS_COHORTE}, sesiones:cohorte_sesiones(${CAMPOS_SESION}))`)
    .eq('alumno_id', alumnoId);
  if (error) return { cohortes: [], disponible: false };
  return { cohortes: data.map((r) => r.cohorte).filter(Boolean), disponible: true };
}
