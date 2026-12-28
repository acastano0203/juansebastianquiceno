// Lógica del aula sin dependencias (se prueba en curso.test.js).

/**
 * Datos del video a partir del enlace de Vimeo tal como lo copia el equipo. Acepta:
 *   vimeo.com/123456789 · vimeo.com/123456789/abc123def (videos "no listados")
 *   player.vimeo.com/video/123456789?h=abc123def · vimeo.com/channels/x/123456789 · 123456789
 * Devuelve null si no se reconoce.
 */
export function datosVimeo(enlace) {
  if (!enlace) return null;
  const s = String(enlace).trim();
  if (/^\d{5,}$/.test(s)) return { id: s, hash: null };
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  if (!/(^|\.)vimeo\.com$/i.test(u.hostname)) return null;
  const partes = u.pathname.split('/').filter(Boolean);
  const i = partes.findIndex((p) => /^\d{5,}$/.test(p));
  if (i < 0) return null;
  const siguiente = partes[i + 1];
  const hash = u.searchParams.get('h') || (siguiente && /^[0-9a-f]{6,}$/i.test(siguiente) ? siguiente : null);
  return { id: partes[i], hash };
}

/** URL del reproductor embebido (sin título ni avatar, sin rastreo). */
export function urlReproductorVimeo(enlace) {
  const v = datosVimeo(enlace);
  if (!v) return null;
  const q = new URLSearchParams({ ...(v.hash ? { h: v.hash } : {}), title: '0', byline: '0', portrait: '0', dnt: '1' });
  return `https://player.vimeo.com/video/${v.id}?${q}`;
}

/**
 * Enlace de OneDrive tal como lo da "Compartir" (1drv.ms/v/…, onedrive.live.com/…, photos.onedrive.com/share/…).
 * Devuelve { url } con el enlace limpio o null si no es de OneDrive.
 */
export function datosOneDrive(enlace) {
  if (!enlace) return null;
  let u;
  try {
    const s = String(enlace).trim();
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  if (!/^(1drv\.ms|onedrive\.live\.com|photos\.onedrive\.com)$/i.test(u.hostname)) return null;
  if (u.pathname.split('/').filter(Boolean).length < 1) return null;
  return { url: u.toString() };
}

/**
 * Id de un video de YouTube: youtube.com/watch?v=… · youtu.be/… · youtube.com/shorts/… · /embed/… · /live/…
 * Devuelve null si no es de YouTube.
 */
export function datosYouTube(enlace) {
  if (!enlace) return null;
  let u;
  try {
    const s = String(enlace).trim();
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m|music)\./i, '').toLowerCase();
  let id = null;
  if (host === 'youtu.be') id = u.pathname.split('/').filter(Boolean)[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const partes = u.pathname.split('/').filter(Boolean);
    id = partes[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'embed', 'live', 'v'].includes(partes[0]) ? partes[1] : null;
  }
  return id && /^[\w-]{11}$/.test(id) ? { id } : null;
}

/** Video de una lección: Vimeo, YouTube u OneDrive. { tipo: 'vimeo' | 'youtube' | 'onedrive', id? } o null. */
export function datosVideo(enlace) {
  const v = datosVimeo(enlace);
  if (v) return { tipo: 'vimeo', id: v.id };
  const yt = datosYouTube(enlace);
  if (yt) return { tipo: 'youtube', id: yt.id };
  if (datosOneDrive(enlace)) return { tipo: 'onedrive' };
  return null;
}

/** URL para el iframe del aula, sea de Vimeo o de OneDrive (con embed=1, el reproductor sin la página de OneDrive). */
export function urlReproductor(enlace) {
  const vimeo = urlReproductorVimeo(enlace);
  if (vimeo) return vimeo;
  const od = datosOneDrive(enlace);
  if (!od) return null;
  const u = new URL(od.url);
  u.searchParams.set('embed', '1');
  return u.toString();
}

