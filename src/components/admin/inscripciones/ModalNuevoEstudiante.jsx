import { useEffect, useId, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useI18n } from '../../../i18n/LanguageContext';
import { Campo, entrada } from '../../academia/ModalAgendar';
import { Button } from '../../ui/Button';
import Dialogo from '../Dialogo';
import { crearEstudiante } from '../../../services/alumnosAdmin';
import { EnlaceAcceso } from './CuentaAula';
import { ESTUDIANTE_VACIO, borrarBorrador, conDatos, guardarBorrador, leerBorrador } from '../../../lib/borradorEstudiante';

// Estudiante que pagó por fuera de Stripe (transferencia, efectivo…): queda como inscripción pagada
// (origen "manual") y recibe su acceso al aula por correo o con un enlace que el equipo le comparte.
// La contraseña la crea el propio estudiante con ese enlace.
// Lo escrito se guarda como borrador (lib/borradorEstudiante.js): cerrar la ventana no lo pierde, solo «Vaciar formulario».

const CAMPOS = ['nombre', 'correo', 'telefono', 'pais', 'ciudad', 'direccion', 'monto'];
const MONEDAS = ['USD', 'COP', 'EUR'];

function validar(d, err) {
  const e = {};
  if (d.nombre.trim().length < 2) e.nombre = err.nombre;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo.trim())) e.correo = err.correo;
  const dig = d.telefono.replace(/\D/g, '').length;
  if (dig < 7 || dig > 15) e.telefono = err.telefono;
  if (d.pais.trim().length < 2) e.pais = err.pais;
  if (d.ciudad.trim().length < 2) e.ciudad = err.ciudad;
  if (d.direccion.trim() && d.direccion.trim().length < 4) e.direccion = err.direccion;
  if (d.monto !== '' && !(Number(d.monto) >= 0)) e.monto = err.monto;
  return e;
}

