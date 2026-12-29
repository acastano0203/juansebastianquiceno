import { useState } from 'react';
import { faFacebookF, faLinkedinIn, faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { Link2 } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { Check } from '../ui/Icons';

const clase = 'flex size-11 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink no-underline transition-colors hover:border-ink hover:bg-ink hover:text-white';

export default function Compartir({ url, titulo }) {
  const { t } = useI18n();
  const [copiado, setCopiado] = useState(false);
  const u = encodeURIComponent(url);
  const redes = [
    { nombre: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${titulo} ${url}`)}`, icono: faWhatsapp },
    { nombre: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, icono: faLinkedinIn },
    { nombre: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, icono: faFacebookF },
  ];
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // sin permiso para copiar: la dirección sigue en la barra del navegador
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span className="mr-1 text-[13px] font-semibold text-muted">{t('blog.compartir')}</span>
      {redes.map((r) => (
        <a key={r.nombre} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={t('blog.compartirEn', { red: r.nombre })} className={clase}>
          <svg aria-hidden="true" viewBox={`0 0 ${r.icono.icon[0]} ${r.icono.icon[1]}`} width="17" height="17" fill="currentColor">
            <path d={r.icono.icon[4]} />
          </svg>
        </a>
      ))}
      <button type="button" onClick={copiar} aria-label={t('blog.copiar')} title={t('blog.copiar')} className={clase}>
        {copiado ? <Check size={17} /> : <Link2 size={18} aria-hidden="true" />}
      </button>
      <span role="status" className="text-[13px] text-good">
        {copiado ? t('blog.copiado') : ''}
      </span>
    </div>
  );
}
