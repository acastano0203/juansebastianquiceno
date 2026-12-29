// Artículos del blog.
// · Sitio: lectura pública por la API REST con fetch (sin descargar el SDK). La usa también la función de Vercel
//   que entrega el HTML a Google (src/entry-blog.jsx), así que no puede depender del navegador.
// · Panel (/admin/blog, permiso "blog"): directo a Supabase con la sesión del usuario; las políticas protegen los datos.
import { obtenerSupabase, SUPABASE_ANON, SUPABASE_URL, supabaseConfigurado } from '../lib/supabase';
import { minutosLectura } from '../lib/blog';

const fallo = (codigo) => Object.assign(new Error(codigo), { codigo });

const CAMPOS_RESUMEN = 'slug,titulo,resumen,portada_url,portada_alt,categoria,minutos,publicado_en,actualizado_en';
const CAMPOS_ARTICULO = `${CAMPOS_RESUMEN},contenido,seo_titulo,seo_descripcion`;

// ── Sitio público ─────────────────────────────────────────────────────────────
async function leer(consulta) {
  if (!supabaseConfigurado) return [];
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/rest/v1/blog_articulos?estado=eq.publicado&${consulta}`, {
      headers: { apikey: SUPABASE_ANON },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw fallo('red');
  }
  if (!r.ok) throw fallo('cargar');
  return r.json();
}

/** Artículos publicados (sin el contenido), del más reciente al más antiguo. */
export const listarPublicados = (limite = 500) => leer(`select=${CAMPOS_RESUMEN}&order=publicado_en.desc&limit=${limite}`);

/** Un artículo publicado con su contenido, o null si no existe. */
export const leerArticulo = async (slug) => (await leer(`select=${CAMPOS_ARTICULO}&slug=eq.${encodeURIComponent(slug)}&limit=1`))[0] ?? null;

// ── Panel ─────────────────────────────────────────────────────────────────────
const CAMPOS_PANEL = `id,estado,creado_en,${CAMPOS_ARTICULO}`;

export async function listarArticulosPanel() {
  const sb = await obtenerSupabase();
  const { data, error } = await sb.from('blog_articulos').select(`id,estado,creado_en,${CAMPOS_RESUMEN}`).order('actualizado_en', { ascending: false });
  if (error) throw fallo('cargar');
  return data;
}

export async function cargarArticuloPanel(id) {
  const sb = await obtenerSupabase();
  const { data, error } = await sb.from('blog_articulos').select(CAMPOS_PANEL).eq('id', id).maybeSingle();
  if (error) throw fallo('cargar');
  if (!data) throw fallo('no_existe');
  return data;
}

const opcional = (s) => s?.trim() || null;

/** Crea (existe = false; el id lo pone el panel, para poder subir imágenes antes) o actualiza un artículo. */
export async function guardarArticulo(a, existe) {
  const sb = await obtenerSupabase();
  const fila = {
    estado: a.estado,
    slug: a.slug,
    titulo: a.titulo.trim(),
    resumen: a.resumen.trim(),
    contenido: a.contenido,
    portada_url: a.portada_url || null,
    portada_alt: opcional(a.portada_alt),
    categoria: opcional(a.categoria),
    minutos: minutosLectura(a.contenido),
    seo_titulo: opcional(a.seo_titulo),
    seo_descripcion: opcional(a.seo_descripcion),
  };
  const q = existe ? sb.from('blog_articulos').update(fila).eq('id', a.id) : sb.from('blog_articulos').insert({ id: a.id, ...fila });
  const { data, error } = await q.select(CAMPOS_PANEL).maybeSingle();
  if (error) throw fallo(error.code === '23505' ? 'slug_repetido' : 'guardar');
  // Sin permiso, o si alguien lo eliminó, Supabase no da error al actualizar: no devuelve la fila
  if (!data) throw fallo('guardar');
  return data;
}

const BUCKET = 'blog';

export async function eliminarArticulo(id) {
  const sb = await obtenerSupabase();
  const { error, count } = await sb.from('blog_articulos').delete({ count: 'exact' }).eq('id', id);
  if (error || !count) throw fallo('eliminar');
  // Las imágenes son lo de menos: si fallan, el artículo ya quedó eliminado
  const { data } = await sb.storage.from(BUCKET).list(id, { limit: 1000 });
  if (data?.length) await sb.storage.from(BUCKET).remove(data.map((f) => `${id}/${f.name}`));
}

// Proporción de las imágenes al compartir un enlace (1200×630)
const PROPORCION_PORTADA = 1200 / 630;

/** Reduce la imagen antes de subirla (una foto de celular pesa 5 MB; así queda en ~200 KB y la página abre rápido). */
async function optimizar(archivo, portada) {
  let bmp;
  try {
    bmp = await createImageBitmap(archivo);
  } catch {
    throw fallo('imagen');
  }
  let { width: w, height: h } = bmp;
  if (portada) {
    // Recorte centrado a la proporción de la portada
    if (w / h > PROPORCION_PORTADA) w = Math.round(h * PROPORCION_PORTADA);
    else h = Math.round(w / PROPORCION_PORTADA);
  }
  const escala = Math.min(1, 1600 / w);
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(w * escala));
  lienzo.height = Math.max(1, Math.round(h * escala));
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = '#fff'; // JPEG no tiene transparencia
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(bmp, (bmp.width - w) / 2, (bmp.height - h) / 2, w, h, 0, 0, lienzo.width, lienzo.height);
  bmp.close();
  // JPEG y no WebP: es el formato que muestran todas las redes al compartir
  const blob = await new Promise((ok) => lienzo.toBlob(ok, 'image/jpeg', 0.82));
  if (!blob) throw fallo('imagen');
  return blob;
}

/** Sube una imagen a la carpeta del artículo y devuelve su dirección pública. */
export async function subirImagen(articuloId, archivo, { portada = false } = {}) {
  const blob = await optimizar(archivo, portada);
  const sb = await obtenerSupabase();
  const ruta = `${articuloId}/${portada ? 'portada-' : ''}${crypto.randomUUID()}.jpg`;
  const { error } = await sb.storage.from(BUCKET).upload(ruta, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw fallo('subir');
  return sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
}