export default function ModalNuevoEstudiante({ onCerrar, onCreado }) {
  const { t } = useI18n();
  const x = t('insc.form');
  const errores = t('insc.erroresAcceso');
  const id = useId();
  const [d, setD] = useState(() => leerBorrador()?.datos || ESTUDIANTE_VACIO);
  const [recuperado, setRecuperado] = useState(() => conDatos(d));
  const [err, setErr] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState('');
  const [resultado, setResultado] = useState(null); // { enlace?, error_acceso? }
  const set = (k) => (e) => setD((v) => ({ ...v, [k]: e.target.value }));

  useEffect(() => {
    guardarBorrador(d, true);
  }, [d]);

  // Cerrar conserva el borrador, pero la ventana ya no se reabre sola
  const cerrar = () => {
    guardarBorrador(d, false);
    onCerrar();
  };

  const vaciar = () => {
    setD(ESTUDIANTE_VACIO);
    setErr({});
    setErrorEnvio('');
    setRecuperado(false);
    document.getElementById(`${id}-nombre`)?.focus();
  };

  const enviar = async (e) => {
    e.preventDefault();
    const nuevos = validar(d, x.err);
    setErr(nuevos);
    const primero = CAMPOS.find((k) => nuevos[k]);
    if (primero) {
      document.getElementById(`${id}-${primero}`)?.focus();
      return;
    }
    setEnviando(true);
    setErrorEnvio('');
    try {
      const { envio, ...datos } = d;
      const r = await crearEstudiante(datos, envio);
      borrarBorrador();
      setResultado(r);
      onCreado();
    } catch (ex) {
      if (ex.campos?.length) setErr(Object.fromEntries(ex.campos.map((c) => [c, x.err[c] || errores.validacion])));
      setErrorEnvio(errores[ex.codigo] || errores.servidor);
    }
    setEnviando(false);
  };

  if (resultado)
    return (
      <Dialogo titulo={x.listo} subtitulo={d.nombre} cerrarLabel={x.cerrar} onCerrar={onCerrar} cerrarAlFondo={false} ancho={520}>
        <div className="flex flex-col gap-4">
          {resultado.error_acceso ? (
            <p role="alert" className="m-0 rounded-xl border border-[#B3261E]/30 bg-[#FFF7F6] p-3.5 text-sm leading-[1.55] text-[#8C1D18]">
              {t('insc.form.avisoAcceso', { error: errores[resultado.error_acceso] || errores.servidor })}
            </p>
          ) : resultado.enlace ? (
            <>
              <p className="m-0 text-[15px] leading-[1.55]">{t('insc.form.listoEnlace', { nombre: d.nombre.trim().split(' ')[0] })}</p>
              <EnlaceAcceso enlace={resultado.enlace} nombre={d.nombre.trim()} telefono={d.telefono} />
            </>
          ) : (
            <p role="status" className="m-0 rounded-xl bg-[#DDF1E2] p-3.5 text-[15px] leading-[1.55] text-good">
              {t('insc.form.listoCorreo', { correo: d.correo.trim().toLowerCase() })}
            </p>
          )}
          <div className="flex justify-end">
            <Button variant="ink" size="md" onClick={onCerrar}>
              {x.cerrar}
            </Button>
          </div>
        </div>
      </Dialogo>
    );

  const campo = (k, props = {}, className) => (
    <Campo id={`${id}-${k}`} label={x[k]} error={err[k]} className={className}>
      <input id={`${id}-${k}`} className={entrada(err[k])} value={d[k]} onChange={set(k)} aria-invalid={!!err[k]} autoComplete="off" {...props} />
    </Campo>
  );

  return (
    <Dialogo titulo={x.titulo} subtitulo={x.sub} cerrarLabel={x.cerrarGuardando} onCerrar={cerrar} cerrarAlFondo={false} ancho={620}>
      <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
        {recuperado && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFF3D6] px-3.5 py-2.5 text-sm text-clay-ink">
            <span>{x.recuperado}</span>
            <button type="button" onClick={vaciar} className="min-h-9 cursor-pointer border-0 bg-transparent p-0 font-semibold text-ink underline underline-offset-2">
              {x.vaciar}
            </button>
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          {campo('nombre', {}, 'flex-[1_1_100%]')}
          {campo('correo', { type: 'email', inputMode: 'email' }, 'flex-[1_1_240px]')}
          {campo('telefono', { type: 'tel', inputMode: 'tel', placeholder: '+57 300 000 0000' }, 'flex-[1_1_200px]')}
          {campo('pais')}
          {campo('ciudad')}
          {campo('direccion', {}, 'flex-[1_1_100%]')}
          {campo('monto', { inputMode: 'decimal', placeholder: '450' })}
          <Campo id={`${id}-moneda`} label={x.moneda} className="flex-[0_1_140px]">
            <select id={`${id}-moneda`} className={entrada(false) + ' cursor-pointer'} value={d.moneda} onChange={set('moneda')}>
              {MONEDAS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Campo>
          <Campo id={`${id}-notas`} label={x.notas} className="flex-[1_1_100%]">
            <textarea id={`${id}-notas`} rows={2} className={entrada(false) + ' h-auto py-2.5'} value={d.notas} onChange={set('notas')} maxLength={1000} />
          </Campo>
        </div>

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 p-0 text-sm font-semibold">{x.envio}</legend>
          {['correo', 'enlace'].map((op) => {
            const o = op === 'correo' ? x.envioCorreo : x.envioEnlace;
            return (
              <label key={op} className={'flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 ' + (d.envio === op ? 'border-2 border-ink bg-[#F6F9F7]' : 'border-[#B8CFC0]')}>
                <input type="radio" name={`${id}-envio`} value={op} checked={d.envio === op} onChange={set('envio')} className="mt-0.5 size-5 cursor-pointer accent-[#0C2728]" />
                <span>
                  <strong className="block text-[15px]">{o.t}</strong>
                  <span className="text-[13px] text-muted">{o.d}</span>
                </span>
              </label>
            );
          })}
        </fieldset>

        {errorEnvio && (
          <p role="alert" className="m-0 rounded-xl border border-[#B3261E]/30 bg-[#FFF7F6] p-3.5 text-sm text-[#8C1D18]">
            {errorEnvio}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5">
          <Button variant="outline" size="md" onClick={cerrar}>
            {x.cancelar}
          </Button>
          <Button type="submit" variant="ink" size="md" disabled={enviando} aria-busy={enviando}>
            {enviando && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
            {x.crear}
          </Button>
        </div>
      </form>
    </Dialogo>
  );
}
