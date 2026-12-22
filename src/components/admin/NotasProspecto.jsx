import { useEffect, useId, useRef, useState } from 'react';
import { CalendarClock, CreditCard, LoaderCircle, Pencil, PhoneCall, StickyNote, Trash2 } from 'lucide-react';
import { getStages } from '../../data/catalog';
import { useI18n } from '../../i18n/LanguageContext';
import { useAuth } from '../../lib/AuthContext';
import { errorNota, MOTIVOS_NO_PAGO, TIPOS_NOTA } from '../../lib/notasProspecto';
import { fechaCorta, hora } from '../../lib/format';
import { entrada } from '../academia/ModalAgendar';
import { Button } from '../ui/Button';

const ESTILO = {
  llamada: { Icono: PhoneCall, tono: 'bg-[#DCEBEE] text-[#1B5563]', borde: 'border-l-[#4A93A3]' },
  no_pago: { Icono: CreditCard, tono: 'bg-[#FBE4E2] text-[#8C1D18]', borde: 'border-l-[#C4554D]' },
  seguimiento: { Icono: CalendarClock, tono: 'bg-[#FBEFD5] text-clay-dark', borde: 'border-l-gold' },
  nota: { Icono: StickyNote, tono: 'bg-[#E9E6F4] text-[#3B2F6B]', borde: 'border-l-[#8F82C4]' },
};
const pastilla = 'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] px-3 text-[13px] font-semibold transition-colors ';

/**
 * Notas del equipo: formulario (tipo, etapa, causa si no pagó, texto) e historial con filtro por etapa.
 * pedido: { tipo } nuevo cada vez que la ficha quiere abrir el formulario con ese tipo ya elegido.
 * onBorrador avisa si hay texto sin guardar, para no perderlo al cerrar.
 */
