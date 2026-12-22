// Cohortes desde el panel (/admin/cohortes): agregar estudiantes y enviarles el horario por correo.
// Los estudiantes son los inscritos que pagaron el curso de café (inscripciones_curso en estado pagado o
// acceso_enviado), tengan o no cuenta en el aula; el correo va al de la inscripción.
//   · agregar   { cohorte_id, inscripcion_ids: uuid[], notificar?: boolean }
//               → los agrega a la cohorte (los que ya estaban se ignoran) y, si notificar (por defecto sí),
//                 les envía un correo con las sesiones programadas: fecha, hora, tema, modalidad y lugar o enlace.
//   · notificar { cohorte_id, inscripcion_ids?: uuid[] }
//               → reenvía el horario (p. ej. después de cambiar o agregar sesiones). Sin inscripcion_ids: a toda la cohorte.
// Crear y editar cohortes y sesiones, y quitar estudiantes, se hace directo desde el panel (lo permiten las políticas).
//
// Respuesta: { agregados, enviados, correo: 'ok' | 'sin_configurar' | 'sin_sesiones' | 'error' }
// Si el correo no está configurado o falla, los estudiantes quedan agregados igual y se puede reenviar después.
//
// Quién puede llamarla: una cuenta del panel con perfil activo y permiso "cohortes" (o administrador).
// Secretos: RESEND_API_KEY y CORREO_REMITENTE (p. ej. «Juan Sebastián Quiceno <cursos@juansebastianquiceno.com>»,
//   con el dominio verificado en Resend), CORREO_RESPONDER_A (opcional), SITE_URL, ALLOWED_ORIGINS (opcional).
// Despliegue: supabase functions deploy cohortes-admin --no-verify-jwt   (el token se verifica abajo)
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.45.4';

const ORIGENES = (Deno.env.get('ALLOWED_ORIGINS') || '*').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
const SITIOS = (Deno.env.get('SITE_URL') || '').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
const RESEND = Deno.env.get('RESEND_API_KEY') || '';
const REMITENTE = Deno.env.get('CORREO_REMITENTE') || '';
const RESPONDER_A = Deno.env.get('CORREO_RESPONDER_A') || '';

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

type Cohorte = { id: string; nombre: string; descripcion: string | null; zona_horaria: string };
type Sesion = { id: string; inicia_en: string; duracion_min: number; tema: string; descripcion: string | null; modalidad: string; lugar: string | null; enlace: string | null };
type Alumno = { id: string; nombre: string; correo: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGADAS = ['pagado', 'acceso_enviado'];
const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && UUID.test(x)))].slice(0, 500) : []);

