// Módulos del panel a los que un rol puede dar acceso. La clave es la que se guarda en roles.permisos
// y debe coincidir con modulos_panel() de la última migración que la redefine (hoy 20261229000000_blog.sql).
// El texto de cada módulo está en i18n: usr.modulos.<clave>.
// Generar propuestas está apagado por ahora (se agregará más adelante): sin menú ni botones en el brief.
// Para activarlo: true aquí y su ruta '/admin/propuestas' en MODULOS.
export const PROPUESTAS_ACTIVAS = false;

export const MODULOS = [
  { clave: 'pipeline', ruta: '/admin' },
  // Sin menú propio: abre la ficha de cada prospecto desde el tablero (/admin/prospectos/:id)
  { clave: 'briefs', ruta: null },
  { clave: 'propuestas', ruta: PROPUESTAS_ACTIVAS ? '/admin/propuestas' : null },
  { clave: 'resultados', ruta: '/admin/resultados' },
  { clave: 'inscripciones', ruta: '/admin/inscripciones' },
  // Lecciones, materiales, tests y alumnos; también da la vista previa del aula (/aula)
  { clave: 'curso', ruta: '/admin/curso' },
  { clave: 'reservas', ruta: '/admin/reservas' },
  { clave: 'cafe', ruta: '/admin/cafe-verde' },
  { clave: 'cubicaje', ruta: '/admin/cubicaje' },
  { clave: 'cohortes', ruta: '/admin/cohortes' },
  // Artículos de /blog
  { clave: 'blog', ruta: '/admin/blog' },
  { clave: 'usuarios', ruta: '/admin/usuarios' },
];

export const CLAVES_MODULOS = MODULOS.map((m) => m.clave);

/** ¿Este usuario puede entrar a este módulo? El administrador (rol de sistema) puede todo. */
export function puedeEntrar(user, modulo) {
  if (!user) return false;
  return !!user.esAdmin || (user.permisos || []).includes(modulo);
}

/** Primera página del panel a la que el usuario tiene acceso (null si no tiene ninguna). */
export function rutaInicial(user) {
  return MODULOS.find((m) => m.ruta && puedeEntrar(user, m.clave))?.ruta ?? null;
}
