// Datos legales del sitio: quién es el responsable de los datos y dónde están las páginas legales.
// Los textos completos están en src/i18n/legal.js. Antes de publicar cambios importantes, que los revise un abogado.

export const RUTA_PRIVACIDAD = '/politica-de-privacidad';
export const RUTA_TERMINOS = '/terminos-y-condiciones';

/** Fecha de la versión vigente de los textos (se guarda junto a cada aceptación en la base de datos). */
export const VERSION_LEGAL = '2026-12-07';

export const RESPONSABLE = {
  // TODO (confirmar): nombre legal del responsable y documento (NIT o cédula)
  nombre: 'Juan Sebastián Quiceno Calderón',
  documento: null,
  // Nombre con el que se envían los SMS (debe coincidir con el registro de la campaña de SMS)
  marcaSms: 'JCQC Coffee',
  correo: 'juan.q@accesointernacional.com',
  whatsapp: '+57 301 414 0259',
  ciudad: 'Pereira, Risaralda, Colombia',
  sitio: 'https://www.juansebastianquiceno.com',
};

export const URL_PRIVACIDAD = RESPONSABLE.sitio + RUTA_PRIVACIDAD;
export const URL_TERMINOS = RESPONSABLE.sitio + RUTA_TERMINOS;
