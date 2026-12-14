import { useEffect, useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Bean, CalendarCheck, Clock, Headset, LoaderCircle, MessageCircle, MessageCircleQuestion, Minus, Phone, Plus, Video } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { useLeads } from '../../data/LeadsContext';
import { getArea } from '../../data/catalog';
import { ATENCION, HORAS_SESION, MINUTOS_PREGUNTA, MINUTOS_RESPUESTA, TEMAS, enHorarioDeAtencion, instanteBogota, proximoDiaHabil } from '../../config/agenda';
import { ENTREGAS, LOTES, RUTA_CAFE_VERDE, lotePorId } from '../../config/cafeVerde';
import CalendarioAgenda from './CalendarioAgenda';
import { usd } from '../cafe/TarjetaLote';
import { guardarAgendaDiagnostico } from '../../services/agendaDiagnostico';
import { supabaseConfigurado } from '../../lib/supabase';
import Consentimiento, { CONSENTIMIENTO_INICIAL } from './Consentimiento';
import { Campo, entrada } from '../academia/ModalAgendar';
import RootLines from '../ui/RootLines';
import { classes } from '../ui/Button';
import { ArrowRight, Check } from '../ui/Icons';
import { AparecerImagen, Elemento, Grupo } from '../ui/Aparecer';
import foto from '../../assets/juan-sebastian-quiceno-agendar.jpg';

const locale = (lang) => (lang === 'en' ? 'en-US' : 'es-CO');

function horaTexto(h, lang) {
  const [hh, mm] = h.split(':').map(Number);
  return new Intl.DateTimeFormat(locale(lang), { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, hh, mm));
}

// Mismo estilo de botones de opción que la agenda de la Academia
const chip = (on) =>
  'min-h-12 cursor-pointer rounded-xl px-2 text-sm transition-colors ' +
  (on ? 'border-[1.5px] border-ink bg-ink font-semibold text-white' : 'border border-[#B8CFC0] bg-white font-medium text-ink hover:border-ink');

const correoValido = (c) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.trim());

