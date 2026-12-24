// Borrador del formulario «Nuevo estudiante»: lo escrito sobrevive a cambiar de sección, recargar o que el navegador
// descarte la pestaña. Va en sessionStorage (no en localStorage) porque son datos personales: se borra al cerrar la
// pestaña, al crear el estudiante y al cerrar sesión.
const KEY = 'jsq.borrador.estudiante.v1';

export const ESTUDIANTE_VACIO = { nombre: '', correo: '', telefono: '', pais: 'Colombia', ciudad: '', direccion: '', monto: '', moneda: 'USD', notas: '', envio: 'correo' };

const CLAVES = Object.keys(ESTUDIANTE_VACIO);

export const conDatos = (d) => CLAVES.some((k) => d[k] !== ESTUDIANTE_VACIO[k]);

/** { datos, abierto } o null si no hay nada guardado. abierto: la ventana estaba a la vista. */
export function leerBorrador() {
  try {
    const b = JSON.parse(sessionStorage.getItem(KEY));
    if (!b?.datos) return null;
    const datos = Object.fromEntries(CLAVES.map((k) => [k, typeof b.datos[k] === 'string' ? b.datos[k] : ESTUDIANTE_VACIO[k]]));
    return { datos, abierto: !!b.abierto };
  } catch {
    return null;
  }
}

export function guardarBorrador(datos, abierto) {
  try {
    if (conDatos(datos)) sessionStorage.setItem(KEY, JSON.stringify({ datos, abierto }));
    else sessionStorage.removeItem(KEY);
  } catch {
    // sin almacenamiento: el formulario funciona igual, pero no se recupera
  }
}

export function borrarBorrador() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nada que limpiar
  }
}
