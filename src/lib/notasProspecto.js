// Lógica pura de las notas de un prospecto y de lo que se destaca en su ficha.

export const TIPOS_NOTA = ['llamada', 'no_pago', 'seguimiento', 'nota'];
export const MOTIVOS_NO_PAGO = ['precio', 'fallo_pago', 'desconfianza', 'dudas', 'tiempo', 'otra_opcion', 'no_responde', 'otro'];

/** Se inscribió al curso y no ha completado el pago. */
export const pagoSinCompletar = (lead) => ['pendiente', 'abandonado'].includes(lead?.inscripcionEstado);

/** Código del error de la nota (o null): 'motivo' si falta la causa, 'texto' si falta escribir. */
export function errorNota({ tipo, motivo, texto }) {
  if (tipo === 'no_pago' && !motivo) return 'motivo';
  if (!texto.trim() && (tipo !== 'no_pago' || motivo === 'otro')) return 'texto';
  return null;
}

/** Causa registrada más reciente de por qué no pagó. */
export const ultimoMotivo = (notas) =>
  notas.filter((n) => n.tipo === 'no_pago').sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en))[0]?.motivo ?? null;

/** Dígitos para wa.me y tel: a un celular colombiano escrito sin indicativo se le antepone 57. */
export function telefonoInternacional(telefono) {
  const d = (telefono || '').replace(/\D/g, '').replace(/^00/, '');
  return /^3\d{9}$/.test(d) ? '57' + d : d;
}
