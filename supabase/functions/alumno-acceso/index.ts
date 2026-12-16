// Acceso de los alumnos al aula del curso (cuentas de Supabase Auth + tabla alumnos).
//
// Acciones (POST JSON, público: no exige sesión):
//   · estado  { session_id }          → después de Stripe: ¿el pago está confirmado? ¿ya tiene cuenta?
//   · crear   { session_id, clave }   → crea la cuenta con la contraseña que la persona definió. Solo una vez:
//                                        si la cuenta ya existe responde "cuenta_existe" (no sirve para cambiar claves).
//   · preparar { correo }             → "olvidé / no creé mi contraseña": si ese correo tiene una compra pagada y aún
//                                        no tiene cuenta, la crea (con clave aleatoria) para que el navegador pida el
//                                        correo de recuperación. Siempre responde ok (no revela qué correos compraron).
//
// El pago se verifica preguntándole a Stripe por la sesión de Checkout (no se espera al webhook).
// session_id solo lo conoce quien pagó: Stripe lo pone en la URL de regreso.
//
// Secretos: STRIPE_SECRET_KEY (el mismo de pago-curso), STRIPE_SECRET_KEY_TEST (opcional, modo pruebas),
// ALLOWED_ORIGINS (opcional). La llave se elige por el id de la sesión: cs_test_… → pruebas, cs_live_… → producción.
// Despliegue: supabase functions deploy alumno-acceso --no-verify-jwt
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.45.4';

const ORIGENES = (Deno.env.get('ALLOWED_ORIGINS') || '*').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);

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

type Inscripcion = { id: string; nombre: string; correo: string; estado: string; alumno_id: string | null };

const SIN_DECIMALES = new Set(['bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf']);

/** Sesión de Stripe pagada + su inscripción. Lanza Fallo si no existe; pagado=false si aún se procesa. */
async function verificarPago(sb: SupabaseClient, sessionId: unknown) {
  if (typeof sessionId !== 'string' || !/^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId)) throw new Fallo('sesion_invalida');
  const STRIPE = Deno.env.get(sessionId.startsWith('cs_test_') ? 'STRIPE_SECRET_KEY_TEST' : 'STRIPE_SECRET_KEY');
  if (!STRIPE) throw new Fallo('sin_configurar', 500);
  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, { headers: { Authorization: `Bearer ${STRIPE}` } });
  if (r.status === 404) throw new Fallo('sesion_invalida', 404);
  const s = await r.json();
  if (!r.ok) throw new Fallo('stripe', 502);

  const id = s.client_reference_id || s.metadata?.inscripcion_id;
  const { data: ins } = await sb.from('inscripciones_curso').select('id, nombre, correo, estado, alumno_id').eq('id', id).maybeSingle();
  if (!ins) throw new Fallo('sesion_invalida', 404);

  const pagado = s.payment_status === 'paid' && ins.estado !== 'reembolsado';
  if (pagado && ins.estado !== 'acceso_enviado') {
    // Por si el webhook aún no llegó: deja el pago registrado (el webhook lo vuelve a escribir igual)
    const moneda = String(s.currency || '').toLowerCase();
    await sb
      .from('inscripciones_curso')
      .update({
        estado: 'pagado',
        pagado_en: new Date().toISOString(),
        monto: SIN_DECIMALES.has(moneda) ? s.amount_total : (s.amount_total ?? 0) / 100,
        moneda: moneda.toUpperCase(),
        stripe_payment_intent: s.payment_intent ?? null,
      })
      .eq('id', ins.id)
      .in('estado', ['pendiente', 'abandonado']);
  }
  return { pagado, ins: ins as Inscripcion };
}

/** ¿Ya hay una cuenta de alumno para esta compra o este correo? */
async function cuentaDe(sb: SupabaseClient, ins: Inscripcion) {
  if (ins.alumno_id) return ins.alumno_id;
  const { data } = await sb.rpc('id_usuario_por_correo', { c: ins.correo });
  return (data as string | null) ?? null;
}

