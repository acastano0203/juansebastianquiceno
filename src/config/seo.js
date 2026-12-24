// SEO del sitio público: título y descripción de cada página, y qué páginas pueden salir en Google.
// Una página pública nueva se agrega aquí: con eso queda en el sitemap y se genera su HTML al compilar
// (scripts/prerender.mjs). Lo que no esté en PAGINAS_SEO se marca "noindex".
// Los textos en inglés solo cambian la pestaña de quien elige inglés: Google recibe siempre el español.
import { RESPONSABLE, RUTA_PRIVACIDAD, RUTA_TERMINOS } from './legal';
import { CURSO_CAFE, RUTA_CURSO_CAFE } from './cursoCafe';
import { RUTA_CAFE_VERDE } from './cafeVerde';

export const SITIO = RESPONSABLE.sitio;
export const MARCA = 'Juan Sebastián Quiceno';
/** Imagen que muestran WhatsApp, Facebook y LinkedIn al compartir un enlace (1200×630, en public/). */
export const IMAGEN_COMPARTIR = `${SITIO}/compartir.jpg`;

export const PAGINAS_SEO = {
  '/': {
    es: {
      titulo: 'Consultoría en Comercio Exterior | Juan Sebastián Quiceno',
      descripcion: 'Consultoría en comercio exterior y cadena de suministro: apertura de mercados en USA, UE y LatAm, exportación de café de Colombia y logística. Agenda tu diagnóstico.',
    },
    en: {
      titulo: 'Foreign Trade Consulting | Juan Sebastián Quiceno',
      descripcion: 'Foreign trade and supply chain consulting: market entry in the USA, EU and LatAm, Colombian coffee exports and logistics. Book your assessment.',
    },
  },
  '/sobre-mi': {
    es: {
      titulo: 'Sobre mí: consultor en comercio exterior | Juan Sebastián Quiceno',
      descripcion: 'Conoce a Juan Sebastián Quiceno, consultor en comercio exterior y supply chain: su trayectoria en negociación internacional, logística y rentabilidad operativa.',
    },
    en: {
      titulo: 'About me: foreign trade consultant | Juan Sebastián Quiceno',
      descripcion: 'Meet Juan Sebastián Quiceno, foreign trade and supply chain consultant: his background in international negotiation, logistics and operational profitability.',
    },
  },
  '/casos-de-exito': {
    es: {
      titulo: 'Casos de éxito en comercio exterior | Juan Sebastián Quiceno',
      descripcion: 'Proyectos reales de exportación, importación y expansión internacional: misiones comerciales, gestión aduanera, costos portuarios y nuevos canales B2B.',
    },
    en: {
      titulo: 'Foreign trade case studies | Juan Sebastián Quiceno',
      descripcion: 'Real export, import and international expansion projects: trade missions, customs management, port costs and new B2B channels.',
    },
  },
  '/servicios': {
    es: {
      titulo: 'Servicios de consultoría en comercio exterior | Juan Sebastián Quiceno',
      descripcion: 'Ventas internacionales B2B, dirección financiera para exportadores, logística internacional y estrategia Go to Market. Acompañamiento directivo para tu empresa.',
    },
    en: {
      titulo: 'Foreign trade consulting services | Juan Sebastián Quiceno',
      descripcion: 'International B2B sales, financial management for exporters, international logistics and Go to Market strategy. Executive guidance for your company.',
    },
  },
  '/criterios': {
    es: {
      titulo: 'Requisitos para exportar e importar: preguntas frecuentes | J. S. Quiceno',
      descripcion: 'Aspectos normativos, arancelarios y técnicos para exportar e importar con menos riesgo, incluida la ruta para exportar café de Colombia a USA y Europa.',
    },
    en: {
      titulo: 'Export and import requirements: FAQs | Juan Sebastián Quiceno',
      descripcion: 'Regulatory, tariff and technical criteria to export and import with less risk, including the route to export Colombian coffee to the USA and Europe.',
    },
  },
  '/programas': {
    es: {
      titulo: 'Formación en comercio exterior y exportaciones | Juan Sebastián Quiceno',
      descripcion: 'Programas prácticos de formación: exportación de café colombiano, importación de maquinaria amarilla, aguacate Hass y frutas frescas, sistema moda y telas.',
    },
    en: {
      titulo: 'Foreign trade and export training | Juan Sebastián Quiceno',
      descripcion: 'Practical training programs: Colombian coffee exports, heavy machinery imports, Hass avocado and fresh fruit, fashion and textiles.',
    },
  },
  '/videos-podcast': {
    es: {
      titulo: 'Videos y podcast de comercio internacional | Juan Sebastián Quiceno',
      descripcion: 'Conferencias, clases y podcast sobre comercio internacional: experiencias en puertos, análisis normativo y lecciones de negociación global.',
    },
    en: {
      titulo: 'International trade videos and podcast | Juan Sebastián Quiceno',
      descripcion: 'Talks, classes and podcast on international trade: port experiences, regulatory analysis and lessons in global negotiation.',
    },
  },
  '/sedes': {
    es: {
      titulo: 'Sedes en Colombia y Estados Unidos | Juan Sebastián Quiceno',
      descripcion: 'Presencia directa en Colombia y Estados Unidos para acompañar tus operaciones y negociaciones de comercio exterior. Consulta las sedes y cómo contactarnos.',
    },
    en: {
      titulo: 'Offices in Colombia and the United States | Juan Sebastián Quiceno',
      descripcion: 'Direct presence in Colombia and the United States to support your foreign trade operations and negotiations. See our offices and how to reach us.',
    },
  },
  [RUTA_CAFE_VERDE]: {
    es: {
      titulo: 'Café verde de Colombia para exportación | Juan Sebastián Quiceno',
      descripcion: 'Lotes de café verde colombiano de un solo origen, con perfil de taza conocido. Entrega FOB, CIF o en Miami. Revisa los lotes disponibles y pide tu cotización.',
    },
    en: {
      titulo: 'Colombian green coffee for export | Juan Sebastián Quiceno',
      descripcion: 'Single-origin Colombian green coffee lots with a known cup profile. FOB, CIF or Miami delivery. See the available lots and request a quote.',
    },
  },
  [RUTA_CURSO_CAFE]: {
    es: {
      titulo: 'Curso de exportación de café de Colombia | Juan Sebastián Quiceno',
      descripcion: 'Aprende a exportar tu café colombiano: habilitación legal, precio, costos, calidad y compradores. 7 clases en vivo y asesoría individual. Inscríbete.',
    },
    en: {
      titulo: 'Colombian coffee export course | Juan Sebastián Quiceno',
      descripcion: 'Learn to export your Colombian coffee: legal setup, pricing, costs, quality and buyers. 7 live classes and one-on-one advice. Enroll now.',
    },
  },
  [RUTA_PRIVACIDAD]: {
    es: { titulo: 'Política de privacidad | Juan Sebastián Quiceno', descripcion: 'Cómo recogemos, usamos y protegemos tus datos personales en juansebastianquiceno.com, y cómo ejercer tus derechos.' },
    en: { titulo: 'Privacy policy | Juan Sebastián Quiceno', descripcion: 'How we collect, use and protect your personal data on juansebastianquiceno.com, and how to exercise your rights.' },
  },
  [RUTA_TERMINOS]: {
    es: { titulo: 'Términos y condiciones | Juan Sebastián Quiceno', descripcion: 'Términos y condiciones de uso del sitio y de los servicios de Juan Sebastián Quiceno.' },
    en: { titulo: 'Terms and conditions | Juan Sebastián Quiceno', descripcion: 'Terms and conditions for using the site and the services of Juan Sebastián Quiceno.' },
  },
};

