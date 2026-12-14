// Agenda de la sesión diagnóstica (sección "Agenda una sesión" del pie de todas las páginas).
// Todo en hora de Colombia. Ajustar aquí el horario real del equipo: de él depende la promesa de contacto.

export const ZONA = 'America/Bogota';

// Horario en que un asesor puede cumplir "te contactamos en 15 a 20 minutos" (lunes a viernes)
export const ATENCION = { dias: [1, 2, 3, 4, 5], desde: 8, hasta: 18 };

// Minutos máximos de la promesa: en el panel, la cita marca "contactar antes de" con este plazo
export const MINUTOS_RESPUESTA = 20;

// Preguntas (modo «Tengo una pregunta» de la agenda): un asesor contacta en 20 a 30 minutos; el panel marca este plazo
export const MINUTOS_PREGUNTA = 30;

// Horarios que se ofrecen para la sesión de 30 a 45 minutos
export const HORAS_SESION = ['8:00', '9:30', '11:00', '14:00', '15:30', '17:00'];

// Temas de la sesión: son las áreas del diagnóstico del panel, así el brief y la propuesta funcionan igual.
// 'cafe' (compra de café verde) no es un área del diagnóstico: en el panel entra como 'comex' con los datos del lote.
export const TEMAS = ['comex', 'estrategia', 'inversion', 'formacion', 'cafe'];

// Hasta cuántos días hacia adelante se puede reservar en el calendario
export const VENTANA_DIAS = 60;

// Festivos de Colombia (ley Emiliani ya aplicada). Agregar los del año siguiente antes de que la ventana llegue a él.
export const FESTIVOS = new Set([
  '2026-01-01', '2026-01-12', '2026-03-23', '2026-04-02', '2026-04-03', '2026-05-01', '2026-05-18', '2026-06-08', '2026-06-15',
  '2026-06-29', '2026-07-20', '2026-08-07', '2026-08-17', '2026-10-12', '2026-11-02', '2026-11-16', '2026-12-08', '2026-12-25',
  '2027-01-01', '2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-01', '2027-05-10', '2027-05-31', '2027-06-07',
  '2027-07-05', '2027-07-20', '2027-08-07', '2027-08-16', '2027-10-18', '2027-11-01', '2027-11-15', '2027-12-08', '2027-12-25',
]);

/** Fecha y hora "de pared" en Colombia, sin depender de la zona del navegador */
function partesBogota(fecha = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: ZONA, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(fecha)
      .map((x) => [x.type, x.value]),
  );
  const dia = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[p.weekday];
  return { dia, hora: Number(p.hour) % 24, minuto: Number(p.minute), ymd: `${p.year}-${p.month}-${p.day}` };
}

/** ¿Hay un asesor disponible ahora mismo para cumplir los 15–20 minutos? */
export function enHorarioDeAtencion(fecha = new Date()) {
  const { dia, hora } = partesBogota(fecha);
  return ATENCION.dias.includes(dia) && hora >= ATENCION.desde && hora < ATENCION.hasta;
}

/** 'AAAA-MM-DD' de una fecha local (las del calendario van a mediodía) */
export const ymdDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const esFestivo = (d) => FESTIVOS.has(ymdDe(d));
const esHabil = (d) => ATENCION.dias.includes(d.getDay()) && !esFestivo(d);

/** Hoy en Colombia, como fecha local a mediodía */
export function hoyBogota(fecha = new Date()) {
  return new Date(partesBogota(fecha).ymd + 'T12:00:00');
}

/** Próximo día hábil (como fecha a mediodía, para mostrarlo) después de hoy en Colombia; salta festivos */
export function proximoDiaHabil(fecha = new Date()) {
  const d = hoyBogota(fecha);
  do d.setDate(d.getDate() + 1);
  while (!esHabil(d));
  return d;
}

/** Último día que se puede reservar */
export function ultimoDiaReservable(fecha = new Date()) {
  const d = hoyBogota(fecha);
  d.setDate(d.getDate() + VENTANA_DIAS);
  return d;
}

/** ¿Se puede reservar una sesión ese día? Desde el próximo día hábil, días de atención, sin festivos, dentro de la ventana. */
export function diaReservable(d, fecha = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  return esHabil(x) && x >= proximoDiaHabil(fecha) && x <= ultimoDiaReservable(fecha);
}

/** Próximos n días hábiles para elegir la sesión, desde mañana */
export function diasDisponibles(n = 5, fecha = new Date()) {
  // Se trabaja con fechas a mediodía: sumar días nunca cruza la medianoche, sea cual sea la zona del navegador
  const d = proximoDiaHabil(fecha);
  const dias = [];
  while (dias.length < n) {
    if (esHabil(d)) dias.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return dias;
}

/** Instante real (UTC) de una fecha y hora de Colombia. Colombia no tiene horario de verano: siempre UTC−5. */
export function instanteBogota(dia, horaTexto) {
  const [hh, mm] = horaTexto.split(':').map(Number);
  const ymd = `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`;
  return new Date(`${ymd}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00-05:00`);
}
