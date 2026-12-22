import { useId, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useI18n } from '../../../i18n/LanguageContext';
import { Campo, entrada } from '../../academia/ModalAgendar';
import { Button } from '../../ui/Button';
import Dialogo from '../Dialogo';
import { ciudadZona, nombreZona, ZONA_PREDETERMINADA, ZONAS } from '../../../lib/cohortes';
import { guardarCohorte } from '../../../services/cohortes';

/** Crear (cohorte = null) o editar una cohorte: nombre, descripción y zona horaria de sus sesiones. */
export default function ModalCohorte({ cohorte, onCerrar, onGuardado }) {
  const { t, lang } = useI18n();
  const x = t('coh.formCohorte');
  const id = useId();
  const nueva = !cohorte;
  const [d, setD] = useState({
    nombre: cohorte?.nombre ?? '',
    descripcion: cohorte?.descripcion ?? '',
    zona_horaria: cohorte?.zona_horaria ?? ZONA_PREDETERMINADA,
  });
  const [error, setError] = useState('');
  const [errNombre, setErrNombre] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = (k) => (e) => setD((v) => ({ ...v, [k]: e.target.value }));
  const zonas = ZONAS.includes(d.zona_horaria) ? ZONAS : [d.zona_horaria, ...ZONAS];

  const enviar = async (e) => {
    e.preventDefault();
    if (d.nombre.trim().length < 2) {
      setErrNombre(x.errNombre);
      document.getElementById(`${id}-nombre`)?.focus();
      return;
    }
    setErrNombre('');
    setEnviando(true);
    setError('');
    try {
      const fila = await guardarCohorte({ ...d, id: cohorte?.id, activa: cohorte?.activa ?? true });
      onGuardado(fila);
    } catch {
      setError(t('coh.errores.guardar'));
      setEnviando(false);
    }
  };

  return (
    <Dialogo titulo={nueva ? x.tituloNueva : x.tituloEditar} subtitulo={x.sub} cerrarLabel={t('coh.cerrar')} onCerrar={onCerrar}>
      <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <Campo id={`${id}-nombre`} label={x.nombre} error={errNombre} className="flex-[1_1_100%]">
          <input id={`${id}-nombre`} className={entrada(errNombre)} value={d.nombre} onChange={set('nombre')} maxLength={120} placeholder={x.nombrePh} autoComplete="off" aria-invalid={!!errNombre} />
        </Campo>
        <Campo id={`${id}-desc`} label={x.descripcion} className="flex-[1_1_100%]">
          <textarea id={`${id}-desc`} rows={3} className={entrada(false) + ' h-auto py-2.5'} value={d.descripcion} onChange={set('descripcion')} maxLength={2000} placeholder={x.descripcionPh} />
        </Campo>
        <Campo id={`${id}-zona`} label={x.zona} className="flex-[1_1_100%]">
          <select id={`${id}-zona`} className={entrada(false) + ' cursor-pointer'} value={d.zona_horaria} onChange={set('zona_horaria')}>
            {zonas.map((z) => (
              <option key={z} value={z}>
                {ciudadZona(z)} · {nombreZona(z, lang)}
              </option>
            ))}
          </select>
          <span className="text-xs text-muted">{x.zonaAyuda}</span>
        </Campo>

        {error && (
          <p role="alert" className="m-0 rounded-xl border border-[#B3261E]/30 bg-[#FFF7F6] p-3.5 text-sm text-[#8C1D18]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5">
          <Button variant="outline" size="md" onClick={onCerrar}>
            {x.cancelar}
          </Button>
          <Button type="submit" variant="ink" size="md" disabled={enviando} aria-busy={enviando}>
            {enviando && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
            {nueva ? x.crear : x.guardar}
          </Button>
        </div>
      </form>
    </Dialogo>
  );
}
