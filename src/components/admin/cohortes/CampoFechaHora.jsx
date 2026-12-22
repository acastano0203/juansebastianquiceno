import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { useI18n } from '../../../i18n/LanguageContext';
import { bloquesHoras, textoHora, utcALocal } from '../../../lib/cohortes';
import { ymdDe } from '../../../config/agenda';
import CalendarioAgenda from '../../public/CalendarioAgenda';
import { entrada } from '../../academia/ModalAgendar';
import { Button } from '../../ui/Button';

const aDia = (ymd) => {
  if (!ymd) return null;
  const [a, m, d] = ymd.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
};

/**
 * Fecha y hora de la sesión: un botón con lo elegido que despliega el calendario del mes y las horas cada 30 minutos
 * (o una hora exacta). valor y onCambio usan 'AAAA-MM-DDTHH:MM' en `zona`; '' mientras falte el día o la hora.
 * horaSugerida: 'HH:MM' que sale ya marcada (la de la sesión anterior).
 */
export default function CampoFechaHora({ id, label, valor, onCambio, zona, horaSugerida = '', error }) {
  const { t, lang } = useI18n();
  const x = t('coh.fechaHora');
  const [dia, setDia] = useState(valor.slice(0, 10));
  const [hora, setHora] = useState(valor.slice(11, 16) || horaSugerida);
  const [abierto, setAbierto] = useState(false);
  const boton = useRef(null);
  const panel = useRef(null);
  const lista = useRef(null);

  const ahora = utcALocal(new Date().toISOString(), zona);
  const hoy = ahora.slice(0, 10);
  // Al editar una sesión que ya pasó, su día sigue a la vista
  const [desde] = useState(() => aDia(valor && valor.slice(0, 10) < hoy ? valor.slice(0, 10) : hoy));
  const [hasta] = useState(() => new Date(desde.getFullYear() + 2, desde.getMonth(), desde.getDate(), 12));

  useEffect(() => {
    if (!abierto) return;
    panel.current?.scrollIntoView({ block: 'nearest' });
    // La lista de horas arranca en la elegida (o en las 8:00 a. m.), sin mover la ventana
    const h = lista.current?.querySelector(`[data-hora="${hora}"]`) ?? lista.current?.querySelector('[data-hora="08:00"]');
    if (h) lista.current.scrollTop = h.offsetTop - 40;
  }, [abierto]); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiar = (d, h) => {
    setDia(d);
    setHora(h);
    onCambio(d && h ? `${d}T${h}` : '');
  };
  const cerrar = () => {
    setAbierto(false);
    boton.current?.focus();
  };

  const fecha = dia && new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(aDia(dia));
  const texto = !dia ? x.elegir : `${fecha} · ${hora ? textoHora(hora, lang) : x.faltaHora}`;

  return (
    <>
      <button
        ref={boton}
        id={id}
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-controls={`${id}-panel`}
        aria-label={`${label}: ${texto}`}
        aria-describedby={error ? `${id}-e` : undefined}
        className={entrada(error) + ' flex h-auto min-h-12 cursor-pointer items-center gap-2.5 py-2 text-left'}
      >
        <CalendarDays size={18} className="flex-none text-clay" aria-hidden="true" />
        <span className={'min-w-0 flex-1 first-letter:uppercase ' + (dia ? 'font-medium' : 'text-muted')}>{texto}</span>
        <ChevronDown size={18} className={'flex-none transition-transform ' + (abierto ? 'rotate-180' : '')} aria-hidden="true" />
      </button>

      {abierto && (
        <div
          ref={panel}
          id={`${id}-panel`}
          role="group"
          aria-label={label}
          onKeyDown={(e) => {
            // Escape cierra solo este panel, no la ventana con lo que ya se escribió
            if (e.key !== 'Escape') return;
            e.preventDefault();
            e.stopPropagation();
            cerrar();
          }}
          className="flex flex-col gap-3 rounded-[20px] bg-mist p-2.5"
        >
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_178px]">
            <CalendarioAgenda
              valor={aDia(dia)}
              onCambio={(d) => cambiar(ymdDe(d), hora)}
              lang={lang}
              textos={x.calendario}
              rango={{ hoy: aDia(hoy), desde, hasta }}
            />
            <div className="relative h-60 rounded-[20px] border border-line bg-white sm:h-auto">
              <div ref={lista} className="absolute inset-0 flex flex-col gap-1 overflow-y-auto rounded-[20px] px-3 pb-3">
                {bloquesHoras().map((b) => (
                  <div key={b.id} role="group" aria-label={x.bloques[b.id]} className="flex flex-col gap-0.5">
                    <span className="sticky top-0 z-1 bg-white pt-3 pb-1 text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">{x.bloques[b.id]}</span>
                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-2">
                      {b.horas.map((h) => (
                        <button
                          key={h}
                          type="button"
                          data-hora={h}
                          disabled={dia === hoy && h <= ahora.slice(11)}
                          aria-pressed={h === hora}
                          aria-label={textoHora(h, lang)}
                          onClick={() => {
                            cambiar(dia, h);
                            if (dia) cerrar();
                          }}
                          className={
                            'min-h-10 cursor-pointer rounded-lg border-0 px-1 text-[14px] font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:bg-transparent disabled:font-normal disabled:text-[#A9B9B6] ' +
                            (h === hora ? 'bg-ink text-white' : 'bg-mist text-ink hover:bg-sage/70')
                          }
                        >
                          {/* El bloque ya dice si es mañana, tarde o noche */}
                          {`${Number(h.slice(0, 2)) % 12 || 12}:${h.slice(3)}`}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
            <label className="flex items-center gap-2 text-sm text-muted">
              {x.otraHora}
              <input type="time" value={hora} onChange={(e) => cambiar(dia, e.target.value)} className="h-10 rounded-lg border border-[#B8CFC0] bg-white px-2.5 text-[14px] text-ink" />
            </label>
            <Button variant="ink" size="md" onClick={cerrar}>
              {x.listo}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
