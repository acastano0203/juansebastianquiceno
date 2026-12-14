import { useCallback, useEffect, useMemo, useState } from 'react';
import { Mail, MessageCircle, Phone, RefreshCw } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { MODO_DEMO } from '../../lib/AuthContext';
import { obtenerSupabase } from '../../lib/supabase';
import { getArea } from '../../data/catalog';
import { Button } from '../../components/ui/Button';
import { BotonEliminar, ConfirmarEliminar, FichaDetalle, propsFila } from '../../components/admin/GrillaAcciones';

// Sesiones agendadas desde la agenda del pie de la web (tabla agendas_diagnostico).
// soloCafe: la misma vista filtrada a las solicitudes de compra de lotes de café verde (menú «Café verde»).
// El equipo cambia el estado aquí: pendiente → contactado → realizada (o cancelada).

const ESTADOS = ['pendiente', 'contactado', 'realizada', 'cancelada'];
const TONO = {
  pendiente: 'bg-[#FFF3D6] text-clay-ink',
  contactado: 'bg-ink text-white',
  realizada: 'bg-[#DDF1E2] text-good',
  cancelada: 'bg-line-2 text-muted',
};

const locale = (lang) => (lang === 'en' ? 'en-US' : 'es-CO');
// Las citas se agendan en hora de Colombia: se muestran siempre en esa zona, esté donde esté el equipo
const fechaHora = (iso, lang) =>
  iso
    ? new Intl.DateTimeFormat(locale(lang), { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' }).format(new Date(iso))
    : '—';
const usd = (n) => `$${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })} USD`;

export default function Reservas({ soloCafe = false }) {
  const { t, lang } = useI18n();
  const x = t('reservas');
  const textos = soloCafe ? x.cafe : x.todas;
  const [filas, setFilas] = useState([]);
  const [estado, setEstado] = useState('cargando'); // cargando | listo | error | demo
  const [filtro, setFiltro] = useState('todos');
  const [ficha, setFicha] = useState(null); // fila abierta con doble clic
  const [borrar, setBorrar] = useState(null); // fila por eliminar (pide confirmación)

  const cargar = useCallback(async () => {
    if (MODO_DEMO) {
      setEstado('demo');
      return;
    }
    setEstado('cargando');
    const sb = await obtenerSupabase();
    let q = sb.from('agendas_diagnostico').select('*').order('creado_en', { ascending: false }).limit(500);
    if (soloCafe) q = q.eq('tema', 'cafe');
    const { data, error } = await q;
    if (error) {
      setEstado('error');
      return;
    }
    setFilas(data);
    setEstado('listo');
  }, [soloCafe]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarEstado = async (fila, nuevo) => {
    const previo = fila.estado;
    setFilas((fs) => fs.map((f) => (f.id === fila.id ? { ...f, estado: nuevo } : f)));
    const sb = await obtenerSupabase();
    const { error } = await sb.from('agendas_diagnostico').update({ estado: nuevo }).eq('id', fila.id);
    if (error) setFilas((fs) => fs.map((f) => (f.id === fila.id ? { ...f, estado: previo } : f)));
  };

  const eliminar = async (fila) => {
    const sb = await obtenerSupabase();
    const { error, count } = await sb.from('agendas_diagnostico').delete({ count: 'exact' }).eq('id', fila.id);
    // Sin permiso, Supabase no da error: simplemente no borra nada
    if (error || !count) throw error || new Error('sin permiso');
    setFilas((fs) => fs.filter((f) => f.id !== fila.id));
  };

  const visibles = useMemo(() => (filtro === 'todos' ? filas : filas.filter((f) => f.estado === filtro)), [filas, filtro]);
  const cuenta = (e) => (e === 'todos' ? filas.length : filas.filter((f) => f.estado === e).length);
  const ahora = Date.now();
  const proximas = filas.filter((f) => f.estado !== 'cancelada' && f.estado !== 'realizada' && new Date(f.cita).getTime() >= ahora).length;
  const activas = filas.filter((f) => f.estado !== 'cancelada');
  const sacos = activas.reduce((s, f) => s + (f.sacos || 0), 0);
  const valor = activas.reduce((s, f) => s + Number(f.valor_referencia || 0), 0);

  const kpis = soloCafe
    ? [
        [x.kpi.solicitudes, filas.length],
        [x.kpi.pendientes, cuenta('pendiente')],
        [x.kpi.sacos, sacos],
        [x.kpi.valor, usd(valor)],
      ]
    : [
        [x.kpi.total, filas.length],
        [x.kpi.pendientes, cuenta('pendiente')],
        [x.kpi.proximas, proximas],
        [x.kpi.cafe, filas.filter((f) => f.tema === 'cafe').length],
      ];
  const cols = [...(soloCafe ? x.colsCafe : x.cols), ''];
  const tema = (f) => (f.tema === 'cafe' ? x.temaCafe : getArea(f.tema, lang)?.nombre || f.tema);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold">{textos.titulo}</h1>
          <p className="m-0 text-[15px] text-muted">{textos.sub}</p>
        </div>
        {estado !== 'demo' && (
          <Button variant="outline" size="md" onClick={cargar}>
            <RefreshCw size={16} aria-hidden="true" />
            {x.actualizar}
          </Button>
        )}
      </header>

      {estado === 'demo' && <p className="m-0 rounded-2xl bg-white p-5 text-[15px] leading-[1.6] text-muted">{x.demo}</p>}
      {estado === 'error' && (
        <p role="alert" className="m-0 rounded-2xl bg-[#FFF7F6] p-5 text-[15px] text-[#8C1D18]">
          {x.error}
        </p>
      )}

      {(estado === 'listo' || estado === 'cargando') && (
        <>
          <dl className="m-0 grid grid-cols-2 gap-3 md:grid-cols-4">
            {kpis.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1 rounded-2xl bg-white p-4">
                <dt className="text-[13px] text-muted">{k}</dt>
                <dd className="m-0 font-serif text-[26px] font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          <div role="group" aria-label={x.filtrar} className="flex flex-wrap gap-2">
            {['todos', ...ESTADOS].map((e) => (
              <button
                key={e}
                type="button"
                aria-pressed={filtro === e}
                onClick={() => setFiltro(e)}
                className={'min-h-10 cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ' + (filtro === e ? 'border-0 bg-ink text-white' : 'border border-line bg-white text-ink hover:border-ink')}
              >
                {x.estados[e]} · {cuenta(e)}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-2xl bg-white">
            <table className="w-full min-w-[920px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[12px] tracking-[0.06em] text-muted uppercase">
                  {cols.map((c) => (
                    <th key={c} scope="col" className="px-4 py-3 font-semibold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {estado === 'cargando' && (
                  <tr>
                    <td colSpan={cols.length} className="px-4 py-8 text-center text-muted">
                      {x.cargando}
                    </td>
                  </tr>
                )}
                {estado === 'listo' && !visibles.length && (
                  <tr>
                    <td colSpan={cols.length} className="px-4 py-8 text-center text-muted">
                      {textos.vacio}
                    </td>
                  </tr>
                )}
                {visibles.map((f) => {
                  const tel = f.whatsapp.replace(/\D/g, '');
                  return (
                    <tr key={f.id} {...propsFila(() => setFicha(f))} className={'border-b border-line-2 align-top last:border-0 ' + propsFila().className} title={x.dobleClic}>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <strong className="block">{fechaHora(f.cita, lang)}</strong>
                        <span className="text-[12px] text-muted">
                          {x.recibida} {fechaHora(f.creado_en, lang)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <strong className="block">{f.nombre}</strong>
                        <a href={`https://wa.me/${tel}`} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1.5 text-ink">
                          <MessageCircle size={14} aria-hidden="true" />
                          {f.whatsapp}
                        </a>
                        <a href={`mailto:${f.correo}`} className="mt-0.5 flex items-center gap-1.5 text-ink">
                          <Mail size={14} aria-hidden="true" />
                          {f.correo}
                        </a>
                      </td>
                      {soloCafe ? (
                        <>
                          <td className="px-4 py-3">
                            <strong className="block">{f.lote_nombre || f.lote_id}</strong>
                            <span className="text-[12px] text-muted">{f.lote_id}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">{f.sacos}</td>
                          <td className="px-4 py-3">{t(`cafe.entregas.${f.entrega || 'nose'}.t`)}</td>
                          <td className="px-4 py-3 whitespace-nowrap">{f.valor_referencia != null ? usd(f.valor_referencia) : '—'}</td>
                        </>
                      ) : (
                        <td className="max-w-[320px] px-4 py-3">
                          {f.tipo === 'pregunta' && (
                            <span className="mb-1 inline-flex rounded-full bg-gold/25 px-2 py-0.5 text-[11px] font-bold tracking-[0.06em] text-ink uppercase">{x.pregunta}</span>
                          )}
                          <span className="block">{tema(f)}</span>
                          {f.tipo === 'pregunta' && f.pregunta && <span className="mt-0.5 line-clamp-2 block text-[12px] text-muted">«{f.pregunta}»</span>}
                          {f.tema === 'cafe' && f.sacos && (
                            <span className="mt-0.5 block text-[12px] text-muted">
                              {f.sacos} × {f.lote_nombre}
                            </span>
                          )}
                        </td>
                      )}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {f.canal_contacto === 'llamada' ? <Phone size={14} aria-hidden="true" /> : <MessageCircle size={14} aria-hidden="true" />}
                          {x.canales[f.canal_contacto] || f.canal_contacto}
                        </span>
                        <span className="mt-0.5 block text-[12px] text-muted">
                          {x.contactarAntes} {fechaHora(f.contactar_antes, lang)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <label className="sr-only" htmlFor={`estado-${f.id}`}>
                          {x.estado}
                        </label>
                        <select
                          id={`estado-${f.id}`}
                          value={f.estado}
                          onChange={(e) => cambiarEstado(f, e.target.value)}
                          className={'min-h-9 cursor-pointer rounded-full border-0 px-3 text-xs font-semibold ' + TONO[f.estado]}
                        >
                          {ESTADOS.map((e) => (
                            <option key={e} value={e}>
                              {x.estados[e]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-3">
                        <BotonEliminar nombre={f.nombre} onClick={() => setBorrar(f)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {ficha && (
        <FichaDetalle
          titulo={ficha.nombre}
          subtitulo={tema(ficha)}
          onCerrar={() => setFicha(null)}
          onEliminar={() => {
            setBorrar(ficha);
            setFicha(null);
          }}
          filas={[
            [x.det.pregunta, ficha.tipo === 'pregunta' ? ficha.pregunta : null],
            [x.det.cita, ficha.tipo === 'pregunta' ? null : fechaHora(ficha.cita, lang) + ' · ' + x.zona],
            [x.det.estado, x.estados[ficha.estado]],
            [x.det.tema, tema(ficha)],
            [x.det.lote, ficha.lote_nombre && `${ficha.lote_nombre} (${ficha.lote_id})`],
            [x.det.sacos, ficha.sacos],
            [x.det.entrega, ficha.tema === 'cafe' ? t(`cafe.entregas.${ficha.entrega || 'nose'}.t`) : null],
            [x.det.valor, ficha.valor_referencia != null ? usd(ficha.valor_referencia) : null],
            [
              'WhatsApp',
              <a key="w" href={`https://wa.me/${ficha.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-ink">
                {ficha.whatsapp}
              </a>,
            ],
            [
              x.det.correo,
              <a key="c" href={`mailto:${ficha.correo}`} className="text-ink">
                {ficha.correo}
              </a>,
            ],
            [x.det.canal, x.canales[ficha.canal_contacto] || ficha.canal_contacto],
            [x.det.contactarAntes, fechaHora(ficha.contactar_antes, lang)],
            [x.det.recibida, fechaHora(ficha.creado_en, lang)],
            [x.det.pagina, ficha.pagina],
            [x.det.origen, ficha.origen],
            [x.det.idioma, ficha.idioma?.toUpperCase()],
            [t('grilla.terminos'), ficha.acepto_terminos_en ? t('grilla.aceptoEl', { f: fechaHora(ficha.acepto_terminos_en, lang), v: ficha.version_terminos || '—' }) : t('grilla.sinRegistro')],
            [t('grilla.sms'), ficha.acepto_terminos_en ? (ficha.acepto_sms ? t('grilla.si') : t('grilla.no')) : null],
          ]}
        />
      )}
      {borrar && <ConfirmarEliminar nombre={`${borrar.nombre} · ${fechaHora(borrar.cita, lang)}`} texto={x.borrarTexto} onConfirmar={() => eliminar(borrar)} onCerrar={() => setBorrar(null)} />}
    </div>
  );
}