// modo «sesion»: reservar la videollamada de 30 a 45 min · modo «pregunta»: dejar una duda y un asesor contacta en 20–30 min
function Formulario({ modoInicial = 'sesion', temaInicial = TEMAS[0] }) {
  const { t, lang } = useI18n();
  const { registrarAgenda } = useLeads();
  const id = useId();
  const [params] = useSearchParams();
  const [modo, setModo] = useState(modoInicial);
  const esPregunta = modo === 'pregunta';
  const [pregunta, setPregunta] = useState('');
  const [tema, setTema] = useState(temaInicial);
  const [dia, setDia] = useState(() => proximoDiaHabil());
  const [loteId, setLoteId] = useState(LOTES[0].id);
  const [sacos, setSacos] = useState(1);
  const [entrega, setEntrega] = useState('nose');
  // true cuando el pedido llega armado desde «Tu pedido»: se muestra como resumen fijo con opción de cambiarlo
  const [pedidoFijo, setPedidoFijo] = useState(false);
  const lote = lotePorId(loteId) || LOTES[0];
  const cambiarSacos = (v) => setSacos(Math.min(Math.max(1, v), lote.sacos));

  // ?tema=cafe&lote=<id>&sacos=&entrega=#agendar-sesion: llega desde «Tu pedido» (/cafe-verde o la portada)
  // ?modo=pregunta[&tema=formacion]#agendar-sesion: llega desde «¿Tienes dudas?» (portada y landing del curso)
  useEffect(() => {
    if (params.get('modo') === 'pregunta') {
      setModo('pregunta');
      setCanal('llamada');
    }
    const tm = params.get('tema');
    if (tm && tm !== 'cafe' && TEMAS.includes(tm)) setTema(tm);
  }, [params]);

  useEffect(() => {
    if (params.get('tema') !== 'cafe') return;
    setTema('cafe');
    const l = lotePorId(params.get('lote'));
    if (l) {
      setLoteId(l.id);
      // Sacos y entrega llegan desde «Tu pedido»
      const n = Math.round(Number(params.get('sacos')));
      setSacos(n >= 1 ? Math.min(n, l.sacos) : 1);
      setPedidoFijo(n >= 1);
    }
    if (ENTREGAS.includes(params.get('entrega'))) setEntrega(params.get('entrega'));
  }, [params]);
  const [hora, setHora] = useState(1);
  // whatsapp | llamada: cómo quiere que lo contacte soporte. Para una pregunta se sugiere la llamada (más personal)
  const [canal, setCanal] = useState(modoInicial === 'pregunta' ? 'llamada' : 'whatsapp');
  const [nombre, setNombre] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [correo, setCorreo] = useState('');
  const [errores, setErrores] = useState({});
  const [consentimiento, setConsentimiento] = useState(CONSENTIMIENTO_INICIAL);
  const [estado, setEstado] = useState('editando'); // editando | enviando | error | listo
  const [confirmacion, setConfirmacion] = useState(null);

  const fmtDia = (d, opts) => new Intl.DateTimeFormat(locale(lang), opts).format(d);
  const resumen = `${fmtDia(dia, { weekday: 'long', day: 'numeric', month: 'long' })} · ${horaTexto(HORAS_SESION[hora], lang)}`;
  const cambiarModo = (m) => {
    if (m === modo) return;
    setModo(m);
    setErrores({});
    if (m === 'pregunta') setCanal('llamada');
  };
  // Promesa que se muestra antes de enviar la pregunta (en horario: 20–30 min; fuera: el siguiente día hábil)
  const promesaPregunta = () =>
    enHorarioDeAtencion(new Date())
      ? t(`agenda.pregunta.promesa.${canal}`)
      : t(`agenda.pregunta.promesaFuera.${canal}`, { dia: fmtDia(proximoDiaHabil(new Date()), { weekday: 'long', day: 'numeric', month: 'long' }) });

  const enviar = async (e) => {
    e.preventDefault();
    const err = {};
    if (esPregunta && pregunta.trim().length < 3) err.pregunta = t('agenda.err.pregunta');
    if (!nombre.trim()) err.nombre = t('agenda.err.nombre');
    if (whatsapp.replace(/\D/g, '').length < 9) err.whatsapp = t('agenda.err.whatsapp');
    if (!correoValido(correo)) err.correo = t('agenda.err.correo');
    if (!consentimiento.terminos) err.terminos = true;
    setErrores(err);
    if (Object.keys(err).length) {
      document.getElementById(`${id}-${Object.keys(err)[0]}`)?.focus();
      return;
    }
    setEstado('enviando');
    const ahora = new Date();
    const enHorario = enHorarioDeAtencion(ahora);
    // Fuera de horario la promesa es el siguiente día hábil a primera hora (+ el mismo plazo)
    const base = enHorario ? ahora : instanteBogota(proximoDiaHabil(ahora), `${ATENCION.desde}:00`);
    const contactarAntes = new Date(base.getTime() + (esPregunta ? MINUTOS_PREGUNTA : MINUTOS_RESPUESTA) * 60 * 1000);
    // Una pregunta no tiene sesión: su «cita» es el momento en que prometimos contactarlo
    const cita = esPregunta ? contactarAntes : instanteBogota(dia, HORAS_SESION[hora]);
    const temaFinal = esPregunta && tema === 'cafe' ? temaInicial : tema;
    const cafe = !esPregunta && tema === 'cafe' ? { lote, sacos, entrega } : null;
    const datos = { nombre, whatsapp, correo, tema: temaFinal, canal, cita, contactarAntes, lang, cafe, pregunta: esPregunta ? pregunta : null, consentimiento };
    try {
      await guardarAgendaDiagnostico(datos);
    } catch {
      setEstado('error');
      return;
    }
    // Con Supabase la reserva llega al tablero del panel desde la base de datos; sin Supabase (demo) se registra aquí
    if (!supabaseConfigurado) registrarAgenda(datos);
    setConfirmacion({ nombre: nombre.trim().split(' ')[0], correo: correo.trim(), canal, resumen, pregunta: esPregunta, enHorario, cafe: cafe && t('agenda.cafe.listo', { sacos: cafe.sacos, lote: cafe.lote.nombre, entrega: t(`cafe.entregas.${entrega}.t`) }), diaContacto: fmtDia(proximoDiaHabil(ahora), { weekday: 'long', day: 'numeric', month: 'long' }) });
    setEstado('listo');
  };

  if (estado === 'listo' && confirmacion) {
    const c = confirmacion;
    return (
      <div role="status" className="flex flex-col items-start gap-4 py-2">
        <span className="grid size-14 place-items-center rounded-full bg-gold/25 text-ink">
          <Check size={26} />
        </span>
        <h3 className="m-0 font-serif text-[26px] leading-[1.15] font-semibold">{t(c.pregunta ? 'agenda.pregunta.listoT' : 'agenda.listoT', { nombre: c.nombre })}</h3>
        {!c.pregunta && (
          <p className="m-0 flex items-center gap-2 text-[15px] font-semibold text-ink first-letter:uppercase">
            <CalendarCheck size={18} className="flex-none text-clay" aria-hidden="true" />
            <span className="first-letter:uppercase">{t('agenda.listoCuando', { resumen: c.resumen })}</span>
          </p>
        )}
        {c.cafe && (
          <p className="m-0 flex items-center gap-2 text-[15px] text-ink">
            <Bean size={18} className="flex-none text-clay" aria-hidden="true" />
            {c.cafe}
          </p>
        )}
        <p className="m-0 flex gap-2.5 rounded-2xl bg-mist p-4 text-[15px] leading-[1.55] text-ink">
          {c.canal === 'llamada' ? <Phone size={20} className="mt-0.5 flex-none text-clay" aria-hidden="true" /> : <MessageCircle size={20} className="mt-0.5 flex-none text-clay" aria-hidden="true" />}
          <span>
            {c.pregunta
              ? c.enHorario
                ? t(`agenda.pregunta.listoPromesa.${c.canal}`)
                : t(`agenda.pregunta.listoFuera.${c.canal}`, { dia: c.diaContacto })
              : c.enHorario
                ? t(`agenda.listoPromesa.${c.canal}`, { correo: c.correo })
                : t(`agenda.listoFuera.${c.canal}`, { correo: c.correo, dia: c.diaContacto })}
          </span>
        </p>
        <button
          type="button"
          onClick={() => {
            setEstado('editando');
            setConfirmacion(null);
          }}
          className="inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 text-[15px] font-semibold text-ink underline"
        >
          {t(c.pregunta ? 'agenda.pregunta.otra' : 'agenda.otra')}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      {/* Dos caminos en el mismo formulario: reservar la sesión o dejar una pregunta */}
      <div role="group" aria-label={t('agenda.modos.label')} className="grid grid-cols-2 gap-1 rounded-2xl bg-mist p-1">
        {[
          ['sesion', CalendarCheck],
          ['pregunta', MessageCircleQuestion],
        ].map(([m, Icono]) => (
          <button
            key={m}
            type="button"
            aria-pressed={modo === m}
            onClick={() => cambiarModo(m)}
            className={
              'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border-0 px-2 text-[13.5px] font-semibold transition-colors ' +
              (modo === m ? 'bg-white text-ink shadow-[0_2px_8px_rgba(18,54,56,.12)]' : 'bg-transparent text-muted hover:text-ink')
            }
          >
            <Icono size={16} aria-hidden="true" className={modo === m ? 'text-clay' : ''} />
            {t(`agenda.modos.${m}`)}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="m-0 font-serif text-[24px] leading-[1.15] font-semibold">{t(esPregunta ? 'agenda.pregunta.titulo' : 'agenda.formTitulo')}</h3>
        <p className="m-0 flex items-center gap-1.5 text-sm text-muted">
          {esPregunta ? <Headset size={15} aria-hidden="true" /> : <Clock size={15} aria-hidden="true" />}
          {t(esPregunta ? 'agenda.pregunta.sub' : 'agenda.formSub')}
        </p>
      </div>

      {esPregunta && (
        <Campo id={`${id}-pregunta`} label={t('agenda.pregunta.label')} error={errores.pregunta} className="">
          <textarea
            id={`${id}-pregunta`}
            rows={4}
            maxLength={1000}
            value={pregunta}
            onChange={(e) => setPregunta(e.target.value)}
            placeholder={t('agenda.pregunta.ph')}
            aria-invalid={!!errores.pregunta}
            aria-describedby={errores.pregunta ? `${id}-pregunta-e` : undefined}
            className={entrada(errores.pregunta) + ' !h-auto min-h-[112px] resize-y py-3 leading-[1.5]'}
          />
        </Campo>
      )}

      {!esPregunta && (
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="pb-2 text-sm font-semibold">{t('agenda.tema')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {TEMAS.map((x) =>
            x === 'cafe' ? (
              <button key={x} type="button" aria-pressed={tema === x} onClick={() => setTema(x)} className={chip(tema === x) + ' col-span-2 inline-flex items-center gap-2 text-left leading-[1.25] sm:px-3'}>
                <Bean size={17} aria-hidden="true" className={tema === x ? 'text-gold' : 'text-clay'} />
                {t('agenda.cafe.tema')}
              </button>
            ) : (
              <button key={x} type="button" aria-pressed={tema === x} onClick={() => setTema(x)} className={chip(tema === x) + ' text-left leading-[1.25] sm:px-3'}>
                {getArea(x, lang).nombre}
              </button>
            ),
          )}
        </div>
      </fieldset>
      )}

      {/* Compra de café verde: el lote y los sacos van en la misma cita, no en un formulario aparte */}
      <MotionConfig reducedMotion="user">
        <AnimatePresence initial={false}>
          {!esPregunta && tema === 'cafe' && (
            <motion.div
              key="cafe"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="-mt-1 overflow-hidden"
            >
              {pedidoFijo ? (
                <div className="flex flex-col gap-3 rounded-2xl border border-line bg-mist p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[11px] font-bold tracking-[0.12em] text-clay uppercase">{t('agenda.cafe.tuPedido')}</span>
                    <button type="button" onClick={() => setPedidoFijo(false)} className="min-h-8 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-ink underline">
                      {t('agenda.cafe.cambiar')}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="font-serif text-[19px] leading-[1.2] font-semibold">{lote.nombre}</span>
                      <span className="text-[13px] text-muted">
                        {t('agenda.cafe.resumen', { sacos, entrega: t(`cafe.entregas.${entrega}.t`) })}
                      </span>
                    </div>
                    <span className="font-serif text-[22px] font-semibold">{usd(sacos * lote.precioSaco, lang)}</span>
                  </div>
                  <p className="m-0 border-t border-line pt-3 text-[13px] leading-[1.5] text-muted">{t('agenda.cafe.notaReserva')}</p>
                </div>
              ) : (
              <div className="flex flex-col gap-3 rounded-2xl bg-mist p-4">
                <div className="flex flex-wrap gap-3">
                  <Campo id={`${id}-lote`} label={t('agenda.cafe.lote')} className="flex-[2_1_220px]">
                    <select
                      id={`${id}-lote`}
                      value={lote.id}
                      onChange={(e) => {
                        setLoteId(e.target.value);
                        setSacos(1);
                      }}
                      className={entrada(false) + ' cursor-pointer'}
                    >
                      {LOTES.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.nombre} · {usd(l.precioLb, lang)}/lb
                        </option>
                      ))}
                    </select>
                  </Campo>
                  <Campo id={`${id}-sacos`} label={t('agenda.cafe.sacos')} className="flex-[1_1_140px]">
                    <div className="flex items-stretch gap-1.5">
                      <button type="button" aria-label={t('agenda.cafe.menos')} onClick={() => cambiarSacos(sacos - 1)} disabled={sacos <= 1} className="grid size-12 flex-none cursor-pointer place-items-center rounded-xl border border-[#B8CFC0] bg-white text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40">
                        <Minus size={16} />
                      </button>
                      <input
                        id={`${id}-sacos`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={lote.sacos}
                        value={sacos}
                        onChange={(e) => cambiarSacos(Math.round(Number(e.target.value)) || 1)}
                        aria-describedby={`${id}-sacos-h`}
                        className={entrada(false) + ' text-center'}
                      />
                      <button type="button" aria-label={t('agenda.cafe.mas')} onClick={() => cambiarSacos(sacos + 1)} disabled={sacos >= lote.sacos} className="grid size-12 flex-none cursor-pointer place-items-center rounded-xl border border-[#B8CFC0] bg-white text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40">
                        <Plus size={16} />
                      </button>
                    </div>
                    <span id={`${id}-sacos-h`} className="text-[12.5px] text-muted">
                      {t('agenda.cafe.disponibles', { n: lote.sacos })}
                    </span>
                  </Campo>
                </div>
                <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                  <legend className="pb-2 text-sm font-semibold">{t('agenda.cafe.entrega')}</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {ENTREGAS.map((x) => (
                      <button key={x} type="button" aria-pressed={entrega === x} onClick={() => setEntrega(x)} className={chip(entrega === x) + ' min-h-11 text-[13px] leading-[1.25]'}>
                        {t(`cafe.entregas.${x}.t`)}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="text-sm text-muted">{t('agenda.cafe.estimado')}</span>
                  <motion.span key={`${lote.id}-${sacos}`} initial={{ opacity: 0.35, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="font-serif text-[22px] font-semibold">
                    {usd(sacos * lote.precioSaco, lang)}
                  </motion.span>
                </div>
                <p className="m-0 text-[13px] leading-[1.5] text-muted">
                  {t('agenda.cafe.nota')}{' '}
                  <Link to={RUTA_CAFE_VERDE} className="font-semibold text-ink">
                    {t('agenda.cafe.verLotes')}
                  </Link>
                </p>
              </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>

      {/* Calendario completo + horas del día elegido (al lado en pantallas anchas, debajo en celular) */}
      {!esPregunta && (
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="pb-2 text-sm font-semibold">{t('agenda.cuando')}</legend>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
          <CalendarioAgenda valor={dia} onCambio={setDia} lang={lang} textos={t('agenda.calendario')} />
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-ink first-letter:uppercase" aria-live="polite">
              {fmtDia(dia, { weekday: 'long', day: 'numeric', month: 'short' })}
            </span>
            <div role="group" aria-label={t('agenda.hora')} className="grid grid-cols-3 gap-2 sm:grid-cols-1">
              {HORAS_SESION.map((h, i) => (
                <button key={h} type="button" aria-pressed={hora === i} onClick={() => setHora(i)} className={chip(hora === i) + ' sm:min-h-11'}>
                  {horaTexto(h, lang)}
                </button>
              ))}
            </div>
            <span className="text-[12px] text-muted">{t('agenda.zona')}</span>
          </div>
        </div>
      </fieldset>
      )}

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="pb-2 text-sm font-semibold">{t('agenda.canal')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            ['whatsapp', MessageCircle],
            ['llamada', Phone],
          ].map(([x, Icono]) => (
            <button key={x} type="button" aria-pressed={canal === x} onClick={() => setCanal(x)} className={chip(canal === x) + ' inline-flex items-center justify-center gap-2'}>
              <Icono size={17} aria-hidden="true" />
              {t(`agenda.canales.${x}`)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <Campo id={`${id}-nombre`} label={t('agenda.nombre')} error={errores.nombre}>
          <input id={`${id}-nombre`} type="text" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={t('agenda.nombrePh')} aria-invalid={!!errores.nombre} aria-describedby={errores.nombre ? `${id}-nombre-e` : undefined} className={entrada(errores.nombre)} />
        </Campo>
        <Campo id={`${id}-whatsapp`} label={t(canal === 'llamada' ? 'agenda.telefono' : 'agenda.whatsapp')} error={errores.whatsapp}>
          <input id={`${id}-whatsapp`} type="tel" autoComplete="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder={t('agenda.whatsappPh')} aria-invalid={!!errores.whatsapp} aria-describedby={errores.whatsapp ? `${id}-whatsapp-e` : undefined} className={entrada(errores.whatsapp)} />
        </Campo>
        <Campo id={`${id}-correo`} label={t('agenda.correo')} error={errores.correo} className="flex-[1_1_100%]">
          <input id={`${id}-correo`} type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder={t('agenda.correoPh')} aria-invalid={!!errores.correo} aria-describedby={errores.correo ? `${id}-correo-e` : `${id}-correo-ayuda`} className={entrada(errores.correo)} />
          {!errores.correo && (
            <span id={`${id}-correo-ayuda`} className="text-[13px] text-muted">
              {t(esPregunta ? 'agenda.pregunta.correoAyuda' : 'agenda.correoAyuda')}
            </span>
          )}
        </Campo>
      </div>

      <Consentimiento id={id} valor={consentimiento} onChange={setConsentimiento} error={!!errores.terminos} />

      {esPregunta && (
        <p className="m-0 flex gap-2.5 rounded-2xl bg-mist p-4 text-[14px] leading-[1.5] text-ink">
          {canal === 'llamada' ? <Phone size={18} className="mt-0.5 flex-none text-clay" aria-hidden="true" /> : <MessageCircle size={18} className="mt-0.5 flex-none text-clay" aria-hidden="true" />}
          <span>{promesaPregunta()}</span>
        </p>
      )}

      {estado === 'error' && (
        <p role="alert" className="m-0 rounded-xl border border-[#B3261E]/30 bg-[#FFF7F6] p-3.5 text-sm text-[#8C1D18]">
          {t('agenda.err.envio')}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <button type="submit" disabled={estado === 'enviando'} aria-busy={estado === 'enviando'} className={classes({ variant: 'gold', size: 'xl', lift: estado !== 'enviando', className: 'w-full' })}>
          {estado === 'enviando' ? <LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> : null}
          {estado === 'enviando' ? t(esPregunta ? 'agenda.pregunta.enviando' : 'agenda.enviando') : t(esPregunta ? 'agenda.pregunta.enviar' : 'agenda.confirmar')}
          {estado !== 'enviando' && <ArrowRight />}
        </button>
        {!esPregunta && <p className="m-0 text-center text-[13px] text-muted first-letter:uppercase">{resumen}</p>}
      </div>
    </form>
  );
}

// Foto del asesor, en el estilo del proyecto
function Retrato() {
  const { t } = useI18n();
  return (
    <div className="relative mx-auto mt-2 w-full max-w-[360px] lg:mx-0">
      <div className="absolute -top-4 -left-4 size-[200px] rounded-[0_120px_0_120px] bg-ink-2" aria-hidden="true" />
      <div className="relative overflow-hidden rounded-[32px_96px_32px_6px] border-2 border-gold/40 shadow-[0_30px_60px_rgba(0,0,0,.35)]">
        <img src={foto} alt={t('agenda.fotoAlt')} className="block aspect-[4/5] w-full object-cover object-top" loading="lazy" />
      </div>
    </div>
  );
}

/**
 * Sección "Agenda una sesión" que va sobre el pie de todas las páginas públicas.
 * variante «curso» (landing del curso): textos de "¿Tienes dudas antes de inscribirte?" y el formulario abre en «Tengo una pregunta».
 */
export default function AgendaDiagnostico({ variante = 'general' }) {
  const { t, lang } = useI18n();
  const curso = variante === 'curso';
  const k = (clave) => t(curso ? `agenda.curso.${clave}` : `agenda.${clave}`);
  const h = (n) => new Intl.DateTimeFormat(locale(lang), { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, n));
  return (
    <section id="agendar-sesion" aria-labelledby="agenda-titulo" className="relative overflow-clip bg-ink text-white">
      <RootLines variant="hero" opacity={0.14} className="-bottom-24 -left-24 hidden md:block" />
      <div className="relative mx-auto grid max-w-[1240px] items-start gap-12 px-[22px] py-16 md:px-10 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        <Grupo className="flex min-w-0 flex-col gap-6">
          <Elemento as="span" className="inline-flex items-center gap-2 self-start rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.12em] text-gold uppercase">
            {curso ? <MessageCircleQuestion size={14} aria-hidden="true" /> : <Video size={14} aria-hidden="true" />}
            {k('badge')}
          </Elemento>
          <Elemento as="h2" id="agenda-titulo" className="m-0 font-serif text-[32px] leading-[1.1] font-semibold text-balance md:text-[44px]">
            {k('titulo')}
          </Elemento>
          <Elemento as="p" className="m-0 max-w-[560px] text-base leading-[1.6] text-pale md:text-[17px]">{k('lead')}</Elemento>
          <Elemento as="ul" className="m-0 flex list-none flex-col gap-3.5 p-0">
            {k('puntos').map((p) => (
              <li key={p.b} className="flex gap-3 text-[15px] leading-[1.5] text-pale">
                <span className="mt-0.5 grid size-6 flex-none place-items-center rounded-full bg-gold text-ink">
                  <Check size={14} />
                </span>
                <span>
                  <strong className="text-gold">{p.b}</strong>
                  {p.t}
                </span>
              </li>
            ))}
          </Elemento>
          <Elemento as="p" className="m-0 text-[13px] text-sage">{t('agenda.horario', { desde: h(ATENCION.desde), hasta: h(ATENCION.hasta) })}</Elemento>
          <Elemento className="hidden lg:block">
            <Retrato />
          </Elemento>
        </Grupo>
        <AparecerImagen retraso={0.15} className="rounded-[28px_28px_28px_6px] bg-white p-5 text-ink shadow-[0_30px_70px_rgba(0,0,0,.35)] md:p-8 lg:sticky lg:top-6">
          <Formulario modoInicial={curso ? 'pregunta' : 'sesion'} temaInicial={curso ? 'formacion' : TEMAS[0]} />
        </AparecerImagen>
      </div>
    </section>
  );
}
