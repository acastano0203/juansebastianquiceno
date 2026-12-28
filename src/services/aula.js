// Datos del aula del curso (alumnos) y de su administración (/admin/curso).
// Todo pasa por Supabase con la sesión de quien está conectado: las políticas de la base deciden qué puede ver
// (alumno activo: lo publicado; equipo con permiso "curso": todo). Crear la cuenta del alumno lo hace la función
// "alumno-acceso" porque necesita la service role.
import { obtenerSupabase, SUPABASE_ANON, SUPABASE_URL, supabaseConfigurado } from '../lib/supabase';
import { misCohortes } from './cohortes';

export const aulaDisponible = supabaseConfigurado;
export const BUCKET_MATERIALES = 'curso-materiales';
export const MAX_MATERIAL = 50 * 1024 * 1024; // igual al límite del bucket

const fallo = (codigo, extra) => Object.assign(new Error(codigo), { codigo, ...extra });

// ── Cuenta del alumno (función alumno-acceso) ──────────────────────────────────
async function acceso(cuerpo) {
  if (!supabaseConfigurado) throw fallo('sin_configurar');
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/alumno-acceso`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    throw fallo('red');
  }
  const res = await r.json().catch(() => ({}));
  if (!r.ok) throw fallo(res.error || 'servidor');
  return res;
}

/** { pagado, nombre?, correo?, cuenta? } */
export const estadoCompra = (sessionId) => acceso({ accion: 'estado', session_id: sessionId });

/** Crea la cuenta con la contraseña elegida y deja la sesión iniciada. */
export async function crearCuentaAlumno(sessionId, clave) {
  const { correo } = await acceso({ accion: 'crear', session_id: sessionId, clave });
  await iniciarSesion(correo, clave);
}

export async function iniciarSesion(correo, clave) {
  const sb = await obtenerSupabase();
  const { error } = await sb.auth.signInWithPassword({ email: correo.trim(), password: clave });
  if (error) throw fallo('datos');
}

/** Olvidé / no creé mi contraseña: prepara la cuenta si compró y envía el correo para definir la clave. */
export async function enviarEnlaceClave(correo) {
  await acceso({ accion: 'preparar', correo });
  const sb = await obtenerSupabase();
  const { error } = await sb.auth.resetPasswordForEmail(correo.trim(), { redirectTo: `${window.location.origin}/aula/nueva-clave` });
  if (error && !/rate|seconds/i.test(error.message)) throw fallo('correo');
  if (error) throw fallo('espera');
}

export async function cambiarMiClave(clave) {
  const sb = await obtenerSupabase();
  const { error } = await sb.auth.updateUser({ password: clave });
  if (error) throw fallo(/different|same/i.test(error.message) ? 'igual' : 'guardar');
}

export async function cerrarSesion() {
  const sb = await obtenerSupabase();
  await sb?.auth.signOut();
}

/**
 * ¿Quién está en el aula? null si no hay sesión. equipo=true si es del panel con permiso "curso" (vista previa).
 * activo=false si la cuenta no es alumno (o fue desactivada) ni del equipo.
 */
export async function quienSoy() {
  const sb = await obtenerSupabase();
  const { data } = await sb.auth.getSession();
  const u = data.session?.user;
  if (!u) return null;
  // herramientas_hasta (Simulador y Cubicaje) llega con la migración 20261205000000; si aún no existe la columna,
  // se lee sin ella para no dejar al alumno por fuera del aula
  const alumno = async () => {
    const r = await sb.from('alumnos').select('nombre, activo, herramientas_hasta').eq('id', u.id).maybeSingle();
    return r.error ? sb.from('alumnos').select('nombre, activo').eq('id', u.id).maybeSingle() : r;
  };
  const [{ data: al }, { data: equipo }] = await Promise.all([alumno(), sb.rpc('tiene_permiso', { modulo: 'curso' })]);
  if (al?.activo) return { id: u.id, correo: u.email, nombre: al.nombre, equipo: !!equipo, activo: true, herramientasHasta: al.herramientas_hasta || null };
  if (equipo) {
    const { data: pf } = await sb.from('perfiles').select('nombre').eq('id', u.id).maybeSingle();
    return { id: u.id, correo: u.email, nombre: pf?.nombre || u.email, equipo: true, activo: true };
  }
  return { id: u.id, correo: u.email, nombre: al?.nombre || u.email, equipo: false, activo: false };
}

// ── Aula ───────────────────────────────────────────────────────────────────────
/** Todo lo que el alumno necesita: lecciones publicadas, materiales, tests (sin respuestas), su progreso e intentos. */
export async function cargarAula(alumnoId) {
  const sb = await obtenerSupabase();
  const [lec, mat, tests, prog, ints, apu, coh] = await Promise.all([
    sb.from('curso_lecciones').select('id, orden, titulo, descripcion, vimeo_url, duracion_min').eq('publicada', true).order('orden').order('creado_en'),
    sb.from('curso_materiales').select('id, leccion_id, titulo, tipo, ruta, url, tamano').order('creado_en'),
    sb.rpc('aula_tests'),
    sb.from('curso_progreso').select('leccion_id').eq('alumno_id', alumnoId),
    sb.from('curso_intentos').select('test_id, puntaje, aprobado, creado_en').eq('alumno_id', alumnoId),
    sb.from('curso_apuntes').select(CAMPOS_APUNTE).eq('alumno_id', alumnoId).order('creado_en'),
    misCohortes(),
  ]);
  const error = [lec, mat, tests, prog, ints].find((r) => r.error);
  if (error) throw fallo('cargar');
  return {
    lecciones: lec.data,
    materiales: mat.data,
    tests: tests.data,
    completadas: prog.data.map((p) => p.leccion_id),
    intentos: ints.data,
    // Si la migración de apuntes aún no está aplicada, el aula sigue funcionando sin ellos
    apuntes: apu.error ? [] : apu.data,
    apuntesDisponibles: !apu.error,
    // Cohortes (sesiones presenciales o en vivo) en las que el equipo programó al alumno; [] sin la migración
    cohortes: coh.cohortes,
  };
}

// ── Apuntes personales (privados del alumno) ──────────────────────────────────
const CAMPOS_APUNTE = 'id, leccion_id, texto, creado_en, actualizado_en';

export async function crearApunte(leccionId, texto) {
  const sb = await obtenerSupabase();
  const { data, error } = await sb.from('curso_apuntes').insert({ leccion_id: leccionId, texto: texto.trim() }).select(CAMPOS_APUNTE).single();
  if (error) throw fallo('guardar');
  return data;
}

export async function editarApunte(id, texto) {
  const sb = await obtenerSupabase();
  const { data, error } = await sb.from('curso_apuntes').update({ texto: texto.trim() }).eq('id', id).select(CAMPOS_APUNTE).single();
  if (error) throw fallo('guardar');
  return data;
}

export async function borrarApunte(id) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('curso_apuntes').delete().eq('id', id);
  if (error) throw fallo('guardar');
}

export async function marcarLeccion(leccionId, vista) {
  const sb = await obtenerSupabase();
  const { error } = vista
    ? await sb.from('curso_progreso').upsert({ leccion_id: leccionId }, { onConflict: 'alumno_id,leccion_id', ignoreDuplicates: true })
    : await sb.from('curso_progreso').delete().eq('leccion_id', leccionId);
  if (error) throw fallo('guardar');
}

/** Califica en la base: { puntaje, aprobado, buenas, total, aciertos[] } */
export async function enviarTest(testId, respuestas) {
  const sb = await obtenerSupabase();
  const { data, error } = await sb.rpc('aula_enviar_test', { p_test: testId, p_respuestas: respuestas });
  if (error) throw fallo('guardar');
  return data;
}

/** Enlace de descarga temporal (1 hora) para un archivo del bucket privado. */
export async function enlaceMaterial(ruta) {
  const sb = await obtenerSupabase();
  const { data, error } = await sb.storage.from(BUCKET_MATERIALES).createSignedUrl(ruta, 3600, { download: true });
  if (error) throw fallo('descargar');
  return data.signedUrl;
}

export async function listarComentarios(leccionId) {
  const sb = await obtenerSupabase();
  let q = sb.from('curso_comentarios').select('id, leccion_id, respuesta_a, autor_id, autor_nombre, es_equipo, texto, creado_en').order('creado_en', { ascending: false });
  q = leccionId ? q.eq('leccion_id', leccionId) : q.limit(200);
  const { data, error } = await q;
  if (error) throw fallo('cargar');
  return data;
}

/** El autor (nombre, si es del equipo) lo pone la base. */
export async function comentar(leccionId, texto, respuestaA = null) {
  const sb = await obtenerSupabase();
  const { data, error } = await sb
    .from('curso_comentarios')
    .insert({ leccion_id: leccionId, texto: texto.trim(), respuesta_a: respuestaA, autor_nombre: '-' })
    .select('id, leccion_id, respuesta_a, autor_id, autor_nombre, es_equipo, texto, creado_en')
    .single();
  if (error) throw fallo('guardar');
  return data;
}

export async function borrarComentario(id) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('curso_comentarios').delete().eq('id', id);
  if (error) throw fallo('guardar');
}

// ── Administración (/admin/curso) ──────────────────────────────────────────────
export async function cargarAdminCurso() {
  const sb = await obtenerSupabase();
  const [lec, mat, tests] = await Promise.all([
    sb.from('curso_lecciones').select('*').order('orden').order('creado_en'),
    sb.from('curso_materiales').select('*').order('creado_en'),
    sb.from('curso_tests').select('*').order('creado_en'),
  ]);
  if (lec.error || mat.error || tests.error) throw fallo('cargar');
  return { lecciones: lec.data, materiales: mat.data, tests: tests.data };
}

export async function guardarLeccion({ id, titulo, descripcion, vimeo_url, duracion_min, publicada, orden }) {
  const sb = await obtenerSupabase();
  const fila = {
    titulo: titulo.trim(),
    descripcion: descripcion?.trim() || null,
    vimeo_url: vimeo_url?.trim() || null,
    duracion_min: duracion_min === '' || duracion_min == null ? null : Number(duracion_min),
    publicada: !!publicada,
  };
  const { data, error } = id
    ? await sb.from('curso_lecciones').update(fila).eq('id', id).select().single()
    : await sb.from('curso_lecciones').insert({ ...fila, orden }).select().single();
  if (error) throw fallo('guardar');
  return data;
}

/** Guarda el nuevo orden (ids en orden). */
export async function reordenarLecciones(ids) {
  const sb = await obtenerSupabase();
  const res = await Promise.all(ids.map((id, i) => sb.from('curso_lecciones').update({ orden: (i + 1) * 10 }).eq('id', id)));
  if (res.some((r) => r.error)) throw fallo('guardar');
}

export async function borrarLeccion(id, rutasArchivos = []) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('curso_lecciones').delete().eq('id', id);
  if (error) throw fallo('guardar');
  if (rutasArchivos.length) await sb.storage.from(BUCKET_MATERIALES).remove(rutasArchivos);
}

const nombreSeguro = (n) =>
  n
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w.-]+/g, '-')
    .replace(/-+/g, '-')
    .slice(-80);

/** Sube el archivo al bucket privado y devuelve su ruta. */
async function subirArchivo(sb, leccionId, archivo) {
  if (archivo.size > MAX_MATERIAL) throw fallo('muy_grande');
  const ruta = `${leccionId}/${Date.now()}-${nombreSeguro(archivo.name)}`;
  const { error } = await sb.storage.from(BUCKET_MATERIALES).upload(ruta, archivo, { contentType: archivo.type || 'application/octet-stream' });
  if (error) throw fallo('subir');
  return ruta;
}

export async function subirMaterial(leccionId, archivo, titulo) {
  const sb = await obtenerSupabase();
  const ruta = await subirArchivo(sb, leccionId, archivo);
  const { data, error } = await sb
    .from('curso_materiales')
    .insert({ leccion_id: leccionId, tipo: 'archivo', ruta, tamano: archivo.size, titulo: (titulo?.trim() || archivo.name).slice(0, 160) })
    .select()
    .single();
  if (error) {
    await sb.storage.from(BUCKET_MATERIALES).remove([ruta]);
    throw fallo('guardar');
  }
  return data;
}

export async function agregarEnlace(leccionId, titulo, url) {
  const sb = await obtenerSupabase();
  const { data, error } = await sb.from('curso_materiales').insert({ leccion_id: leccionId, tipo: 'enlace', titulo: titulo.trim(), url: url.trim() }).select().single();
  if (error) throw fallo('guardar');
  return data;
}

/** Cambia el nombre de un material y, si se indica, su dirección (enlaces) o su archivo (se borra el anterior). */
export async function editarMaterial(m, { titulo, url, archivo }) {
  const sb = await obtenerSupabase();
  const fila = { titulo: titulo.trim() };
  if (m.tipo === 'enlace') fila.url = url;
  else if (archivo) Object.assign(fila, { ruta: await subirArchivo(sb, m.leccion_id, archivo), tamano: archivo.size });
  const { data, error } = await sb.from('curso_materiales').update(fila).eq('id', m.id).select().single();
  if (error) {
    if (fila.ruta) await sb.storage.from(BUCKET_MATERIALES).remove([fila.ruta]);
    throw fallo('guardar');
  }
  if (fila.ruta) await sb.storage.from(BUCKET_MATERIALES).remove([m.ruta]);
  return data;
}

export async function borrarMaterial(m) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('curso_materiales').delete().eq('id', m.id);
  if (error) throw fallo('guardar');
  if (m.ruta) await sb.storage.from(BUCKET_MATERIALES).remove([m.ruta]);
}

export async function guardarTest({ id, despues_de, titulo, descripcion, nota_minima, obligatorio, publicado, preguntas }) {
  const sb = await obtenerSupabase();
  const fila = { despues_de, titulo: titulo.trim(), descripcion: descripcion?.trim() || null, nota_minima: Number(nota_minima), obligatorio, publicado, preguntas };
  const { data, error } = id ? await sb.from('curso_tests').update(fila).eq('id', id).select().single() : await sb.from('curso_tests').insert(fila).select().single();
  if (error) throw fallo('guardar');
  return data;
}

export async function borrarTest(id) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('curso_tests').delete().eq('id', id);
  if (error) throw fallo('guardar');
}

/** Alumnos con su avance: lecciones vistas e intentos por test. */
export async function cargarAlumnos() {
  const sb = await obtenerSupabase();
  const [al, prog, ints] = await Promise.all([
    sb.from('alumnos').select('id, nombre, correo, activo, creado_en').order('creado_en', { ascending: false }),
    sb.from('curso_progreso').select('alumno_id, leccion_id, completada_en'),
    sb.from('curso_intentos').select('alumno_id, test_id, puntaje, aprobado, creado_en'),
  ]);
  if (al.error || prog.error || ints.error) throw fallo('cargar');
  return { alumnos: al.data, progreso: prog.data, intentos: ints.data };
}

export async function activarAlumno(id, activo) {
  const sb = await obtenerSupabase();
  const { error } = await sb.from('alumnos').update({ activo }).eq('id', id);
  if (error) throw fallo('guardar');
}
