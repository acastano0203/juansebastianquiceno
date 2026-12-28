import { useState } from 'react';
import { Link2, LoaderCircle, Mail } from 'lucide-react';
import { useI18n } from '../../../i18n/LanguageContext';
import Dialogo from '../Dialogo';
import { Button } from '../../ui/Button';
import { EnlaceAcceso } from '../inscripciones/CuentaAula';
import { enviarClaveAlumno } from '../../../services/alumnosAdmin';

/** Enviarle a un alumno un enlace nuevo para crear su contraseña: a su correo o para compartir (WhatsApp). */
export default function ModalClaveAlumno({ alumno, onCerrar }) {
  const { t } = useI18n();
  const x = t('cur.alumnos');
  const errores = t('insc.erroresAcceso');
  const [ocupado, setOcupado] = useState(null); // 'correo' | 'enlace'
  const [aviso, setAviso] = useState(null); // { tipo: 'ok' | 'error', texto }
  const [enlace, setEnlace] = useState(null); // { enlace, telefono }

  const enviar = async (envio) => {
    setOcupado(envio);
    setAviso(null);
    setEnlace(null);
    try {
      const r = await enviarClaveAlumno(alumno.id, envio);
      if (r.enlace) setEnlace(r);
      else setAviso({ tipo: 'ok', texto: t('insc.cuenta.enviado', { correo: alumno.correo }) });
    } catch (e) {
      setAviso({ tipo: 'error', texto: errores[e.codigo] || errores.servidor });
    }
    setOcupado(null);
  };

  const icono = (envio, I) => (ocupado === envio ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <I size={16} aria-hidden="true" />);

  return (
    <Dialogo titulo={x.clave} subtitulo={`${alumno.nombre} · ${alumno.correo}`} cerrarLabel={t('cur.cerrar')} onCerrar={onCerrar}>
      <div className="flex flex-col gap-4">
        <p className="m-0 text-[15px] leading-[1.6] text-muted">{x.claveTexto}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="ink" size="md" onClick={() => enviar('correo')} disabled={!!ocupado} aria-busy={ocupado === 'correo'}>
            {icono('correo', Mail)}
            {t('insc.cuenta.invitar')}
          </Button>
          <Button variant="outline" size="md" onClick={() => enviar('enlace')} disabled={!!ocupado} aria-busy={ocupado === 'enlace'}>
            {icono('enlace', Link2)}
            {t('insc.cuenta.copiarEnlace')}
          </Button>
        </div>
        {aviso && (
          <p role={aviso.tipo === 'error' ? 'alert' : 'status'} className={'m-0 rounded-xl p-3.5 text-sm ' + (aviso.tipo === 'error' ? 'border border-[#B3261E]/30 bg-[#FFF7F6] text-[#8C1D18]' : 'bg-[#DDF1E2] text-good')}>
            {aviso.texto}
          </p>
        )}
        {enlace && <EnlaceAcceso enlace={enlace.enlace} nombre={alumno.nombre} telefono={enlace.telefono} />}
      </div>
    </Dialogo>
  );
}
