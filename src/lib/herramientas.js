// Acceso a las herramientas del aula (Simulador y Cubicaje): incluidas 3 meses desde la compra del curso.
// La fecha límite la guarda la base (alumnos.herramientas_hasta, migración 20261205000000).

export const MESES_INCLUIDOS = 3;
const DIA = 24 * 60 * 60 * 1000;

/**
 * alumno: { equipo, herramientasHasta } (de quienSoy).
 * - Equipo (vista previa): siempre tiene acceso.
 * - Sin fecha (migración aún no aplicada): acceso sin límite visible, para no bloquear a nadie por error.
 */
export function estadoHerramientas(alumno, ahora = new Date()) {
  if (!alumno) return { acceso: false, hasta: null, dias: 0 };
  if (alumno.equipo) return { acceso: true, hasta: null, dias: null, equipo: true };
  if (!alumno.herramientasHasta) return { acceso: true, hasta: null, dias: null };
  const hasta = new Date(alumno.herramientasHasta);
  const ms = hasta - ahora;
  return { acceso: ms > 0, hasta, dias: ms > 0 ? Math.ceil(ms / DIA) : 0 };
}
