// Estudiantes del curso desde el panel (función "alumnos-admin", usa la service role):
// crear un estudiante que pagó por fuera de Stripe, enviarle o reenviarle el acceso al aula y ver su cuenta.
import { obtenerSupabase, SUPABASE_ANON, SUPABASE_URL } from '../lib/supabase';

const fallo = (codigo, campos) => Object.assign(new Error(codigo), { codigo, campos });

async function llamar(cuerpo) {
  const sb = await obtenerSupabase();
  if (!sb) throw fallo('sin_configurar');
  const { data } = await sb.auth.getSession();
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/alumnos-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON, Authorization: `Bearer ${data.session?.access_token ?? ''}` },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    throw fallo('red');
  }
  const res = await r.json().catch(() => ({}));
  if (!r.ok) throw fallo(res.error || 'servidor', res.campos);
  return res;
}

/** envio: 'correo' (Supabase le envía la invitación) | 'enlace' (devuelve { enlace } para compartirlo a mano).
 *  Devuelve { id, enlace?, error_acceso? }: si error_acceso, la inscripción quedó creada pero el acceso no salió. */
export const crearEstudiante = (datos, envio) => llamar({ accion: 'crear', ...datos, envio });

/** Envía (o reenvía) el acceso al aula de una inscripción pagada. Devuelve { enlace? }. */
export const enviarAcceso = (inscripcionId, envio) => llamar({ accion: 'acceso', inscripcion_id: inscripcionId, envio });

/** Enlace nuevo de contraseña para un alumno con acceso (el anterior venció o se usó). Devuelve { enlace?, telefono? }. */
export const enviarClaveAlumno = (alumnoId, envio) => llamar({ accion: 'alumno', alumno_id: alumnoId, envio });

/** { cuenta: null | { correo, creada, invitado, confirmada, ultimo_ingreso, alumno: { activo, herramientas_hasta } } } */
export const cuentaEstudiante = (inscripcionId) => llamar({ accion: 'cuenta', inscripcion_id: inscripcionId });
