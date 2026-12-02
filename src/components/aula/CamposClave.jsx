import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { Button } from '../ui/Button';

// Campo de contraseña con el "ojito" para ver lo que se está escribiendo
function CampoClave({ visible, onAlternar, x, ...props }) {
  return (
    <span className="relative flex">
      <input className="field w-full pr-12" type={visible ? 'text' : 'password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} {...props} />
      <button
        type="button"
        onClick={onAlternar}
        aria-label={visible ? x.ocultar : x.mostrar}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-[14px] text-muted transition-colors hover:text-ink focus-visible:text-ink"
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </span>
  );
}

// Contraseña + confirmación (mínimo 8). Se usa al crear el acceso después del pago y al definir una clave nueva.
export default function CamposClave({ correo, boton, enviando, error, onEnviar }) {
  const { t } = useI18n();
  const x = t('aula.cuenta');
  const [clave, setClave] = useState('');
  const [otra, setOtra] = useState('');
  const [aviso, setAviso] = useState(null);
  const [verClave, setVerClave] = useState(false);
  const [verOtra, setVerOtra] = useState(false);

  const enviar = (e) => {
    e.preventDefault();
    if (clave.length < 8) return setAviso(x.corta);
    if (clave !== otra) return setAviso(x.noCoinciden);
    setAviso(null);
    onEnviar(clave);
  };

  const mensaje = aviso || error;
  return (
    <form onSubmit={enviar} className="flex flex-col gap-5 text-left" noValidate>
      {correo && (
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          {x.correo}
          {/* Para que el gestor de contraseñas del navegador la guarde con el correo correcto */}
          <input className="field bg-mist text-muted" type="email" autoComplete="username" value={correo} readOnly />
        </label>
      )}
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        {x.clave}
        <CampoClave x={x} visible={verClave} onAlternar={() => setVerClave((v) => !v)} autoComplete="new-password" minLength={8} maxLength={72} value={clave} onChange={(e) => setClave(e.target.value)} required aria-describedby="clave-ayuda" />
        <span id="clave-ayuda" className="text-[13px] font-normal text-muted">
          {x.claveAyuda}
        </span>
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        {x.confirmar}
        <CampoClave x={x} visible={verOtra} onAlternar={() => setVerOtra((v) => !v)} autoComplete="new-password" maxLength={72} value={otra} onChange={(e) => setOtra(e.target.value)} required />
      </label>
      {mensaje && (
        <p role="alert" className="m-0 rounded-[14px] bg-clay-bg px-4 py-3 text-sm text-clay-ink">
          {mensaje}
        </p>
      )}
      <Button type="submit" variant="gold" size="xl" disabled={!clave || !otra || enviando}>
        {enviando ? x.creando : boton}
        <HugeiconsIcon icon={ArrowRight01Icon} size={20} aria-hidden="true" />
      </Button>
    </form>
  );
}
