import { useId, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useI18n } from '../../../i18n/LanguageContext';
import { Campo, entrada } from '../../academia/ModalAgendar';
import { Button } from '../../ui/Button';
import Dialogo from '../Dialogo';
import CampoFechaHora from './CampoFechaHora';
import { ciudadZona, enlaceValido, localAUtc, MODALIDADES, nombreZona, utcALocal } from '../../../lib/cohortes';
import { guardarSesion } from '../../../services/cohortes';

const DURACIONES = [30, 45, 60, 90, 120, 150, 180, 240];

/**
 * Programar (sesion = null) o editar una sesión de la cohorte. La fecha y hora se escriben en la zona de la
 * cohorte (no en la del navegador), que es la misma con la que sale en el correo.
 * anterior: última sesión programada, para proponer la misma hora, modalidad, lugar y enlace.
 */
export default function ModalSesion({ cohorte, sesion, anterior, onCerrar, onGuardado }) {
  const { t, lang } = useI18n();
  const x = t('coh.formSesion');
  const id = useId();
  const nueva = !sesion;
  const base = sesion ?? anterior;
  const [d, setD] = useState({
    inicia: sesion ? utcALocal(sesion.inicia_en, cohorte.zona_horaria) : '',
    duracion_min: String(base?.duracion_min ?? 90),
    tema: sesion?.tema ?? '',
    descripcion: sesion?.descripcion ?? '',
    modalidad: base?.modalidad ?? 'en_vivo',
    lugar: base?.lugar ?? '',
    enlace: base?.enlace ?? '',
  });
  const [err, setErr] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = (k) => (e) => setD((v) => ({ ...v, [k]: e.target.value }));
  const duraciones = DURACIONES.includes(Number(d.duracion_min)) ? DURACIONES : [Number(d.duracion_min), ...DURACIONES].sort((a, b) => a - b);

  const enviar = async (e) => {
    e.preventDefault();
    const inicia_en = localAUtc(d.inicia, cohorte.zona_horaria);
    const n = {};
    if (!inicia_en) n.inicia = x.err.fecha;
    if (d.tema.trim().length < 2) n.tema = x.err.tema;
    if (d.modalidad === 'presencial' && d.lugar.trim().length < 3) n.lugar = x.err.lugar;
    if (d.enlace.trim() && !enlaceValido(d.enlace.trim())) n.enlace = x.err.enlace;
    setErr(n);
    const primero = ['inicia', 'tema', 'lugar', 'enlace'].find((k) => n[k]);
    if (primero) {
      document.getElementById(`${id}-${primero}`)?.focus();
      return;
    }
    setEnviando(true);
    setError('');
    try {
      const fila = await guardarSesion({
        ...d,
        id: sesion?.id,
        cohorte_id: cohorte.id,
        inicia_en,
        // Presencial no lleva enlace de reunión; en vivo no lleva dirección
        lugar: d.modalidad === 'presencial' ? d.lugar : '',
        enlace: d.modalidad === 'en_vivo' ? d.enlace : '',
      });
      onGuardado(fila);
    } catch {
      setError(t('coh.errores.guardar'));
      setEnviando(false);
    }
  };

  return (
    <Dialogo titulo={nueva ? x.tituloNueva : x.tituloEditar} subtitulo={cohorte.nombre} cerrarLabel={t('coh.cerrar')} onCerrar={onCerrar}>
      <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <Campo id={`${id}-tema`} label={x.tema} error={err.tema} className="flex-[1_1_100%]">
          <input id={`${id}-tema`} className={entrada(err.tema)} value={d.tema} onChange={set('tema')} maxLength={160} placeholder={x.temaPh} autoComplete="off" aria-invalid={!!err.tema} />
        </Campo>

        <div className="flex flex-wrap gap-3">
          <Campo id={`${id}-inicia`} label={x.fecha} error={err.inicia} className="flex-[1_1_100%]">
            <CampoFechaHora
              id={`${id}-inicia`}
              label={x.fecha}
              valor={d.inicia}
              onCambio={(inicia) => {
                setD((v) => ({ ...v, inicia }));
                if (inicia) setErr((v) => ({ ...v, inicia: undefined }));
              }}
              zona={cohorte.zona_horaria}
              horaSugerida={anterior ? utcALocal(anterior.inicia_en, cohorte.zona_horaria).slice(11) : ''}
              error={err.inicia}
            />
            <span className="text-xs text-muted">{t('coh.formSesion.enZona', { zona: `${ciudadZona(cohorte.zona_horaria)} · ${nombreZona(cohorte.zona_horaria, lang)}` })}</span>
          </Campo>
          <Campo id={`${id}-dur`} label={x.duracion} className="flex-[1_1_140px]">
            <select id={`${id}-dur`} className={entrada(false) + ' cursor-pointer'} value={d.duracion_min} onChange={set('duracion_min')}>
              {duraciones.map((m) => (
                <option key={m} value={m}>
                  {m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`}
                </option>
              ))}
            </select>
          </Campo>
        </div>

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-1.5 text-sm font-semibold">{x.modalidad}</legend>
          <div className="flex flex-wrap gap-2">
            {MODALIDADES.map((m) => (
              <label
                key={m}
                className={
                  'flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-[15px] ' +
                  (d.modalidad === m ? 'border-2 border-ink bg-mist font-semibold' : 'border-[#B8CFC0] bg-white')
                }
              >
                <input type="radio" name={`${id}-mod`} value={m} checked={d.modalidad === m} onChange={set('modalidad')} className="accent-[#123638]" />
                {t(`coh.modalidad.${m}`)}
              </label>
            ))}
          </div>
        </fieldset>

        {d.modalidad === 'presencial' ? (
          <Campo id={`${id}-lugar`} label={x.lugar} error={err.lugar} className="flex-[1_1_100%]">
            <input id={`${id}-lugar`} className={entrada(err.lugar)} value={d.lugar} onChange={set('lugar')} maxLength={300} placeholder={x.lugarPh} aria-invalid={!!err.lugar} />
          </Campo>
        ) : (
          <Campo id={`${id}-enlace`} label={x.enlace} error={err.enlace} className="flex-[1_1_100%]">
            <input id={`${id}-enlace`} type="url" inputMode="url" className={entrada(err.enlace)} value={d.enlace} onChange={set('enlace')} maxLength={500} placeholder="https://meet.google.com/…" aria-invalid={!!err.enlace} />
            <span className="text-xs text-muted">{x.enlaceAyuda}</span>
          </Campo>
        )}

        <Campo id={`${id}-desc`} label={x.descripcion} className="flex-[1_1_100%]">
          <textarea id={`${id}-desc`} rows={3} className={entrada(false) + ' h-auto py-2.5'} value={d.descripcion} onChange={set('descripcion')} maxLength={2000} placeholder={x.descripcionPh} />
        </Campo>

        {error && (
          <p role="alert" className="m-0 rounded-xl border border-[#B3261E]/30 bg-[#FFF7F6] p-3.5 text-sm text-[#8C1D18]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {!nueva && <span className="mr-auto text-xs text-muted">{x.avisoCambio}</span>}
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
