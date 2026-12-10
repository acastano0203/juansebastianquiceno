import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Link2, LoaderCircle, Mail, MessageCircle } from 'lucide-react';
import { useI18n } from '../../../i18n/LanguageContext';
import { Button } from '../../ui/Button';
import { Copy } from '../../ui/Icons';
import { cuentaEstudiante, enviarAcceso } from '../../../services/alumnosAdmin';

// Cuenta del aula de una inscripción (dentro de su ficha): usuario, estado, último ingreso y botones para
// enviarle el acceso. La contraseña nunca se muestra: está cifrada y solo la conoce el estudiante.

const PAGADAS = ['pagado', 'acceso_enviado'];

const fecha = (iso, lang) =>
  iso ? new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : null;

/** Enlace de acceso listo para compartir: copiar o abrir WhatsApp con el mensaje armado. */
export function EnlaceAcceso({ enlace, nombre, telefono }) {
  const { t } = useI18n();
  const x = t('insc.enlace');
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // sin portapapeles: el enlace está visible para copiarlo a mano
    }
  };
  const mensaje = t('insc.enlace.mensaje', { nombre: nombre.split(' ')[0], enlace });
  const tel = (telefono || '').replace(/\D/g, '');
  return (
    <div className="flex flex-col gap-2.5">
      <input readOnly value={enlace} onFocus={(e) => e.target.select()} className="h-11 w-full min-w-0 rounded-xl border border-[#B8CFC0] bg-[#F6F9F7] px-3 font-mono text-[12.5px] text-ink" aria-label={x.copiar} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="md" onClick={copiar}>
          <Copy size={15} />
          {copiado ? x.copiado : x.copiar}
        </Button>
        {tel && (
          <a
            href={`https://wa.me/${tel}?text=${encodeURIComponent(mensaje)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1F8F4E] px-5 text-sm font-semibold text-white no-underline"
          >
            <MessageCircle size={16} aria-hidden="true" />
            {x.whatsapp}
          </a>
        )}
      </div>
      <p className="m-0 text-xs text-muted">{x.vence}</p>
    </div>
  );
}

export default function CuentaAula({ inscripcion, onAcceso }) {
  const { t, lang } = useI18n();
  const x = t('insc.cuenta');
  const errores = t('insc.erroresAcceso');
  const [estado, setEstado] = useState('cargando'); // cargando | listo | error
  const [cuenta, setCuenta] = useState(null);
  const [ocupado, setOcupado] = useState(null); // 'correo' | 'enlace'
  const [aviso, setAviso] = useState(null); // { tipo: 'ok' | 'error', texto }
  const [enlace, setEnlace] = useState(null);
  const pagada = PAGADAS.includes(inscripcion.estado);

  const cargar = useCallback(async () => {
    try {
      const r = await cuentaEstudiante(inscripcion.id);
      setCuenta(r.cuenta);
      setEstado('listo');
    } catch {
      setEstado('error');
    }
  }, [inscripcion.id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const enviar = async (envio) => {
    setOcupado(envio);
    setAviso(null);
    setEnlace(null);
    try {
      const r = await enviarAcceso(inscripcion.id, envio);
      if (r.enlace) setEnlace(r.enlace);
      else setAviso({ tipo: 'ok', texto: t('insc.cuenta.enviado', { correo: inscripcion.correo }) });
      onAcceso?.();
      await cargar();
    } catch (e) {
      setAviso({ tipo: 'error', texto: errores[e.codigo] || errores.servidor });
    }
    setOcupado(null);
  };

  const situacion = !cuenta ? 'sin' : cuenta.ultimo_ingreso ? 'activa' : 'invitado';
  const filas = cuenta
    ? [
        [x.usuario, cuenta.correo],
        [x.clave, <span key="c" className="text-[14px] text-muted">•••••••• — {x.claveTexto}</span>],
        [x.estado, x.estados[situacion]],
        [x.creada, fecha(cuenta.creada, lang)],
        [x.ultimo, fecha(cuenta.ultimo_ingreso, lang) || x.nunca],
        [x.acceso, cuenta.alumno ? (cuenta.alumno.activo ? x.activo : x.inactivo) : '—'],
        [x.herramientas, fecha(cuenta.alumno?.herramientas_hasta, lang)],
      ]
    : [
        [x.usuario, inscripcion.correo],
        [x.estado, x.estados.sin],
      ];

  return (
    <section className="mt-6 flex flex-col gap-4 border-t border-line-2 pt-5" aria-labelledby="cuenta-aula-t">
      <h3 id="cuenta-aula-t" className="m-0 flex items-center gap-2 font-serif text-[19px] font-semibold">
        <KeyRound size={18} aria-hidden="true" />
        {x.titulo}
      </h3>

      {estado === 'cargando' && (
        <p className="m-0 text-sm text-muted" aria-busy="true">
          {x.cargando}
        </p>
      )}
      {estado === 'error' && (
        <p role="alert" className="m-0 text-sm text-[#8C1D18]">
          {x.error}
        </p>
      )}
      {estado === 'listo' && (
        <dl className="m-0 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-[minmax(0,170px)_minmax(0,1fr)]">
          {filas
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-[13px] font-semibold text-muted">{k}</dt>
                <dd className="m-0 text-[15px] break-words">{v}</dd>
              </div>
            ))}
        </dl>
      )}

      {pagada ? (
        estado === 'listo' && (
          <div className="flex flex-wrap gap-2">
            <Button variant="ink" size="md" onClick={() => enviar('correo')} disabled={!!ocupado} aria-busy={ocupado === 'correo'}>
              {ocupado === 'correo' ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Mail size={16} aria-hidden="true" />}
              {cuenta ? x.recuperar : x.invitar}
            </Button>
            <Button variant="outline" size="md" onClick={() => enviar('enlace')} disabled={!!ocupado} aria-busy={ocupado === 'enlace'}>
              {ocupado === 'enlace' ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
              {x.copiarEnlace}
            </Button>
          </div>
        )
      ) : (
        <p className="m-0 text-sm text-muted">{x.sinPago}</p>
      )}

      {aviso && (
        <p role={aviso.tipo === 'error' ? 'alert' : 'status'} className={'m-0 rounded-xl p-3.5 text-sm ' + (aviso.tipo === 'error' ? 'border border-[#B3261E]/30 bg-[#FFF7F6] text-[#8C1D18]' : 'bg-[#DDF1E2] text-good')}>
          {aviso.texto}
        </p>
      )}
      {enlace && <EnlaceAcceso enlace={enlace} nombre={inscripcion.nombre} telefono={inscripcion.telefono} />}
    </section>
  );
}