const sinBarraFinal = (ruta) => (ruta.length > 1 ? ruta.replace(/\/+$/, '') : ruta);

const ID_PERSONA = `${SITIO}/#juan-sebastian-quiceno`;
const PERSONA = {
  '@type': 'Person',
  '@id': ID_PERSONA,
  name: RESPONSABLE.nombre,
  alternateName: MARCA,
  url: `${SITIO}/sobre-mi`,
  image: IMAGEN_COMPARTIR,
  jobTitle: 'Consultor en Comercio Exterior y Supply Chain',
  sameAs: [
    'https://www.linkedin.com/in/juan-sebastian-quiceno-calderon',
    'https://www.youtube.com/@juansebastianquicenocalder4511',
    'https://open.spotify.com/show/7qlMXU8NBJolfG7qhL7Hsa',
  ],
};

/** Datos estructurados (schema.org) de la página, o null. Solo hechos que la propia página muestra. */
function datosEstructurados(ruta) {
  let grafo = null;
  if (ruta === '/') {
    grafo = [
      { '@type': 'WebSite', '@id': `${SITIO}/#sitio`, url: `${SITIO}/`, name: MARCA, inLanguage: 'es', publisher: { '@id': ID_PERSONA } },
      PERSONA,
      {
        '@type': 'ProfessionalService',
        name: `${MARCA} · Consultoría en Comercio Exterior`,
        url: `${SITIO}/`,
        image: IMAGEN_COMPARTIR,
        telephone: RESPONSABLE.whatsapp,
        email: RESPONSABLE.correo,
        address: { '@type': 'PostalAddress', addressLocality: 'Pereira', addressRegion: 'Risaralda', addressCountry: 'CO' },
        founder: { '@id': ID_PERSONA },
      },
    ];
  } else if (ruta === '/sobre-mi') {
    grafo = [PERSONA];
  } else if (ruta === RUTA_CURSO_CAFE) {
    grafo = [
      {
        '@type': 'Course',
        name: 'Curso de exportación de café de Colombia',
        description: PAGINAS_SEO[RUTA_CURSO_CAFE].es.descripcion,
        url: SITIO + RUTA_CURSO_CAFE,
        inLanguage: 'es',
        provider: PERSONA,
        offers: { '@type': 'Offer', category: 'Paid', price: CURSO_CAFE.precio, priceCurrency: 'COP', url: SITIO + RUTA_CURSO_CAFE },
        // 7 clases en vivo semanales de 2 horas (ver CURSO_CAFE.cohorte)
        hasCourseInstance: {
          '@type': 'CourseInstance',
          courseMode: 'Online',
          courseSchedule: { '@type': 'Schedule', repeatFrequency: 'Weekly', repeatCount: 7, duration: 'PT2H' },
        },
      },
    ];
  }
  return grafo && { '@context': 'https://schema.org', '@graph': grafo };
}