/** Deja la cuenta como alumno de esta compra (crea la fila de alumnos y enlaza la inscripción). */
async function enlazarAlumno(sb: SupabaseClient, userId: string, ins: Inscripcion) {
  const { error } = await sb.from('alumnos').upsert({ id: userId, nombre: ins.nombre, correo: ins.correo, inscripcion_id: ins.id, activo: true }, { onConflict: 'id' });
  if (error) throw new Fallo('guardar', 500);
  await sb.from('inscripciones_curso').update({ alumno_id: userId, estado: 'acceso_enviado' }).eq('id', ins.id);
}

async function crearCuenta(sb: SupabaseClient, ins: Inscripcion, clave: string) {
  const { data, error } = await sb.auth.admin.createUser({ email: ins.correo, password: clave, email_confirm: true, user_metadata: { nombre: ins.nombre } });
  if (error || !data.user) throw new Fallo(/already|registered|exists/i.test(error?.message ?? '') ? 'cuenta_existe' : 'crear', 409);
  try {
    await enlazarAlumno(sb, data.user.id, ins);
  } catch (e) {
    await sb.auth.admin.deleteUser(data.user.id); // no dejar una cuenta a medias
    throw e;
  }
}

const claveAleatoria = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');

Deno.serve(async (req) => {
  const headers = cors(req.headers.get('origin'));
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  try {
    const raw = await req.text();
    if (raw.length > 4096) throw new Fallo('demasiado_grande', 413);
    const b = JSON.parse(raw || '{}');

    switch (b.accion) {
      case 'estado': {
        const { pagado, ins } = await verificarPago(sb, b.session_id);
        if (!pagado) return json({ pagado: false });
        const cuenta = await cuentaDe(sb, ins);
        // Si la cuenta ya existía (p. ej. compró antes o es del equipo), se enlaza como alumno: entra con su clave de siempre
        if (cuenta && !ins.alumno_id) await enlazarAlumno(sb, cuenta, ins);
        return json({ pagado: true, nombre: ins.nombre, correo: ins.correo, cuenta: !!cuenta });
      }

      case 'crear': {
        if (typeof b.clave !== 'string' || b.clave.length < 8 || b.clave.length > 72) return json({ error: 'validacion', campos: ['clave'] }, 422);
        const { pagado, ins } = await verificarPago(sb, b.session_id);
        if (!pagado) throw new Fallo('no_pagado', 402);
        const cuenta = await cuentaDe(sb, ins);
        if (cuenta) {
          if (!ins.alumno_id) await enlazarAlumno(sb, cuenta, ins);
          throw new Fallo('cuenta_existe', 409);
        }
        await crearCuenta(sb, ins, b.clave);
        return json({ ok: true, correo: ins.correo });
      }

      case 'preparar': {
        const correo = typeof b.correo === 'string' ? b.correo.trim().toLowerCase().slice(0, 160) : '';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return json({ error: 'validacion', campos: ['correo'] }, 422);
        const { data: ins } = await sb
          .from('inscripciones_curso')
          .select('id, nombre, correo, estado, alumno_id')
          .eq('correo', correo)
          .in('estado', ['pagado', 'acceso_enviado'])
          .order('pagado_en', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (ins) {
          const cuenta = await cuentaDe(sb, ins as Inscripcion);
          if (!cuenta) await crearCuenta(sb, ins as Inscripcion, claveAleatoria());
          else if (!ins.alumno_id) await enlazarAlumno(sb, cuenta, ins as Inscripcion);
        }
        return json({ ok: true });
      }

      default:
        throw new Fallo('accion');
    }
  } catch (e) {
    if (e instanceof Fallo) return json({ error: e.codigo }, e.status);
    if (e instanceof SyntaxError) return json({ error: 'json' }, 400);
    console.error(e);
    return json({ error: 'servidor' }, 500);
  }
});
