import { useOutletContext } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { Calendar03Icon, SquareLock02Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { ButtonLink } from '../ui/Button';
import { MESES_INCLUIDOS, estadoHerramientas } from '../../lib/herramientas';

const fechaLarga = (d, lang) => new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);

// Puerta de las herramientas del aula: con acceso muestra la herramienta (y un aviso las últimas 2 semanas);
// vencido, una pantalla para renovar. El curso y los apuntes no dependen de esto.
export default function AccesoHerramientas({ children }) {
  const { t, lang } = useI18n();
  const { alumno } = useOutletContext();
  const e = estadoHerramientas(alumno);
  const h = t('aula.herramientas');

  if (!e.acceso) {
    return (
      <div className="mx-auto flex max-w-[620px] flex-col items-start gap-5 rounded-[28px_28px_28px_6px] bg-white p-7 md:p-10">
        <span className="grid size-14 place-items-center rounded-full bg-mist text-clay">
          <HugeiconsIcon icon={SquareLock02Icon} size={26} aria-hidden="true" />
        </span>
        <h1 className="m-0 font-serif text-[28px] leading-[1.15] font-semibold md:text-[34px]">{h.vencidoT}</h1>
        <p className="m-0 text-[15px] leading-[1.6] text-muted">{t('aula.herramientas.vencidoD', { meses: MESES_INCLUIDOS, fecha: fechaLarga(e.hasta, lang) })}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink to="/#agendar-sesion" variant="gold" size="lg" lift>
            <HugeiconsIcon icon={Calendar03Icon} size={18} aria-hidden="true" />
            {h.renovar}
          </ButtonLink>
          <ButtonLink to="/aula" variant="outline-ink" size="lg">
            {h.volver}
          </ButtonLink>
        </div>
        <p className="m-0 text-[13px] text-muted">{h.renovarNota}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {e.dias != null && e.dias <= 14 && (
        <p role="status" className="m-0 flex items-center gap-2 rounded-2xl bg-clay-bg px-4 py-3 text-sm text-clay-ink">
          <HugeiconsIcon icon={Calendar03Icon} size={18} aria-hidden="true" />
          {t('aula.herramientas.porVencer', { fecha: fechaLarga(e.hasta, lang) })}
        </p>
      )}
      {children}
    </div>
  );
}

export { fechaLarga };
