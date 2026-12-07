import { VERSION_LEGAL } from '../config/legal';

// Prueba del consentimiento de cada formulario: cuándo aceptó la Política de Privacidad y los Términos,
// qué versión de los textos, y si aceptó recibir WhatsApp/SMS (migración 20261207030000_consentimientos.sql).

/** Columnas de consentimiento para guardar junto a la fila del formulario. */
export function conConsentimiento(c) {
  if (!c?.terminos) return {};
  return { acepto_terminos_en: new Date().toISOString(), version_terminos: VERSION_LEGAL, acepto_sms: !!c.sms };
}

// PGRST204: la columna no existe (migración aún sin aplicar). El formulario no debe romperse por eso.
const faltaColumna = (e) => e && (e.code === 'PGRST204' || /acepto_|version_terminos/.test(e.message || ''));

/** Inserta la fila con las columnas de consentimiento; si la base aún no las tiene, la guarda sin ellas. */
export async function insertarConConsentimiento(sb, tabla, fila, extra) {
  let { error } = await sb.from(tabla).insert({ ...fila, ...extra });
  if (error && Object.keys(extra).length && faltaColumna(error)) {
    console.warn(`[consentimiento] ${tabla}: falta aplicar la migración de consentimientos`);
    ({ error } = await sb.from(tabla).insert(fila));
  }
  if (error) throw error;
}
