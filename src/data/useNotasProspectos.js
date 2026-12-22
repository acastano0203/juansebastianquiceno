import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { obtenerSupabase, supabaseConfigurado } from '../lib/supabase';

// Notas del equipo en los prospectos: tabla prospecto_notas (migración 20261222010000). Sin Supabase (demostración)
// quedan en este navegador.
const KEY = 'jsq.prospecto-notas.v1';
const CAMPOS = 'id, creado_en, editado_en, prospecto_id, etapa, tipo, motivo, texto, autor_id, autor_nombre';
const PAGINA = 1000;
const recientes = (a, b) => new Date(b.creado_en) - new Date(a.creado_en);

function leerLocal() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

async function leerRemoto() {
  const sb = await obtenerSupabase();
  const todas = [];
  for (let i = 0; ; i += PAGINA) {
    const { data, error } = await sb.from('prospecto_notas').select(CAMPOS).order('creado_en', { ascending: false }).order('id').range(i, i + PAGINA - 1);
    if (error) throw error;
    todas.push(...data);
    if (data.length < PAGINA) return todas;
  }
}

/** { notasDe(prospectoId), estado: 'cargando' | 'ok' | 'error', guardar(nota), borrar(id), recargar } */
export function useNotasProspectos() {
  const { user } = useAuth();
  const [notas, setNotas] = useState(() => (supabaseConfigurado ? [] : leerLocal()));
  const [estado, setEstado] = useState(supabaseConfigurado ? 'cargando' : 'ok');

  const recargar = useCallback(async () => {
    if (!supabaseConfigurado) return;
    try {
      setNotas(await leerRemoto());
      setEstado('ok');
    } catch (e) {
      console.error('[prospectos] notas', e);
      setEstado('error');
    }
  }, []);

  // Las del resto del equipo: al abrir el tablero y al volver a la pestaña
  useEffect(() => {
    recargar();
    const alVolver = () => document.visibilityState === 'visible' && recargar();
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [recargar]);

  const cambiarLocal = (fn) => {
    const nuevas = fn(leerLocal());
    localStorage.setItem(KEY, JSON.stringify(nuevas));
    setNotas(nuevas);
  };

  /** Crea la nota (sin id) o corrige una existente. Lanza error si no se guardó. */
  const guardar = async ({ id, prospecto_id, etapa, tipo, motivo, texto }) => {
    const cambios = { etapa, tipo, motivo: tipo === 'no_pago' ? motivo : null, texto: texto.trim() };
    if (!supabaseConfigurado) {
      const ahora = new Date().toISOString();
      cambiarLocal((ns) =>
        id
          ? ns.map((n) => (n.id === id ? { ...n, ...cambios, editado_en: ahora } : n))
          : [{ id: crypto.randomUUID(), prospecto_id, creado_en: ahora, editado_en: null, autor_id: user.id, autor_nombre: user.nombre, ...cambios }, ...ns],
      );
      return;
    }
    const sb = await obtenerSupabase();
    const q = id ? sb.from('prospecto_notas').update(cambios).eq('id', id) : sb.from('prospecto_notas').insert({ prospecto_id, ...cambios });
    const { data, error } = await q.select(CAMPOS).single();
    if (error) throw error;
    setNotas((ns) => [data, ...ns.filter((n) => n.id !== data.id)].sort(recientes));
  };

  const borrar = async (id) => {
    if (!supabaseConfigurado) return cambiarLocal((ns) => ns.filter((n) => n.id !== id));
    const sb = await obtenerSupabase();
    const { error } = await sb.from('prospecto_notas').delete().eq('id', id).select('id').single(); // sin fila: no se borró
    if (error) throw error;
    setNotas((ns) => ns.filter((n) => n.id !== id));
  };

  const porProspecto = useMemo(() => {
    const m = new Map();
    for (const n of notas) m.set(n.prospecto_id, [...(m.get(n.prospecto_id) || []), n]);
    return m;
  }, [notas]);
  const notasDe = useCallback((id) => porProspecto.get(id) || [], [porProspecto]);

  return { notasDe, estado, guardar, borrar, recargar };
}
