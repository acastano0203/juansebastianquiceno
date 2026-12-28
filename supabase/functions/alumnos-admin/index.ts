// Estudiantes del curso desde el panel (/admin/inscripciones y /admin/curso → Alumnos):
//   · crear  { nombre, correo, telefono, pais, ciudad, direccion?, monto?, moneda?, notas?, envio }
//            → alumno que pagó por fuera de Stripe (transferencia, efectivo…): crea la inscripción como "pagado"
//              (origen "manual") y le da acceso al aula.
//   · acceso { inscripcion_id, envio }
//            → da o vuelve a dar acceso a una inscripción pagada. Sin cuenta: la crea con una invitación.
//              Con cuenta: enlace para definir una contraseña nueva (recuperación).
//   · cuenta { inscripcion_id } → datos de la cuenta del aula (correo, creada, último ingreso, acceso activo).
//   · alumno { alumno_id, envio } → a un alumno que ya tiene cuenta y acceso, enlace nuevo para crear su contraseña
//              (el anterior venció o se usó). No cambia su acceso ni su inscripción. Devuelve { telefono?, enlace? }.
//
// envio: "correo" → Supabase Auth le envía el correo (plantillas "Invite user" / "Reset password").
//        "enlace" → no envía nada: devuelve el enlace para que el equipo lo comparta (p. ej. por WhatsApp).
// La contraseña la define siempre el estudiante en /aula/nueva-clave: el equipo nunca la ve ni la conoce.
//
// Quién puede llamarla: una cuenta del panel con perfil activo y permiso "inscripciones" (o administrador).
// La acción "alumno" también se permite con el permiso "curso".
// Secretos: SITE_URL (el mismo de pago-curso: a dónde lleva el enlace), ALLOWED_ORIGINS (opcional).
// Despliegue: supabase functions deploy alumnos-admin --no-verify-jwt   (el token se verifica abajo)
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.45.4';

const ORIGENES = (Deno.env.get('ALLOWED_ORIGINS') || '*').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
const SITIOS = (Deno.env.get('SITE_URL') || '').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);

function cors(origin: string | null) {
  const permitido = ORIGENES.includes('*') ? '*' : origin && ORIGENES.includes(origin) ? origin : ORIGENES[0];
  return {
    'Access-Control-Allow-Origin': permitido,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

class Fallo extends Error {
  constructor(public codigo: string, public status = 400) {
    super(codigo);
  }
}

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const MONEDAS = ['USD', 'COP', 'EUR'];

type Inscripcion = { id: string; nombre: string; correo: string; estado: string; alumno_id: string | null };

function validarNuevo(b: Record<string, unknown>) {
  const v = {
    nombre: texto(b.nombre, 120),
    correo: texto(b.correo, 160).toLowerCase(),
    telefono: texto(b.telefono, 30).replace(/[^\d+]/g, ''),
    pais: texto(b.pais, 60),
    ciudad: texto(b.ciudad, 80),
    // La tabla exige dirección: si el equipo no la tiene, queda constancia de que no se registró
    direccion: texto(b.direccion, 200) || 'No registrada',
    notas: texto(b.notas, 1000) || null,
    moneda: MONEDAS.includes(String(b.moneda)) ? String(b.moneda) : 'USD',
    monto: b.monto === '' || b.monto === null || b.monto === undefined ? null : Number(b.monto),
  };
  const campos: string[] = [];
  if (v.nombre.length < 2) campos.push('nombre');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.correo)) campos.push('correo');
  const digitos = v.telefono.replace(/\D/g, '').length;
  if (digitos < 7 || digitos > 15) campos.push('telefono');
  if (v.pais.length < 2) campos.push('pais');
  if (v.ciudad.length < 2) campos.push('ciudad');
  if (v.direccion.length < 4) campos.push('direccion');
  if (v.monto !== null && (!Number.isFinite(v.monto) || v.monto < 0)) campos.push('monto');
  return { campos, v };
}

async function inscripcion(sb: SupabaseClient, id: unknown): Promise<Inscripcion> {
  if (typeof id !== 'string') throw new Fallo('no_existe', 404);
  const { data } = await sb.from('inscripciones_curso').select('id, nombre, correo, estado, alumno_id').eq('id', id).maybeSingle();
  if (!data) throw new Fallo('no_existe', 404);
  return data;
}

