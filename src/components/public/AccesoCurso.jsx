import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { Mortarboard01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';

// "Ingresar al curso" en el encabezado del sitio: lleva al login del aula (si ya hay sesión de alumno,
// esa página lo pasa directo al aula). variante: 'escritorio' (texto + ícono) · 'icono' (botón redondo, tablet;
// en teléfonos no cabe junto a la marca) · 'menu' (fila dentro del menú desplegable, también en teléfonos).
export default function AccesoCurso({ variante = 'escritorio', onClick }) {
  const { t } = useI18n();
  const texto = t('aula.accesoSitio');
  const icono = <HugeiconsIcon icon={Mortarboard01Icon} size={20} aria-hidden="true" />;

  if (variante === 'icono')
    return (
      <Link
        to="/aula/ingresar"
        aria-label={texto}
        title={texto}
        className="hidden size-11 items-center justify-center rounded-full border border-ink-3 text-white no-underline hover:border-gold hover:text-gold sm:flex"
      >
        {icono}
      </Link>
    );

  if (variante === 'menu')
    return (
      <Link to="/aula/ingresar" onClick={onClick} className="flex min-h-11 items-center gap-2.5 rounded-xl border-t border-ink-3 px-3 pt-1 font-semibold text-gold no-underline">
        {icono}
        {texto}
      </Link>
    );

  return (
    <Link to="/aula/ingresar" className="flex min-h-11 items-center gap-2 text-[15px] font-medium whitespace-nowrap text-pale no-underline transition-colors hover:text-gold">
      {icono}
      {texto}
    </Link>
  );
}
