// Lógica pura de las cohortes (sesiones presenciales o en vivo): zonas horarias, estado de cada sesión y
// enlaces para agregarlas al calendario. La usan el panel (/admin/cohortes) y el aula (/aula/cohortes).

export const ZONA_PREDETERMINADA = 'America/Bogota';

// Zonas que se ofrecen al crear una cohorte (la hora se programa y se envía por correo en esta zona)
export const ZONAS = [
  'America/Bogota',
  'America/Mexico_City',
  'America/Lima',
  'America/Guayaquil',
  'America/Santiago',
  'America/Argentina/Buenos_Aires',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/Madrid',
];

export const MODALIDADES = ['en_vivo', 'presencial'];

const LOCALE = (lang) => (lang === 'en' ? 'en-US' : 'es-CO');

/** Minutos que la zona está adelantada respecto a UTC en ese instante (Bogotá: -300). */
function desfase(fecha, zona) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(fecha)
      .map((x) => [x.type, x.value]),
  );
  const comoUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((comoUtc - fecha.getTime()) / 60000);
}

/** '2026-12-30T15:00' (hora de la pared en `zona`) → ISO en UTC. null si el valor no es válido. */
export function localAUtc(valor, zona = ZONA_PREDETERMINADA) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor || '');
  if (!m) return null;
  const pared = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // Dos pasadas: el desfase puede cambiar justo en un cambio de horario (verano/invierno)
  let t = pared - desfase(new Date(pared), zona) * 60000;
  t = pared - desfase(new Date(t), zona) * 60000;
  return new Date(t).toISOString();
}

/** ISO en UTC → '2026-12-30T15:00' en `zona` (para el formulario de la sesión). */
export function utcALocal(iso, zona = ZONA_PREDETERMINADA) {
  if (!iso) return '';
  const f = new Date(iso);
  const d = new Date(f.getTime() + desfase(f, zona) * 60000);
  return d.toISOString().slice(0, 16);
}

/** Horas de inicio que se ofrecen, cada 30 minutos de 6:00 a. m. a 9:30 p. m. */
export function bloquesHoras() {
  const horas = (desde, hasta) => Array.from({ length: (hasta - desde) * 2 }, (_, i) => `${String(desde + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
  return [
    { id: 'manana', horas: horas(6, 12) },
    { id: 'tarde', horas: horas(12, 18) },
    { id: 'noche', horas: horas(18, 22) },
  ];
}

/** '15:00' → «3:00 p. m.» */
export const textoHora = (hora, lang = 'es') =>
  new Intl.DateTimeFormat(LOCALE(lang), { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }).format(new Date(`2026-01-01T${hora}:00Z`));

export const finSesion = (s) => new Date(new Date(s.inicia_en).getTime() + (s.duracion_min || 0) * 60000);

/** 'proxima' | 'en_curso' | 'pasada' */
export function estadoSesion(s, ahora = new Date()) {
  if (new Date(s.inicia_en) > ahora) return 'proxima';
  return finSesion(s) > ahora ? 'en_curso' : 'pasada';
}

export const ordenarSesiones = (sesiones) => [...sesiones].sort((a, b) => new Date(a.inicia_en) - new Date(b.inicia_en));

/** La sesión en curso o la siguiente por empezar (null si ya pasaron todas). */
export function proximaSesion(sesiones, ahora = new Date()) {
  return ordenarSesiones(sesiones).find((s) => estadoSesion(s, ahora) !== 'pasada') ?? null;
}

/** «martes, 30 de diciembre de 2026» y «3:00 p. m. – 4:30 p. m.» en la zona indicada (o la del navegador). */
export function textoSesion(s, lang = 'es', zona) {
  const opts = zona ? { timeZone: zona } : {};
  const inicio = new Date(s.inicia_en);
  const fecha = new Intl.DateTimeFormat(LOCALE(lang), { ...opts, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(inicio);
  const hora = new Intl.DateTimeFormat(LOCALE(lang), { ...opts, hour: 'numeric', minute: '2-digit' });
  return { fecha, horas: `${hora.format(inicio)} – ${hora.format(finSesion(s))}` };
}

/** Nombre corto de la zona para mostrar junto a la hora: «hora de Bogotá» → 'GMT-5'. */
export function nombreZona(zona, lang = 'es', fecha = new Date()) {
  const p = new Intl.DateTimeFormat(LOCALE(lang), { timeZone: zona, timeZoneName: 'shortOffset' }).formatToParts(fecha);
  return p.find((x) => x.type === 'timeZoneName')?.value ?? zona;
}

/** Ciudad de la zona: 'America/Argentina/Buenos_Aires' → 'Buenos Aires'. */
export const ciudadZona = (zona) => zona.split('/').pop().replace(/_/g, ' ');

const fechaIcs = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Lugar de la sesión para el calendario: la dirección (presencial) o el enlace (en vivo). */
const dondeSesion = (s) => (s.modalidad === 'presencial' ? s.lugar : s.enlace || s.lugar) || '';

/** Identifica la sesión con su horario: si el equipo la mueve, cuenta como no agendada y se puede volver a agregar. */
export const claveAgendada = (s) => `${s.id}|${new Date(s.inicia_en).getTime()}|${s.duracion_min}`;

/** Enlace para agregar la sesión a Google Calendar. */
export function enlaceGoogleCalendar(s, cohorte) {
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${s.tema} · ${cohorte.nombre}`,
    dates: `${fechaIcs(new Date(s.inicia_en))}/${fechaIcs(finSesion(s))}`,
    details: [s.descripcion, s.modalidad === 'en_vivo' && s.enlace].filter(Boolean).join('\n\n'),
    location: dondeSesion(s),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const escaparIcs = (t = '') => String(t).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (c) => '\\' + c);

/** Archivo .ics (Outlook, Apple Calendar…) con todas las sesiones de la cohorte. */
export function archivoIcs(cohorte, sesiones, ahora = new Date()) {
  const lineas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Juan Sebastian Quiceno//Cohortes//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const s of ordenarSesiones(sesiones)) {
    lineas.push(
      'BEGIN:VEVENT',
      `UID:${s.id}@juansebastianquiceno.com`,
      `DTSTAMP:${fechaIcs(ahora)}`,
      `DTSTART:${fechaIcs(new Date(s.inicia_en))}`,
      `DTEND:${fechaIcs(finSesion(s))}`,
      `SUMMARY:${escaparIcs(`${s.tema} · ${cohorte.nombre}`)}`,
      ...(s.descripcion || s.enlace ? [`DESCRIPTION:${escaparIcs([s.descripcion, s.modalidad === 'en_vivo' && s.enlace].filter(Boolean).join('\n\n'))}`] : []),
      ...(dondeSesion(s) ? [`LOCATION:${escaparIcs(dondeSesion(s))}`] : []),
      ...(s.modalidad === 'en_vivo' && s.enlace ? [`URL:${s.enlace}`] : []),
      'END:VEVENT',
    );
  }
  lineas.push('END:VCALENDAR');
  return lineas.join('\r\n');
}

/** ¿Es un enlace web válido (http/https)? */
export function enlaceValido(v) {
  try {
    return ['http:', 'https:'].includes(new URL(v).protocol);
  } catch {
    return false;
  }
}
