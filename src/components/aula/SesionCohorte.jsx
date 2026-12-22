import { HugeiconsIcon } from '@hugeicons/react';
import { CalendarAdd01Icon, Clock01Icon, Location01Icon, Video01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { ciudadZona, enlaceGoogleCalendar, estadoSesion, nombreZona, textoSesion } from '../../lib/cohortes';

const zonaNavegador = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Fecha y hora de la sesión en la hora del estudiante y, si vive en otra zona, también en la de la cohorte. */
export function useHorario() {
  const { t, lang } = useI18n();
  return (s, cohorte) => {
    const local = textoSesion(s, lang);
    const zona = zonaNavegador();
    const otra = zona && nombreZona(zona, lang, new Date(s.inicia_en)) !== nombreZona(cohorte.zona_horaria, lang, new Date(s.inicia_en));
    return {
      ...local,
      zona: zona ? nombreZona(zona, lang, new Date(s.inicia_en)) : '',
      enCohorte: otra ? t('aula.cohortes.enZona', { horas: textoSesion(s, lang, cohorte.zona_horaria).horas, ciudad: ciudadZona(cohorte.zona_horaria) }) : '',
    };
  };
}

/** «Hoy», «Mañana», «En 5 días» o «En curso ahora». */
export function cuandoEs(s, t, ahora = new Date()) {
  if (estadoSesion(s, ahora) === 'en_curso') return t('aula.cohortes.ahora');
  const dia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((dia(new Date(s.inicia_en)) - dia(ahora)) / 86400000);
  if (dias <= 0) return t('aula.cohortes.hoy');
  if (dias === 1) return t('aula.cohortes.manana');
  return t('aula.cohortes.enDias', { n: dias });
}

/** Dónde es la sesión: dirección (presencial) o botón para entrar (en vivo). */
export function LugarSesion({ s, oscuro = false }) {
  const { t } = useI18n();
  const x = t('aula.cohortes');
  const tono = oscuro ? 'text-pale' : 'text-muted';
  if (s.modalidad === 'presencial') {
    return (
      <span className={'inline-flex items-start gap-1.5 text-[14px] ' + tono}>
        <HugeiconsIcon icon={Location01Icon} size={17} className="mt-px flex-none" aria-hidden="true" />
        <span className="min-w-0 break-words">
          <strong className={oscuro ? 'text-white' : 'text-ink'}>{x.presencial}</strong>
          {s.lugar && ` · ${s.lugar}`}
        </span>
      </span>
    );
  }
  return (
    <span className={'inline-flex items-start gap-1.5 text-[14px] ' + tono}>
      <HugeiconsIcon icon={Video01Icon} size={17} className="mt-px flex-none" aria-hidden="true" />
      <span>
        <strong className={oscuro ? 'text-white' : 'text-ink'}>{x.enVivo}</strong>
        {!s.enlace && ` · ${x.enlacePronto}`}
      </span>
    </span>
  );
}

/** Fila de una sesión dentro de la cohorte (temario de sesiones). */
export default function SesionCohorte({ s, numero, cohorte }) {
  const { t } = useI18n();
  const x = t('aula.cohortes');
  const horario = useHorario()(s, cohorte);
  const estado = estadoSesion(s);
  const pasada = estado === 'pasada';

  return (
    <li className={'flex flex-col gap-3 border-b border-line-2 px-5 py-4 last:border-0 sm:flex-row sm:items-start sm:justify-between md:px-6 ' + (pasada ? 'opacity-60' : '')}>
      <div className="flex min-w-0 gap-4">
        <span className={'flex size-11 flex-none items-center justify-center rounded-[0_16px_0_16px] font-serif text-[17px] font-semibold ' + (pasada ? 'bg-mist-3 text-muted' : 'bg-ink text-gold')}>
          {numero}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-[16px]">{s.tema}</strong>
            {estado === 'en_curso' && <span className="rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-bold text-ink">{x.ahora}</span>}
            {pasada && <span className="rounded-full bg-mist-3 px-2.5 py-0.5 text-[11px] font-semibold text-muted">{x.realizada}</span>}
          </div>
          <span className="inline-flex items-start gap-1.5 text-[14px]">
            <HugeiconsIcon icon={Clock01Icon} size={17} className="mt-px flex-none text-muted" aria-hidden="true" />
            <span>
              <span className="first-letter:uppercase">{horario.fecha}</span> · {horario.horas}
              {horario.enCohorte && <span className="block text-[12.5px] text-muted">{horario.enCohorte}</span>}
            </span>
          </span>
          <LugarSesion s={s} />
          {s.descripcion && <p className="m-0 text-[13.5px] leading-[1.55] text-muted">{s.descripcion}</p>}
        </div>
      </div>
      {!pasada && (
        <div className="flex flex-none flex-wrap gap-2 sm:flex-col sm:items-end">
          {s.modalidad === 'en_vivo' && s.enlace && (
            <a
              href={s.enlace}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white no-underline hover:bg-ink-2"
            >
              <HugeiconsIcon icon={Video01Icon} size={16} aria-hidden="true" />
              {x.entrar}
            </a>
          )}
          <a
            href={enlaceGoogleCalendar(s, cohorte)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-line bg-white px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
          >
            <HugeiconsIcon icon={CalendarAdd01Icon} size={16} aria-hidden="true" />
            {x.agregarCalendario}
          </a>
        </div>
      )}
    </li>
  );
}
