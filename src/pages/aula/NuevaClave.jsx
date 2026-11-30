import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../../i18n/LanguageContext';
import { obtenerSupabase } from '../../lib/supabase';
import { cambiarMiClave } from '../../services/aula';
import { MarcoAcceso } from './Ingresar';
import CamposClave from '../../components/aula/CamposClave';

// Destino del enlace de "definir / recuperar contraseña" que envía Supabase Auth.
// El cliente de Supabase lee el token de la URL y abre la sesión; aquí solo se pide la contraseña nueva.
export default function NuevaClave() {
  const { t } = useI18n();
  const x = t('aula.nuevaClave');
  const navigate = useNavigate();
  const [estado, setEstado] = useState('cargando'); // cargando | listo | vencido
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vivo = true;
    let sub;
    obtenerSupabase().then(async (sb) => {
      if (!sb) return setEstado('vencido');
      sub = sb.auth.onAuthStateChange((evento, sesion) => {
        if (vivo && sesion && (evento === 'PASSWORD_RECOVERY' || evento === 'SIGNED_IN')) setEstado('listo');
      }).data.subscription;
      const { data } = await sb.auth.getSession();
      if (!vivo) return;
      if (data.session) setEstado('listo');
      // Sin sesión tras un momento: el enlace venció o ya se usó
      else setTimeout(() => vivo && setEstado((e) => (e === 'cargando' ? 'vencido' : e)), 2500);
    });
    return () => {
      vivo = false;
      sub?.unsubscribe();
    };
  }, []);

  const guardar = async (clave) => {
    setEnviando(true);
    setError(null);
    try {
      await cambiarMiClave(clave);
      navigate('/aula', { replace: true });
    } catch (e) {
      setError(e.codigo === 'igual' ? x.igual : x.error);
      setEnviando(false);
    }
  };

  return (
    <MarcoAcceso>
      <h2 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold">{x.titulo}</h2>
      {estado === 'cargando' && <p className="m-0 text-muted" aria-busy="true">…</p>}
      {estado === 'vencido' && (
        <>
          <p role="alert" className="m-0 rounded-[14px] bg-clay-bg px-4 py-3 text-sm text-clay-ink">
            {x.vencido}
          </p>
          <Link to="/aula/ingresar" className="text-sm font-semibold text-ink">
            {t('aula.ingresar.volver')}
          </Link>
        </>
      )}
      {estado === 'listo' && <CamposClave boton={x.guardar} enviando={enviando} error={error} onEnviar={guardar} />}
    </MarcoAcceso>
  );
}