const esc = (t: string | null | undefined) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function textoSesion(s: Sesion, zona: string) {
  const inicio = new Date(s.inicia_en);
  const fin = new Date(inicio.getTime() + s.duracion_min * 60000);
  const fecha = new Intl.DateTimeFormat('es-CO', { timeZone: zona, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(inicio);
  const hora = new Intl.DateTimeFormat('es-CO', { timeZone: zona, hour: 'numeric', minute: '2-digit' });
  return { fecha: fecha.charAt(0).toUpperCase() + fecha.slice(1), horas: `${hora.format(inicio)} – ${hora.format(fin)}` };
}

function nombreZona(zona: string) {
  const ciudad = zona.split('/').pop()!.replace(/_/g, ' ');
  const gmt = new Intl.DateTimeFormat('es-CO', { timeZone: zona, timeZoneName: 'shortOffset' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value;
  return `hora de ${ciudad}${gmt ? ` (${gmt})` : ''}`;
}

const fechaCal = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function enlaceCalendario(s: Sesion, c: Cohorte) {
  const inicio = new Date(s.inicia_en);
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${s.tema} · ${c.nombre}`,
    dates: `${fechaCal(inicio)}/${fechaCal(new Date(inicio.getTime() + s.duracion_min * 60000))}`,
    details: [s.descripcion, s.modalidad === 'en_vivo' && s.enlace].filter(Boolean).join('\n\n'),
    location: (s.modalidad === 'presencial' ? s.lugar : s.enlace || s.lugar) || '',
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

/** Correo con el horario de la cohorte para un estudiante (HTML + texto plano). */
function correoHorario(a: Alumno, c: Cohorte, sesiones: Sesion[], sitio: string) {
  const zona = nombreZona(c.zona_horaria);
  const nombre = a.nombre.split(' ')[0];
  const aula = sitio ? `${sitio}/aula/cohortes` : '';

  const filas = sesiones
    .map((s, i) => {
      const t = textoSesion(s, c.zona_horaria);
      const donde =
        s.modalidad === 'presencial'
          ? `<strong>Presencial</strong>${s.lugar ? ` · ${esc(s.lugar)}` : ''}`
          : `<strong>En vivo</strong>${s.enlace ? ` · <a href="${esc(s.enlace)}" style="color:#123638">Enlace de la sesión</a>` : ' · el enlace te llegará antes de la sesión'}`;
      return `
        <tr><td style="padding:16px 0;border-top:1px solid #E3EEE4">
          <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#995837">Sesión ${i + 1}</div>
          <div style="font-size:17px;font-weight:600;margin:4px 0 6px;color:#123638">${esc(s.tema)}</div>
          <div style="font-size:15px;color:#123638">${esc(t.fecha)}<br>${esc(t.horas)} <span style="color:#4A6364">(${esc(zona)})</span></div>
          <div style="font-size:14px;color:#123638;margin-top:6px">${donde}</div>
          ${s.descripcion ? `<div style="font-size:14px;color:#4A6364;margin-top:6px;line-height:1.5">${esc(s.descripcion)}</div>` : ''}
          <div style="margin-top:8px"><a href="${esc(enlaceCalendario(s, c))}" style="font-size:13px;color:#123638">Agregar a Google Calendar</a></div>
        </td></tr>`;
    })
    .join('');

  const html = `<!doctype html><html><body style="margin:0;background:#F3F8F3;font-family:Arial,Helvetica,sans-serif;color:#123638">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F8F3;padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px 24px 24px 6px">
      <tr><td style="background:#123638;color:#ffffff;padding:24px 28px;border-radius:24px 24px 0 0">
        <div style="font-size:13px;color:#B8D8B8">Curso de Exportación de Café</div>
        <div style="font-size:24px;font-weight:600;margin-top:4px">${esc(c.nombre)}</div>
      </td></tr>
      <tr><td style="padding:24px 28px">
        <p style="font-size:16px;margin:0 0 12px">Hola ${esc(nombre)},</p>
        <p style="font-size:15px;line-height:1.6;margin:0 0 8px">Quedaste programado en la cohorte <strong>${esc(c.nombre)}</strong>. Estas son tus sesiones:</p>
        ${c.descripcion ? `<p style="font-size:14px;line-height:1.6;color:#4A6364;margin:0 0 8px">${esc(c.descripcion)}</p>` : ''}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${filas}</table>
        ${aula ? `<p style="margin:20px 0 0"><a href="${esc(aula)}" style="display:inline-block;background:#DDBD62;color:#123638;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:999px">Ver mis cohortes en el aula</a></p>` : ''}
        <p style="font-size:13px;line-height:1.6;color:#4A6364;margin:20px 0 0">Si cambia algún horario te avisaremos por este medio. Siempre encontrarás la información actualizada en el aula, en el menú «Cohortes».</p>
      </td></tr>
    </table>
    <p style="font-size:12px;color:#4A6364;margin:16px 0 0">Juan Sebastián Quiceno · Curso de Exportación de Café</p>
  </td></tr></table></body></html>`;

  const text = [
    `Hola ${nombre},`,
    '',
    `Quedaste programado en la cohorte «${c.nombre}». Estas son tus sesiones (${zona}):`,
    ...(c.descripcion ? ['', c.descripcion] : []),
    ...sesiones.flatMap((s, i) => {
      const t = textoSesion(s, c.zona_horaria);
      return [
        '',
        `Sesión ${i + 1}: ${s.tema}`,
        `${t.fecha}, ${t.horas}`,
        s.modalidad === 'presencial' ? `Presencial${s.lugar ? ` · ${s.lugar}` : ''}` : `En vivo${s.enlace ? ` · ${s.enlace}` : ''}`,
        ...(s.descripcion ? [s.descripcion] : []),
      ];
    }),
    ...(aula ? ['', `Ver mis cohortes en el aula: ${aula}`] : []),
  ].join('\n');

  return { html, text };
}

/** Envía el horario a cada estudiante (Resend, en lotes de 100). Devuelve los ids a quienes salió. */
async function enviarHorario(c: Cohorte, sesiones: Sesion[], alumnos: Alumno[], sitio: string) {
  const enviados: string[] = [];
  const prefijo = sesiones.length === 1 ? 'Tu sesión' : 'Tus sesiones';
  for (let i = 0; i < alumnos.length; i += 100) {
    const lote = alumnos.slice(i, i + 100);
    const cuerpo = lote.map((a) => ({
      from: REMITENTE,
      to: [a.correo],
      ...(RESPONDER_A ? { reply_to: RESPONDER_A } : {}),
      subject: `${prefijo} de la cohorte ${c.nombre}`,
      ...correoHorario(a, c, sesiones, sitio),
    }));
    const r = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
    if (!r.ok) {
      console.error('resend', r.status, await r.text().catch(() => ''));
      continue;
    }
    enviados.push(...lote.map((a) => a.id));
  }
  return enviados;
}

async function notificar(sb: SupabaseClient, c: Cohorte, inscripcionIds: string[], sitio: string) {
  if (!inscripcionIds.length) return { enviados: 0, correo: 'ok' };
  if (!RESEND || !REMITENTE) return { enviados: 0, correo: 'sin_configurar' };
  // Solo las sesiones que aún no pasan; si no queda ninguna, no hay nada que avisar
  const { data: sesiones } = await sb
    .from('cohorte_sesiones')
    .select('id, inicia_en, duracion_min, tema, descripcion, modalidad, lugar, enlace')
    .eq('cohorte_id', c.id)
    .gte('inicia_en', new Date(Date.now() - 2 * 3600000).toISOString())
    .order('inicia_en');
  if (!sesiones?.length) return { enviados: 0, correo: 'sin_sesiones' };
  const { data: alumnos } = await sb.from('inscripciones_curso').select('id, nombre, correo').in('id', inscripcionIds).in('estado', PAGADAS);
  const enviados = await enviarHorario(c, sesiones as Sesion[], (alumnos ?? []) as Alumno[], sitio);
  if (enviados.length) await sb.from('cohorte_inscritos').update({ notificado_en: new Date().toISOString() }).eq('cohorte_id', c.id).in('inscripcion_id', enviados);
  return { enviados: enviados.length, correo: enviados.length || !(alumnos ?? []).length ? 'ok' : 'error' };
}

Deno.serve(async (req) => {
  const headers = cors(req.headers.get('origin'));
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  try {
    // 1. ¿Quién llama? Token de sesión del panel con permiso "cohortes"
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: auth } = await sb.auth.getUser(token);
    if (!auth?.user) throw new Fallo('sesion', 401);
    const { data: mio } = await sb.from('perfiles').select('activo, rol:roles(sistema, permisos)').eq('id', auth.user.id).maybeSingle();
    const miRol = mio as unknown as { activo: boolean; rol: { sistema: boolean; permisos: string[] } } | null;
    if (!miRol?.activo || !(miRol.rol.sistema || miRol.rol.permisos.includes('cohortes'))) throw new Fallo('permiso', 403);

    // El botón del correo lleva al mismo sitio desde donde trabaja el equipo (si está en SITE_URL); si no, al principal
    const origen = (req.headers.get('origin') || '').replace(/\/+$/, '');
    const sitio = SITIOS.includes(origen) ? origen : SITIOS[0] || '';

    const b = await req.json().catch(() => ({}));
    if (typeof b.cohorte_id !== 'string' || !UUID.test(b.cohorte_id)) throw new Fallo('no_existe', 404);
    const { data: cohorte } = await sb.from('cohortes').select('id, nombre, descripcion, zona_horaria').eq('id', b.cohorte_id).maybeSingle();
    if (!cohorte) throw new Fallo('no_existe', 404);

    switch (b.accion) {
      case 'agregar': {
        const pedidos = ids(b.inscripcion_ids);
        if (!pedidos.length) throw new Fallo('sin_alumnos');
        const { data: ya } = await sb.from('cohorte_inscritos').select('inscripcion_id').eq('cohorte_id', cohorte.id).in('inscripcion_id', pedidos);
        const yaEstan = new Set((ya ?? []).map((r) => r.inscripcion_id));
        // Solo inscritos que pagaron el curso
        const { data: validos } = await sb.from('inscripciones_curso').select('id').in('id', pedidos.filter((id) => !yaEstan.has(id))).in('estado', PAGADAS);
        const nuevos = (validos ?? []).map((a) => a.id as string);
        if (nuevos.length) {
          const { error } = await sb.from('cohorte_inscritos').insert(nuevos.map((inscripcion_id) => ({ cohorte_id: cohorte.id, inscripcion_id })));
          if (error) {
            console.error('insert', error.message);
            throw new Fallo('guardar', 500);
          }
        }
        const r = b.notificar === false ? { enviados: 0, correo: 'ok' } : await notificar(sb, cohorte as Cohorte, nuevos, sitio);
        return json({ agregados: nuevos.length, ...r });
      }

      case 'notificar': {
        let destino = ids(b.inscripcion_ids);
        const { data: miembros } = await sb.from('cohorte_inscritos').select('inscripcion_id').eq('cohorte_id', cohorte.id);
        const todos = (miembros ?? []).map((m) => m.inscripcion_id as string);
        destino = destino.length ? destino.filter((id) => todos.includes(id)) : todos;
        if (!destino.length) throw new Fallo('sin_alumnos');
        return json({ agregados: 0, ...(await notificar(sb, cohorte as Cohorte, destino, sitio)) });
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
