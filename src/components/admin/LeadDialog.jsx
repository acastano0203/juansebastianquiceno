import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, CircleAlert, ClipboardList, Clock, CreditCard, History, Mail, MapPin, Megaphone, MessageCircle, Package, Phone, StickyNote, UserRound } from 'lucide-react';
import { answerLabel, getQuestions, getStages, tipoDeLead } from '../../data/catalog';
import { getContenedor } from '../../cubicaje/config';
import { totalCajas } from '../../data/cubicajesRepo';
import { useI18n } from '../../i18n/LanguageContext';
import { campo } from '../../data/LeadsContext';
import { fechaConAnio, fechaCorta, hora, iniciales, num } from '../../lib/format';
import { pagoSinCompletar, telefonoInternacional, ultimoMotivo } from '../../lib/notasProspecto';
import { ButtonLink } from '../ui/Button';
import { ArrowRight, Close } from '../ui/Icons';
import { EstadoBadge } from '../cubicaje/CubicajeUI';
import { ScoreBadge } from './LeadCard';
import NotasProspecto from './NotasProspecto';

const AZUL = 'bg-[#DCEBEE] text-[#1B5563]';
const VERDE = 'bg-[#E4F0DF] text-[#2F5A22]';
const DORADO = 'bg-[#FBEFD5] text-clay-dark';
const MORADO = 'bg-[#E9E6F4] text-[#3B2F6B]';
const ARCILLA = 'bg-clay-pale text-clay-dark';

function Seccion({ titulo, Icono, tono, children }) {
  return (
    <section className="flex flex-col gap-3 rounded-[20px_20px_20px_4px] border border-line-2 bg-white p-4">
      <h3 className="m-0 flex items-center gap-2.5 text-[15px] font-semibold">
        <span aria-hidden="true" className={'grid size-8 flex-none place-items-center rounded-[0_12px_0_12px] ' + tono}>
          <Icono size={16} />
        </span>
        {titulo}
      </h3>
      {children}
    </section>
  );
}

function Dato({ label, Icono, tono, children }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      {Icono && (
        <span aria-hidden="true" className={'grid size-8 flex-none place-items-center rounded-full ' + tono}>
          <Icono size={15} />
        </span>
      )}
      <div className="flex min-w-0 flex-col gap-0.5">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="m-0 text-sm font-semibold [overflow-wrap:anywhere]">{children}</dd>
      </div>
    </div>
  );
}

const rejilla = 'm-0 grid grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))] gap-x-4 gap-y-3.5';
const accion = 'inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold no-underline transition-[filter,background-color] ';

/**
 * Ficha del prospecto (doble clic en la tarjeta): datos a la izquierda y notas del equipo a la derecha.
 * enNotas: se abrió desde el botón de notas de la tarjeta, así que arranca en el formulario.
 */
