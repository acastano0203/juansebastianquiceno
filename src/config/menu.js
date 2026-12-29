// Menú del sitio público. Lo usan el encabezado principal (SiteHeader) y el de la Academia (AcademiaHeader),
// en escritorio y en el menú hamburguesa (tablet y móvil): una sección nueva se agrega solo aquí.
// Orden: las secciones migradas de juansebastianquiceno.com, como en su menú original, y luego Café verde.
// El Simulador y el Cubicaje ya no son públicos: viven en el aula del alumno (/aula/simulador, /aula/cubicaje).
export const ENLACES_SITIO = [
  { to: '/sobre-mi', clave: 'sobre.menu' },
  { to: '/casos-de-exito', clave: 'casos.menu' },
  { to: '/servicios', clave: 'servicios.menu' },
  { to: '/criterios', clave: 'criterios.menu' },
  { to: '/programas', clave: 'programas.menu' },
  { to: '/videos-podcast', clave: 'videos.menu' },
  { to: '/blog', clave: 'blog.menu' },
  { to: '/sedes', clave: 'sedes.menu' },
  { to: '/cafe-verde', clave: 'cafe.menu' },
];
