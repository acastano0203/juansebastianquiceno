import { tipoDeLead } from './catalog';
import { monthName } from '../lib/format';

// Métricas reales de «Resultados», calculadas a partir de los prospectos del tablero (sincronizados con Supabase).
// Nada de datos de ejemplo: un mes sin prospectos muestra ceros.

const AREA_CORTA = {
  es: { estrategia: 'Internacionalización', comex: 'Supply chain', inversion: 'Inversión', formacion: 'Formación' },
  en: { estrategia: 'Internationalization', comex: 'Supply chain', inversion: 'Investment', formacion: 'Training' },
};

// Actividades que cuentan como "el equipo ya atendió al prospecto" (para el tiempo de respuesta)
const AVANCES = new Set(['confirmo', 'calificado', 'llamada', 'agendada', 'propuesta', 'cerrado']);

const claveMes = (y, m) => `${y}-${String(m + 1).padStart(2, '0')}`;
const enMes = (iso, y, m) => {
  if (!iso) return false;
  const d = new Date(iso);
  return d.getFullYear() === y && d.getMonth() === m;
};
const cerradoEn = (l) => (l.stage === 4 ? [...(l.activity || [])].reverse().find((a) => a.k === 'cerrado')?.at || null : null);

function duracion(ms, lang) {
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} h ${min % 60} min`;
  const d = Math.round(h / 24);
  return lang === 'en' ? `${d} days` : `${d} días`;
}

/** Cifras de un mes (y = año, m = 0–11). Cohorte: prospectos que llegaron ese mes; cierres: los cerrados ese mes. */
export function metricasMes(leads, y, m, lang = 'es', now = new Date()) {
  const en = lang === 'en';
  const mes = monthName(m, lang);
  const actual = now.getFullYear() === y && now.getMonth() === m;
  const cohorte = leads.filter((l) => enMes(l.createdAt, y, m));
  const cerrados = leads.filter((l) => enMes(cerradoEn(l), y, m));

  const tiempos = cohorte
    .map((l) => {
      const primero = (l.activity || []).filter((a) => AVANCES.has(a.k) && a.at && !a.pending).map((a) => new Date(a.at).getTime()).sort((a, b) => a - b)[0];
      return primero ? primero - new Date(l.createdAt).getTime() : null;
    })
    .filter((x) => x !== null && x >= 0);

  return {
    id: claveMes(y, m),
    y,
    m,
    etiqueta: (en ? mes : mes.charAt(0).toUpperCase() + mes.slice(1)) + ' ' + y + (actual ? (en ? ' (in progress)' : ' (en curso)') : ''),
    cerrado: !actual,
    titulo: (en ? 'for ' : 'de ') + mes,
    mesCorto: (en ? mes.slice(0, 3) : mes.charAt(0).toUpperCase() + mes.slice(1, 3)),
    leads: cohorte.length,
    calificados: cohorte.filter((l) => l.stage >= 1).length,
    llamadas: cohorte.filter((l) => l.stage >= 2 || l.cita).length,
    propuestas: cohorte.filter((l) => l.stage >= 3).length,
    cierres: cerrados.length,
    valor: cerrados.reduce((s, l) => s + (Number(l.valor) || 0), 0),
    respuesta: tiempos.length ? duracion(tiempos.reduce((a, b) => a + b, 0) / tiempos.length, lang) : null,
    listaCierres: cerrados.map((l) => ({
      id: l.id,
      n: l.nombre,
      d: [tipoDeLead(l, lang), (l.lugar || '').split(',')[0], AREA_CORTA[lang]?.[l.answers?.area]].filter(Boolean).join(' · '),
      v: Number(l.valor) || 0,
    })),
  };
}

/** Los últimos n meses hasta el actual (el más reciente al final). */
export function ultimosMeses(leads, n, lang = 'es', now = new Date()) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    return metricasMes(leads, d.getFullYear(), d.getMonth(), lang, now);
  });
}

export function pct(a, b) {
  return b ? Math.round((a / b) * 100) + ' %' : '—';
}
