import { useI18n } from '../../../i18n/LanguageContext';

export default function EstadoArticulo({ estado }) {
  const { t } = useI18n();
  return (
    <span className={'rounded-full px-2.5 py-1 text-[12px] font-semibold ' + (estado === 'publicado' ? 'bg-sage/50 text-ink' : 'bg-clay-bg text-clay-dark')}>
      {t('blogAdmin.estados.' + estado)}
    </span>
  );
}