/**
 * Todo lo que va en el <head> para una dirección. Lo usan el navegador (components/ui/Seo.jsx) y la
 * generación del HTML (scripts/prerender.mjs), para que ambos digan exactamente lo mismo.
 * etiquetas: [atributo, nombre, contenido]
 */
export function seoDe(pathname, lang = 'es') {
  const ruta = sinBarraFinal(pathname);
  const pagina = PAGINAS_SEO[ruta];
  if (!pagina) return { titulo: MARCA, canonica: null, datos: null, etiquetas: [['name', 'robots', 'noindex']] };
  const { titulo, descripcion } = pagina[lang] || pagina.es;
  const canonica = SITIO + ruta;
  return {
    titulo,
    canonica,
    datos: datosEstructurados(ruta),
    etiquetas: [
      ['name', 'description', descripcion],
      ['property', 'og:type', 'website'],
      ['property', 'og:site_name', MARCA],
      ['property', 'og:locale', lang === 'en' ? 'en_US' : 'es_CO'],
      ['property', 'og:title', titulo],
      ['property', 'og:description', descripcion],
      ['property', 'og:url', canonica],
      ['property', 'og:image', IMAGEN_COMPARTIR],
      ['property', 'og:image:width', '1200'],
      ['property', 'og:image:height', '630'],
      ['name', 'twitter:card', 'summary_large_image'],
    ],
  };
}