/** Id de la cuenta de Auth del estudiante (la enlazada o la que tenga ese correo), o null. */
async function cuentaDe(sb: SupabaseClient, ins: Inscripcion) {
  if (ins.alumno_id) return ins.alumno_id;
  const { data } = await sb.rpc('id_usuario_por_correo', { c: ins.correo });
  return (data as string | null) ?? null;
}

/** Deja la cuenta como alumno activo de esta compra (igual que alumno-acceso). */
async function enlazarAlumno(sb: SupabaseClient, userId: string, ins: Inscripcion) {
  const { error } = await sb.from('alumnos').upsert({ id: userId, nombre: ins.nombre, correo: ins.correo, inscripcion_id: ins.id, activo: true }, { onConflict: 'id' });
  if (error) throw new Fallo('guardar', 500);
  await sb.from('inscripciones_curso').update({ alumno_id: userId, estado: 'acceso_enviado' }).eq('id', ins.id);
}

/** Invitación (sin cuenta) o recuperación (con cuenta), por correo o como enlace. Devuelve { enlace? }. */
async function darAcceso(sb: SupabaseClient, ins: Inscripcion, envio: string, sitio: string) {
  if (!['pagado', 'acceso_enviado'].includes(ins.estado)) throw new Fallo('no_pagado', 409);
  const redirectTo = `${sitio}/aula/nueva-clave`;
  const data = { nombre: ins.nombre };
  const cuenta = await cuentaDe(sb, ins);

  if (envio === 'enlace') {
    const { data: r, error } = await sb.auth.admin.generateLink({ type: cuenta ? 'recovery' : 'invite', email: ins.correo, options: { redirectTo, data } });
    if (error || !r?.user) {
      console.error('generateLink', error?.message);
      throw new Fallo('enlace', 502);
    }
    await enlazarAlumno(sb, r.user.id, ins);
    return { enlace: r.properties.action_link };
  }

  if (!cuenta) {
    const { data: r, error } = await sb.auth.admin.inviteUserByEmail(ins.correo, { redirectTo, data });
    if (error || !r?.user) {
      console.error('invite', error?.message);
      throw new Fallo(/rate|limit/i.test(error?.message ?? '') ? 'limite_correos' : 'correo', 502);
    }
    await enlazarAlumno(sb, r.user.id, ins);
  } else {
    await enlazarAlumno(sb, cuenta, ins);
    const { error } = await sb.auth.resetPasswordForEmail(ins.correo, { redirectTo });
    if (error) {
      console.error('recovery', error.message);
      throw new Fallo(/rate|limit|seconds/i.test(error.message) ? 'limite_correos' : 'correo', 502);
    }
  }
  return {};
}

/** Enlace nuevo de contraseña para un alumno con acceso, por correo o para compartir. */
async function nuevaClaveAlumno(sb: SupabaseClient, id: unknown, envio: string, sitio: string) {
  if (typeof id !== 'string') throw new Fallo('no_existe', 404);
  const { data: al } = await sb.from('alumnos').select('id, activo, inscripcion_id').eq('id', id).maybeSingle();
  if (!al) throw new Fallo('no_existe', 404);
  if (!al.activo) throw new Fallo('inactivo', 409);
  const { data: u } = await sb.auth.admin.getUserById(al.id);
  const correo = u?.user?.email;
  if (!correo) throw new Fallo('no_existe', 404);
  const redirectTo = `${sitio}/aula/nueva-clave`;

  if (envio === 'enlace') {
    // El enlace abre la sesión de esa cuenta: si también es del panel, solo se le manda a su propio correo
    const { data: perfil, error: e1 } = await sb.from('perfiles').select('id').eq('id', al.id).maybeSingle();
    if (e1) throw new Fallo('servidor', 500);
    if (perfil) throw new Fallo('es_equipo', 409);
    const { data: r, error } = await sb.auth.admin.generateLink({ type: 'recovery', email: correo, options: { redirectTo } });
    if (error || !r?.properties) {
      console.error('generateLink', error?.message);
      throw new Fallo('enlace', 502);
    }
    const { data: ins } = al.inscripcion_id ? await sb.from('inscripciones_curso').select('telefono').eq('id', al.inscripcion_id).maybeSingle() : { data: null };
    return { enlace: r.properties.action_link, telefono: ins?.telefono ?? null };
  }

  const { error } = await sb.auth.resetPasswordForEmail(correo, { redirectTo });
  if (error) {
    console.error('recovery', error.message);
    throw new Fallo(/rate|limit|seconds/i.test(error.message) ? 'limite_correos' : 'correo', 502);
  }
  return {};
}

