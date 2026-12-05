import { useI18n } from '../../i18n/LanguageContext';
import { fechaConAnio } from '../../lib/format';
import { ResumenPanel, TablaProductos } from './ResumenCubicaje';

// Lo que sale en el PDF del cubicaje (solo visible al imprimir). contacto.nombre = para quién es el reporte.
export default function VistaImpresion({ cubicaje, contacto, imagen }) {
  const { t, lang } = useI18n();
  const c = cubicaje.resultado.contenedor;
  return (
    <div className="hidden flex-col gap-5 p-2 text-ink print:flex">
      <div className="flex items-baseline justify-between border-b border-line pb-3">
        <span className="text-xs font-semibold tracking-[0.2em]">ACCESO INTERNACIONAL</span>
        <span className="text-xs text-muted">{t('brand.sub')}</span>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-sm text-clay">{t('cub.pub.pdfTitulo')}</span>
        <h1 className="m-0 font-serif text-[30px] font-semibold">{cubicaje.nombre}</h1>
        <span className="text-sm text-muted">
          {t('cub.pub.pdfPara', { n: contacto.nombre })} · {t('cub.pub.pdfFecha', { f: fechaConAnio(new Date(), lang) })} · {c.nombre} ({c.largo} × {c.ancho} × {c.alto} cm)
        </span>
      </div>
      {imagen && (
        <figure className="m-0 flex flex-col gap-1.5">
          <img src={imagen} alt={t('cub.pub.pdfVista')} className="w-full rounded-2xl border border-line" />
        </figure>
      )}
      <ResumenPanel cubicaje={cubicaje} />
      <TablaProductos cubicaje={cubicaje} />
      <p className="m-0 text-xs text-muted">{t('cub.pub.pdfPie')}</p>
    </div>
  );
}
