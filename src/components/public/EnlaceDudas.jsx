import { Link } from 'react-router-dom';
import { Headset } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';

// «¿Tienes dudas antes de inscribirte?»: baja a la agenda de la misma página con el modo «Tengo una pregunta»
// (?modo=pregunta&tema=formacion#agendar-sesion). Va en la portada (bloque del curso) y en la landing del curso.
// tono: 'oscuro' (sobre fondos ink/clay) o 'claro' (sobre fondo blanco).
export default function EnlaceDudas({ tono = 'oscuro', className = '' }) {
  const { t } = useI18n();
  const d = t('agenda.dudas');
  const oscuro = tono === 'oscuro';
  return (
    <Link
      to={{ search: '?modo=pregunta&tema=formacion', hash: '#agendar-sesion' }}
      className={
        'group inline-flex items-center gap-3 rounded-2xl px-1 py-1 no-underline transition-colors ' +
        (oscuro ? 'text-white hover:text-gold' : 'text-ink hover:text-clay') +
        ' ' +
        className
      }
    >
      <span className={'grid size-10 flex-none place-items-center rounded-full ' + (oscuro ? 'bg-white/10 text-gold' : 'bg-mist-3 text-clay')}>
        <Headset size={19} aria-hidden="true" />
      </span>
      <span className="flex flex-col text-left leading-[1.3]">
        <span className="text-[14.5px] font-semibold underline decoration-1 underline-offset-[3px] group-hover:decoration-2">{d.t}</span>
        <span className={'text-[12.5px] ' + (oscuro ? 'text-pale/80' : 'text-muted')}>{d.d}</span>
      </span>
    </Link>
  );
}