/** Dirección web de un material: completa https:// si falta. null si no es una dirección http(s) válida. */
export function enlaceWeb(texto) {
  const s = String(texto ?? '').trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : `https://${s}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null;
  } catch {
    return null;
  }
}

/**
 * Orden del curso: cada lección seguida de los tests ubicados después de ella.
 * lecciones ya vienen ordenadas; tests tiene despues_de = id de la lección.
 */
export function armarSecuencia(lecciones, tests) {
  const items = [];
  let n = 0;
  for (const l of lecciones) {
    n += 1;
    items.push({ tipo: 'leccion', id: l.id, numero: n, dato: l });
    for (const t of tests.filter((x) => x.despues_de === l.id)) items.push({ tipo: 'test', id: t.id, numero: n, dato: t });
  }
  return items;
}

/**
 * Marca cada paso como hecho y/o bloqueado. Un test obligatorio no aprobado bloquea todo lo que viene después.
 * completadas: Set de ids de lecciones vistas · aprobados: Set de ids de tests aprobados.
 */
export function estadoSecuencia(items, completadas, aprobados) {
  let bloqueado = false;
  return items.map((it) => {
    const hecho = it.tipo === 'leccion' ? completadas.has(it.id) : aprobados.has(it.id);
    const paso = { ...it, hecho, bloqueado };
    if (it.tipo === 'test' && it.dato.obligatorio && !hecho) bloqueado = true;
    return paso;
  });
}

/** Porcentaje de avance (lecciones vistas + tests aprobados sobre el total). */
export function avance(pasos) {
  if (!pasos.length) return 0;
  return Math.round((pasos.filter((p) => p.hecho).length * 100) / pasos.length);
}

/** Siguiente paso pendiente y disponible (o el último, si todo está hecho). */
export function pasoSiguiente(pasos) {
  return pasos.find((p) => !p.hecho && !p.bloqueado) || pasos.find((p) => !p.hecho) || pasos[pasos.length - 1] || null;
}

/** Mejor intento por test: { [test_id]: { puntaje, aprobado, intentos } } */
export function mejoresIntentos(intentos) {
  const r = {};
  for (const i of intentos) {
    const a = r[i.test_id];
    r[i.test_id] = {
      puntaje: Math.max(a?.puntaje ?? 0, i.puntaje),
      aprobado: !!(a?.aprobado || i.aprobado),
      intentos: (a?.intentos ?? 0) + 1,
    };
  }
  return r;
}

/** Problemas de un test antes de guardarlo (lista de claves de error; vacía = válido). */
export function validarTest(t) {
  const e = [];
  if (!t.titulo || t.titulo.trim().length < 2) e.push('titulo');
  if (!t.despues_de) e.push('ubicacion');
  if (!t.preguntas.length) e.push('sin_preguntas');
  t.preguntas.forEach((p, i) => {
    const opciones = p.opciones.filter((o) => o.trim());
    if (!p.texto.trim()) e.push(`pregunta:${i}`);
    else if (opciones.length < 2) e.push(`opciones:${i}`);
    else if (!(p.correcta >= 0 && p.correcta < p.opciones.length && p.opciones[p.correcta].trim())) e.push(`correcta:${i}`);
  });
  return e;
}

/** Quita opciones vacías y reajusta el índice de la respuesta correcta. */
export function limpiarPreguntas(preguntas) {
  return preguntas.map((p) => {
    const buenas = p.opciones.map((o, i) => [o.trim(), i]).filter(([o]) => o);
    return { texto: p.texto.trim(), opciones: buenas.map(([o]) => o), correcta: Math.max(0, buenas.findIndex(([, i]) => i === p.correcta)) };
  });
}

/** Árbol de comentarios: principales (más nuevos primero) con sus respuestas en orden. */
export function hilos(comentarios) {
  const principales = comentarios.filter((c) => !c.respuesta_a).sort((a, b) => b.creado_en.localeCompare(a.creado_en));
  return principales.map((c) => ({
    ...c,
    respuestas: comentarios.filter((r) => r.respuesta_a === c.id).sort((a, b) => a.creado_en.localeCompare(b.creado_en)),
  }));
}

/** Sin tildes ni mayúsculas, para buscar "exportacion" y encontrar "Exportación". */
const plano = (s = '') =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/**
 * Apuntes agrupados por lección, en el orden del curso (pasos de tipo lección) y dentro de cada una del más viejo al
 * más nuevo. Con busqueda, deja solo los apuntes cuyo texto (o el título de su lección) la contiene, sin importar tildes.
 * Devuelve [{ paso, apuntes }] sin lecciones vacías.
 */
export function apuntesPorLeccion(pasos, apuntes, busqueda = '') {
  const q = plano(busqueda.trim());
  return pasos
    .filter((p) => p.tipo === 'leccion')
    .map((paso) => ({
      paso,
      apuntes: apuntes
        .filter((a) => a.leccion_id === paso.id && (!q || plano(a.texto).includes(q) || plano(paso.dato.titulo).includes(q)))
        .sort((a, b) => a.creado_en.localeCompare(b.creado_en)),
    }))
    .filter((g) => g.apuntes.length > 0);
}

/** Minutos totales → "2 h 15 min" / "45 min" */
export function duracionTotal(minutos) {
  if (!minutos) return '';
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
}