export default function LeadDialog({ lead, cubicajes, notas, enNotas = false, onClose }) {
  const { t, lang } = useI18n();
  const ref = useRef();
  const borrador = useRef(false);
  const [pedido, setPedido] = useState(null);
  const onBorrador = useCallback((hay) => {
    borrador.current = hay;
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d.open) {
      d.showModal();
      // Después de abrir: showModal pone el foco en el primer botón
      if (enNotas) setPedido({});
    }
    const close = () => onClose();
    d.addEventListener('close', close);
    return () => d.removeEventListener('close', close);
  }, [onClose, enNotas]);

  // Con una nota a medio escribir se pregunta antes de cerrar
  const cerrar = () => {
    if (!borrador.current || window.confirm(t('notas.descartar'))) ref.current.close();
  };

  const etapas = getStages(lang);
  const soloCubicaje = lead.fuente === 'Cubicaje';
  const respuestas = soloCubicaje ? [] : getQuestions(lang).filter((q) => lead.answers?.[q.key]);
  // Lo que pidió en la web: café verde, pregunta, inscripción al curso, masterclass…
  const solicitud = campo(lead, 'detalles', lang) || [];
  const actividad = [...(lead.activity || [])].filter((a) => !a.pending).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 5);
  const tel = telefonoInternacional(lead.whatsapp);
  const motivo = ultimoMotivo(notas.notasDe(lead.id));

  return (
    <dialog
      ref={ref}
      aria-labelledby="lead-dialog-titulo"
      className="m-auto box-border max-h-[calc(100dvh-24px)] w-[min(1040px,calc(100%-24px))] max-w-none overflow-y-auto rounded-[32px_32px_32px_6px] border-0 bg-mist p-0 text-ink backdrop:bg-[rgba(9,28,29,0.55)]"
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
      onClick={(e) => {
        if (e.target === ref.current) cerrar();
      }}
    >
      <header className="flex flex-col gap-5 bg-ink px-5 py-5 text-white md:px-8 md:py-6">
        <div className="flex items-start gap-4">
          <span aria-hidden="true" className="grid size-14 flex-none place-items-center rounded-[0_24px_0_24px] bg-gold font-serif text-[21px] font-semibold text-ink">
            {iniciales(lead.nombre) || <UserRound size={24} />}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <h2 id="lead-dialog-titulo" className="m-0 font-serif text-[26px] leading-[1.15] font-semibold break-words">
              <span className="sr-only">{t('ficha.titulo')}: </span>
              {lead.nombre}
            </h2>
            <span className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="rounded-full bg-white/12 px-2.5 py-1 font-medium">{tipoDeLead(lead, lang)}</span>
              {lead.fuente && <span className="rounded-full bg-white/12 px-2.5 py-1 font-medium">{lead.fuente}</span>}
              <ScoreBadge score={lead.score} />
            </span>
          </div>
          <button type="button" aria-label={t('ficha.cerrar')} onClick={cerrar} className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-white/12 text-white hover:bg-white/20">
            <Close size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <div aria-hidden="true" className="grid grid-cols-5 gap-1.5">
            {etapas.map((e, i) => (
              <span key={i} className={'h-1.5 rounded-full ' + (i <= lead.stage ? 'bg-gold' : 'bg-white/15')} />
            ))}
          </div>
          <span className="text-[13px] text-pale">
            {t('ficha.etapa')} {lead.stage + 1}/5: <strong className="text-white">{etapas[lead.stage].name}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setPedido({})} className={accion + 'cursor-pointer border-0 bg-gold text-ink hover:brightness-105'}>
            <StickyNote size={16} aria-hidden="true" />
            {t('notas.agregar')}
          </button>
          {tel && (
            <>
              <a href={`https://wa.me/${tel}`} target="_blank" rel="noreferrer" className={accion + 'bg-[#1F7A4D] text-white hover:brightness-110'}>
                <MessageCircle size={17} aria-hidden="true" />
                {t('ficha.whatsapp')}
              </a>
              <a href={`tel:+${tel}`} className={accion + 'bg-white/12 text-white hover:bg-white/20'}>
                <Phone size={16} aria-hidden="true" />
                {t('notas.acciones.llamar')}
              </a>
            </>
          )}
          {lead.correo && (
            <a href={`mailto:${lead.correo}`} className={accion + 'bg-white/12 text-white hover:bg-white/20'}>
              <Mail size={16} aria-hidden="true" />
              {t('notas.acciones.correo')}
            </a>
          )}
        </div>
      </header>

      <div className="flex flex-col gap-4 p-4 md:p-6">
        {pagoSinCompletar(lead) && (
          <div className="flex flex-wrap items-center gap-3 rounded-[20px_20px_20px_4px] border border-[#F0CFCC] bg-[#FFF1EF] px-4 py-3.5">
            <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full bg-[#8C1D18] text-white">
              <CreditCard size={18} />
            </span>
            <span className="flex min-w-0 flex-[1_1_220px] flex-col">
              <strong className="text-[15px] text-[#8C1D18]">{t('notas.pago.titulo')}</strong>
              <span className="text-[13.5px]">{motivo ? t('notas.pago.motivo', { m: t(`notas.motivos.${motivo}`) }) : t('notas.pago.sinMotivo')}</span>
            </span>
            {!motivo && (
              <button type="button" onClick={() => setPedido({ tipo: 'no_pago' })} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-0 bg-[#8C1D18] px-4 text-sm font-semibold text-white">
                <CircleAlert size={16} aria-hidden="true" />
                {t('notas.pago.boton')}
              </button>
            )}
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">
            <Seccion titulo={t('ficha.contacto')} Icono={UserRound} tono={AZUL}>
              <dl className={rejilla}>
                <Dato label={t('ficha.whatsapp')} Icono={Phone} tono={VERDE}>
                  {lead.whatsapp || '—'}
                </Dato>
                <Dato label={t('ficha.correo')} Icono={Mail} tono={AZUL}>
                  {lead.correo || '—'}
                </Dato>
                <Dato label={t('ficha.lugar')} Icono={MapPin} tono={ARCILLA}>
                  {lead.lugar || t('card.noCity')}
                </Dato>
                <Dato label={t('ficha.fuente')} Icono={Megaphone} tono={MORADO}>
                  {lead.fuente || '—'}
                </Dato>
                <Dato label={t('ficha.creado')} Icono={Clock} tono={DORADO}>
                  {fechaConAnio(lead.createdAt, lang)}
                </Dato>
                <Dato label={t('ficha.cita')} Icono={CalendarDays} tono={lead.cita ? VERDE : 'bg-[#ECEFEA] text-muted'}>
                  {lead.cita ? `${fechaCorta(lead.cita, lang)} · ${hora(lead.cita, lang)}` : t('ficha.sinCita')}
                </Dato>
              </dl>
            </Seccion>

            {solicitud.length > 0 && (
              <Seccion titulo={lead.solicitudCafe ? t('ficha.cafe') : lead.preguntaWeb ? t('ficha.pregunta') : t('notas.solicitud')} Icono={ClipboardList} tono={DORADO}>
                <dl className={rejilla}>
                  {solicitud.map(([k, v]) => (
                    <Dato key={k} label={k}>
                      {v}
                    </Dato>
                  ))}
                </dl>
              </Seccion>
            )}

            {respuestas.length > 0 && (
              <Seccion titulo={t('ficha.respuestas')} Icono={ClipboardList} tono={MORADO}>
                <dl className={rejilla}>
                  {respuestas.map((q) => (
                    <Dato key={q.key} label={q.label}>
                      {answerLabel(q.key, lead.answers[q.key], lang)}
                    </Dato>
                  ))}
                </dl>
              </Seccion>
            )}

            {/* Sin cubicajes no se muestra: solo sería una sección vacía */}
            {cubicajes.length > 0 && (
              <Seccion titulo={t('ficha.cubicajes')} Icono={Package} tono="bg-ink text-gold">
                {cubicajes.map((c) => {
                  const m = c.resultado?.metricas;
                  return (
                    <div key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-mist px-4 py-3">
                      <span className="flex min-w-0 flex-[999_1_200px] flex-col gap-0.5">
                        <span className="text-sm font-semibold">{c.nombre}</span>
                        <span className="text-xs text-muted">
                          {getContenedor(c.tipoContenedor)?.nombre} · {t('cub.dash.cajas', { n: num(totalCajas(c), 0, lang) })}
                          {m && ` · ${num(m.ocupacion, 0, lang)} % · ${num(m.pesoTotal, 0, lang)} kg`}
                        </span>
                      </span>
                      <EstadoBadge estado={c.estado} />
                      <ButtonLink to={`/admin/cubicaje/${c.id}`} variant="ink" size="sm" className="min-h-10">
                        {t('ficha.abrirCubicaje')}
                        <ArrowRight size={14} />
                      </ButtonLink>
                    </div>
                  );
                })}
              </Seccion>
            )}

            {actividad.length > 0 && (
              <Seccion titulo={t('ficha.actividad')} Icono={History} tono={VERDE}>
                <ol className="m-0 ml-1.5 flex list-none flex-col gap-3 border-l-2 border-line p-0 pl-4">
                  {actividad.map((a, i) => (
                    <li key={i} className="relative flex flex-col text-sm">
                      <span aria-hidden="true" className={'absolute top-1 -left-[22px] size-2.5 rounded-full ring-3 ring-white ' + (i ? 'bg-sage' : 'bg-gold')} />
                      <span className="font-medium">{t('activity.' + a.k)}</span>
                      <span className="text-xs text-muted">
                        {fechaCorta(a.at, lang)} · {hora(a.at, lang)}
                      </span>
                    </li>
                  ))}
                </ol>
              </Seccion>
            )}
          </div>

          <section aria-labelledby="lead-dialog-notas" className="flex min-w-0 flex-col gap-3.5 rounded-[20px_20px_20px_4px] bg-mist-3 p-3.5 md:p-4">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-[0_14px_0_14px] bg-ink text-gold">
                <StickyNote size={17} />
              </span>
              <div className="flex flex-col">
                <h3 id="lead-dialog-notas" className="m-0 text-[16px] font-semibold">
                  {t('notas.titulo')}
                </h3>
                <span className="text-[13px] text-muted">{t('notas.sub')}</span>
              </div>
            </div>
            <NotasProspecto lead={lead} notas={notas} pedido={pedido} onBorrador={onBorrador} />
          </section>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2.5 border-t border-line bg-white px-5 py-4 md:px-8">
        <button type="button" onClick={cerrar} className="min-h-12 cursor-pointer rounded-full border-[1.5px] border-line bg-white px-5 text-sm font-semibold text-ink">
          {t('ficha.cerrar')}
        </button>
        <ButtonLink
          to={`/admin/prospectos/${lead.id}`}
          variant="gold"
          size="md"
          className="min-h-12"
          onClick={(e) => {
            if (borrador.current && !window.confirm(t('notas.descartar'))) e.preventDefault();
          }}
        >
          {t('ficha.verBrief')}
          <ArrowRight size={16} />
        </ButtonLink>
      </div>
    </dialog>
  );
}
