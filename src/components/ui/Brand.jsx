import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n/LanguageContext';
import { Imagotipo } from './Logo';

// Marca del sitio y de las herramientas: el imagotipo horizontal oficial de Juan Sebastián Quiceno
// (símbolo dorado + nombre en blanco, sobre el verde oscuro de la marca) y, al lado o debajo, el subtítulo.
const NOMBRE_MARCA = 'Juan Sebastián Quiceno';

// small: más pequeño (barras de herramientas). logo: en fila con el subtítulo (cabeceras); si no, apilado (paneles laterales)
export default function Brand({ to = '/', sub, small = false, logo = false, sinSubtitulo = false, className = '' }) {
  const { t } = useI18n();
  const subtitulo = sub || t('brand.sub');
  if (logo) {
    return (
      <Link to={to} aria-label={NOMBRE_MARCA} className={'group relative flex min-w-0 items-center gap-3 text-white no-underline md:gap-4 ' + className}>
        <Imagotipo titulo={NOMBRE_MARCA} className="h-9 w-auto flex-none transition-transform duration-300 group-hover:scale-[1.03] md:h-11" />
        <span aria-hidden="true" className="hidden h-9 w-px flex-none bg-white/20 sm:block" />
        <span className="hidden max-w-[150px] text-xs leading-[1.35] tracking-[0.04em] text-sage sm:block">{subtitulo}</span>
      </Link>
    );
  }
  return (
    <Link to={to} aria-label={NOMBRE_MARCA} className={'relative flex flex-col items-start gap-2 text-white no-underline ' + className}>
      <Imagotipo titulo={NOMBRE_MARCA} className={(small ? 'h-7' : 'h-9 md:h-10') + ' w-auto'} />
      {!sinSubtitulo && <span className="text-xs tracking-[0.04em] text-sage">{subtitulo}</span>}
    </Link>
  );
}