Deno.serve(async (req) => {
  const headers = cors(req.headers.get('origin'));
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  try {
    // 1. ¿Quién llama? Token de sesión del panel con el permiso que pide la acción
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: auth } = await sb.auth.getUser(token);
    if (!auth?.user) throw new Fallo('sesion', 401);
    const { data: mio } = await sb.from('perfiles').select('activo, rol:roles(sistema, permisos)').eq('id', auth.user.id).maybeSingle();
    const miRol = mio as unknown as { activo: boolean; rol: { sistema: boolean; permisos: string[] } } | null;
    const b = await req.json().catch(() => ({}));
    const permisos = b.accion === 'alumno' ? ['inscripciones', 'curso'] : ['inscripciones'];
    if (!miRol?.activo || !(miRol.rol.sistema || permisos.some((p) => miRol.rol.permisos.includes(p)))) throw new Fallo('permiso', 403);

    // El enlace lleva al mismo sitio desde donde trabaja el equipo (si está en SITE_URL); si no, al principal
    const origen = (req.headers.get('origin') || '').replace(/\/+$/, '');
    const sitio = SITIOS.includes(origen) ? origen : SITIOS[0];

    const envio = b.envio === 'enlace' ? 'enlace' : 'correo';

    switch (b.accion) {
      case 'crear': {
        if (!sitio) throw new Fallo('sin_configurar', 500);
        const { campos, v } = validarNuevo(b);
        if (campos.length) return json({ error: 'validacion', campos }, 422);
        // Ya tiene una compra activa: no se duplica (se le reenvía el acceso desde su ficha)
        const { count } = await sb.from('inscripciones_curso').select('id', { count: 'exact', head: true }).eq('correo', v.correo).in('estado', ['pagado', 'acceso_enviado']);
        if ((count ?? 0) > 0) throw new Fallo('ya_inscrito', 409);

        const { data: fila, error } = await sb
          .from('inscripciones_curso')
          .insert({ ...v, estado: 'pagado', origen: 'manual', idioma: 'es', pagado_en: new Date().toISOString() })
          .select('id, nombre, correo, estado, alumno_id')
          .single();
        if (error || !fila) {
          console.error('insert', error?.message);
          throw new Fallo('guardar', 500);
        }
        // Si el envío falla (p. ej. límite de correos), la inscripción queda y el acceso se reintenta desde la ficha
        try {
          const r = await darAcceso(sb, fila, envio, sitio);
          return json({ id: fila.id, ...r });
        } catch (e) {
          return json({ id: fila.id, error_acceso: e instanceof Fallo ? e.codigo : 'servidor' });
        }
      }

      case 'acceso': {
        if (!sitio) throw new Fallo('sin_configurar', 500);
        const ins = await inscripcion(sb, b.inscripcion_id);
        return json({ ok: true, ...(await darAcceso(sb, ins, envio, sitio)) });
      }

      case 'alumno': {
        if (!sitio) throw new Fallo('sin_configurar', 500);
        return json({ ok: true, ...(await nuevaClaveAlumno(sb, b.alumno_id, envio, sitio)) });
      }

      case 'cuenta': {
        const ins = await inscripcion(sb, b.inscripcion_id);
        const id = await cuentaDe(sb, ins);
        if (!id) return json({ cuenta: null });
        const [{ data: u }, { data: al }] = await Promise.all([
          sb.auth.admin.getUserById(id),
          sb.from('alumnos').select('activo, herramientas_hasta, creado_en').eq('id', id).maybeSingle(),
        ]);
        if (!u?.user) return json({ cuenta: null });
        return json({
          cuenta: {
            correo: u.user.email,
            creada: u.user.created_at,
            invitado: u.user.invited_at ?? null,
            confirmada: u.user.email_confirmed_at ?? null,
            ultimo_ingreso: u.user.last_sign_in_at ?? null,
            alumno: al ?? null,
          },
        });
      }

      default:
        throw new Fallo('accion');
    }
  } catch (e) {
    if (e instanceof Fallo) return json({ error: e.codigo }, e.status);
    console.error(e);
    return json({ error: 'servidor' }, 500);
  }
});