export default function NotasProspecto({ lead, notas, pedido, onBorrador }) {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const id = useId();
  const etapas = getStages(lang);
  const lista = notas.notasDe(lead.id);
  const vacia = { id: null, tipo: 'llamada', motivo: null, texto: '', etapa: lead.stage };
  const [f, setF] = useState(vacia);
  const [filtro, setFiltro] = useState(null); // null: todas
  const [err, setErr] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const form = useRef(null);
  const texto = useRef(null);
  const poner = (cambios) => {
    setErr(null);
    setF((v) => ({ ...v, ...cambios }));
  };

  useEffect(() => onBorrador(f.texto.trim() !== '' || !!f.motivo), [f.texto, f.motivo, onBorrador]);

  const enfocar = () => {
    form.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    texto.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!pedido) return;
    if (pedido.tipo) poner({ tipo: pedido.tipo });
    enfocar();
  }, [pedido]); // eslint-disable-line react-hooks/exhaustive-deps

  const guardar = async (e) => {
    e.preventDefault();
    const falta = errorNota(f);
    if (falta) return setErr(falta);
    setGuardando(true);
    try {
      await notas.guardar({ ...f, prospecto_id: lead.id });
      setF(vacia);
      setFiltro(null);
      setErr(null);
    } catch (x) {
      console.error('[prospectos] guardar nota', x);
      setErr('guardar');
    } finally {
      setGuardando(false);
    }
  };

  const borrar = async (n) => {
    if (!window.confirm(t('notas.confirmarBorrar'))) return;
    try {
      await notas.borrar(n.id);
      if (f.id === n.id) setF(vacia);
    } catch (x) {
      console.error('[prospectos] borrar nota', x);
      setErr('borrar');
    }
  };

  const visibles = filtro === null ? lista : lista.filter((n) => n.etapa === filtro);

  return (
    <div className="flex flex-col gap-4">
      <form ref={form} onSubmit={guardar} noValidate className="flex flex-col gap-3 rounded-[20px_20px_20px_4px] border border-line bg-white p-4 shadow-[0_6px_18px_rgba(18,54,56,.06)]">
        <div role="group" aria-label={t('notas.tipo')} className="flex flex-wrap gap-1.5">
          {TIPOS_NOTA.map((k) => {
            const { Icono, tono } = ESTILO[k];
            const on = f.tipo === k;
            return (
              <button key={k} type="button" aria-pressed={on} onClick={() => poner({ tipo: k, motivo: k === 'no_pago' ? f.motivo : null })} className={pastilla + (on ? 'border-current ' + tono : 'border-line bg-white text-muted hover:border-ink-4')}>
                <Icono size={15} aria-hidden="true" />
                {t(`notas.tipos.${k}`)}
              </button>
            );
          })}
        </div>

        {f.tipo === 'no_pago' && (
          <div role="group" aria-label={t('notas.motivo')} className="flex flex-col gap-2 rounded-2xl bg-[#FFF7F6] p-3">
            <span className="text-[13px] font-semibold text-[#8C1D18]">{t('notas.motivo')}</span>
            <div className="flex flex-wrap gap-1.5">
              {MOTIVOS_NO_PAGO.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={f.motivo === m}
                  onClick={() => poner({ motivo: f.motivo === m ? null : m })}
                  className={'min-h-8 cursor-pointer rounded-full border px-3 text-[12.5px] font-medium ' + (f.motivo === m ? 'border-[#8C1D18] bg-[#8C1D18] text-white' : 'border-[#E9C5C2] bg-white text-ink hover:border-[#8C1D18]')}
                >
                  {t(`notas.motivos.${m}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        <label htmlFor={`${id}-texto`} className="sr-only">
          {t('notas.texto')}
        </label>
        <textarea
          ref={texto}
          id={`${id}-texto`}
          rows={3}
          maxLength={4000}
          value={f.texto}
          onChange={(e) => poner({ texto: e.target.value })}
          placeholder={t(`notas.ph.${f.tipo}`)}
          aria-invalid={err === 'texto'}
          className={entrada(err === 'texto') + ' h-auto resize-y py-2.5 leading-[1.5]'}
        />
        {err && (
          <p role="alert" className="m-0 text-[13px] font-medium text-[#B3261E]">
            {t(`notas.err.${err}`)}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <label className="flex items-center gap-2 text-[13px] text-muted">
            {t('notas.etapa')}
            <select value={f.etapa} onChange={(e) => poner({ etapa: Number(e.target.value) })} className="h-10 cursor-pointer rounded-lg border border-[#B8CFC0] bg-white px-2 text-[13px] font-semibold text-ink">
              {etapas.map((s, i) => (
                <option key={i} value={i}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <span className="ml-auto flex gap-2">
            {f.id && (
              <Button variant="outline" size="sm" className="min-h-10" onClick={() => poner(vacia)}>
                {t('notas.cancelar')}
              </Button>
            )}
            <Button type="submit" variant="ink" size="sm" className="min-h-10" disabled={guardando} aria-busy={guardando}>
              {guardando && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}
              {t(f.id ? 'notas.actualizar' : 'notas.guardar')}
            </Button>
          </span>
        </div>
      </form>

      {notas.estado === 'error' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FFF7F6] px-4 py-3 text-[13px] text-[#8C1D18]">
          {t('notas.errorCargar')}
          <button type="button" onClick={notas.recargar} className="min-h-9 cursor-pointer rounded-full border border-[#8C1D18]/30 bg-white px-3.5 font-semibold text-[#8C1D18]">
            {t('notas.reintentar')}
          </button>
        </div>
      )}

      {lista.length > 0 && (
        <div role="group" aria-label={t('notas.etapa')} className="flex flex-wrap gap-1.5">
          {[null, ...etapas.keys()].map((i) => {
            const n = i === null ? lista.length : lista.filter((x) => x.etapa === i).length;
            if (!n && filtro !== i) return null;
            return (
              <button key={i ?? 'todas'} type="button" aria-pressed={filtro === i} onClick={() => setFiltro(i)} className={'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 text-[12.5px] font-semibold ' + (filtro === i ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-mist-3')}>
                {i !== null && <span aria-hidden="true" className="size-2 rounded-full ring-1 ring-white/60" style={{ background: etapas[i].dot }} />}
                {i === null ? t('notas.todas') : etapas[i].name} · {n}
              </button>
            );
          })}
        </div>
      )}

      {visibles.length ? (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {visibles.map((n) => {
            const { Icono, tono, borde } = ESTILO[n.tipo] || ESTILO.nota;
            const mia = user?.esAdmin || n.autor_id === user?.id;
            return (
              <li key={n.id} className={'flex flex-col gap-2 rounded-2xl border-l-4 bg-white p-3.5 ' + borde}>
                <div className="flex items-center gap-2">
                  <span className={'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ' + tono}>
                    <Icono size={13} aria-hidden="true" />
                    {t(`notas.tipos.${n.tipo}`)}
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted">
                    <span aria-hidden="true" className="size-2 flex-none rounded-full" style={{ background: etapas[n.etapa]?.dot }} />
                    {etapas[n.etapa]?.name}
                  </span>
                  {mia && (
                    <span className="ml-auto flex flex-none">
                      <button
                        type="button"
                        onClick={() => {
                          poner({ id: n.id, tipo: n.tipo, motivo: n.motivo, texto: n.texto, etapa: n.etapa });
                          enfocar();
                        }}
                        aria-label={t('notas.editar')}
                        title={t('notas.editar')}
                        className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-mist hover:text-ink"
                      >
                        <Pencil size={14} />
                      </button>
                      <button type="button" onClick={() => borrar(n)} aria-label={t('notas.borrar')} title={t('notas.borrar')} className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-[#FBE4E2] hover:text-[#8C1D18]">
                        <Trash2 size={14} />
                      </button>
                    </span>
                  )}
                </div>
                {n.motivo && <strong className="text-[14px] text-[#8C1D18]">{t(`notas.motivos.${n.motivo}`)}</strong>}
                {n.texto && <p className="m-0 text-[14px] leading-[1.5] break-words whitespace-pre-wrap">{n.texto}</p>}
                <span className="text-xs text-muted">
                  {n.autor_nombre && <strong className="font-semibold">{n.autor_nombre} · </strong>}
                  {fechaCorta(n.creado_en, lang)} · {hora(n.creado_en, lang)}
                  {n.editado_en && ` · ${t('notas.editada')}`}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        notas.estado !== 'error' && <p className="m-0 px-1 text-sm text-muted">{t(notas.estado === 'cargando' ? 'notas.cargando' : filtro === null ? 'notas.vacio' : 'notas.vacioEtapa')}</p>
      )}
    </div>
  );
}
