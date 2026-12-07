import { useI18n } from '../../i18n/LanguageContext';
import { RESPONSABLE, RUTA_PRIVACIDAD, RUTA_TERMINOS } from '../../config/legal';

// Casillas de consentimiento de los formularios que recogen datos:
//  · terminos (obligatoria): Política de Privacidad + Términos + autorización de tratamiento (Ley 1581 de 2012)
//  · sms (opcional, sin marcar): WhatsApp y SMS, con frecuencia, tarifas, STOP y HELP (requisito de las operadoras)
// Los enlaces abren en otra pestaña para no perder lo escrito en el formulario.
// valor = { terminos: bool, sms: bool }; onChange(nuevoValor); error: muestra el aviso si falta aceptar.

export const CONSENTIMIENTO_INICIAL = { terminos: false, sms: false };

function Enlace({ to, children }) {
  const { t } = useI18n();
  return (
    <a href={to} target="_blank" rel="noopener" className="font-semibold text-ink underline underline-offset-2">
      {children}
      <span className="sr-only"> {t('legal.consentimiento.nuevaPestana')}</span>
    </a>
  );
}

export default function Consentimiento({ id, valor, onChange, error = false, sinSms = false }) {
  const { t } = useI18n();
  const c = t('legal.consentimiento');
  const [antes, resto] = c.acepto.split('{privacidad}');
  const [medio, despues] = resto.split('{terminos}');
  const caja = 'mt-0.5 size-[18px] flex-none cursor-pointer accent-[#123638]';

  return (
    <div className="flex flex-col gap-2.5 text-left">
      <label htmlFor={`${id}-terminos`} className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-[1.5] text-muted">
        <input
          id={`${id}-terminos`}
          type="checkbox"
          required
          checked={valor.terminos}
          onChange={(e) => onChange({ ...valor, terminos: e.target.checked })}
          aria-invalid={error && !valor.terminos ? true : undefined}
          aria-describedby={error && !valor.terminos ? `${id}-terminos-error` : undefined}
          className={caja}
        />
        <span>
          {antes}
          <Enlace to={RUTA_PRIVACIDAD}>{c.privacidad}</Enlace>
          {medio}
          <Enlace to={RUTA_TERMINOS}>{c.terminos}</Enlace>
          {despues}
        </span>
      </label>
      {!sinSms && (
        <label htmlFor={`${id}-sms`} className="flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-[1.5] text-muted">
          <input id={`${id}-sms`} type="checkbox" checked={valor.sms} onChange={(e) => onChange({ ...valor, sms: e.target.checked })} className={caja} />
          <span>{c.sms.replace('{marca}', RESPONSABLE.marcaSms)}</span>
        </label>
      )}
      {error && !valor.terminos && (
        <p id={`${id}-terminos-error`} role="alert" className="m-0 text-[13px] font-medium text-[#8C1D18]">
          {c.error}
        </p>
      )}
    </div>
  );
}
