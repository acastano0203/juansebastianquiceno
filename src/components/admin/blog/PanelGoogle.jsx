import { useId } from 'react';
import { Circle, CircleCheck } from 'lucide-react';
import { useI18n } from '../../../i18n/LanguageContext';
import { contarPalabras, MIN_PALABRAS, revisarSeo, rutaArticulo } from '../../../lib/blog';
import { SITIO, tituloArticulo } from '../../../config/seo';

function Contador({ n, min, max }) {
  const { t } = useI18n();
  return <span className={'text-[12px] font-normal ' + (n >= min && n <= max ? 'text-good' : 'text-muted')}>{t('blogAdmin.caracteres', { n, min, max })}</span>;
}

/** Cómo sale el artículo en Google, sus campos y la lista de lo que ayuda a posicionarlo. */
export default function PanelGoogle({ articulo: a, onCambio, slugFijo }) {
  const { t } = useI18n();
  const x = t('blogAdmin');
  const id = useId();
  const titulo = a.seo_titulo || a.titulo;
  const descripcion = a.seo_descripcion || a.resumen;

  return (
    <>
      <div className="flex flex-col gap-1 rounded-xl border border-line p-4">
        <span className="truncate text-[12px] text-muted">{(SITIO + rutaArticulo(a.slug)).replace('https://www.', '')}</span>
        <span className="line-clamp-2 text-[17px] leading-[1.3] text-[#1a0dab]">{titulo ? tituloArticulo(a) : x.campoTitulo}</span>
        <span className="line-clamp-2 text-[13px] leading-[1.5] text-muted">{descripcion || x.campoResumen}</span>
      </div>

      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        {x.slug}
        <input
          className="field min-h-11 disabled:bg-mist disabled:text-muted"
          value={a.slug}
          maxLength={90}
          disabled={slugFijo}
          aria-describedby={slugFijo ? `${id}-slug` : undefined}
          onChange={(e) => onCambio({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
        />
        {slugFijo && (
          <span id={`${id}-slug`} className="text-[12px] font-normal text-muted">
            {x.slugFijo}
          </span>
        )}
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        {x.seoTitulo}
        <input className="field min-h-11" value={a.seo_titulo} maxLength={90} placeholder={a.titulo} onChange={(e) => onCambio({ seo_titulo: e.target.value })} />
        <Contador n={titulo.trim().length} min={25} max={65} />
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        {x.seoDescripcion}
        <textarea className="field min-h-[90px] py-3" value={a.seo_descripcion} maxLength={200} placeholder={a.resumen} onChange={(e) => onCambio({ seo_descripcion: e.target.value })} />
        <Contador n={descripcion.trim().length} min={110} max={165} />
      </label>

      <div className="flex flex-col gap-2 border-t border-line-2 pt-4">
        <h3 className="m-0 text-[14px] font-semibold">{x.revisionTitulo}</h3>
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[13px]">
          {revisarSeo(a).map(({ clave, ok }) => (
            <li key={clave} className={'flex items-start gap-2 ' + (ok ? 'text-ink' : 'text-muted')}>
              {ok ? <CircleCheck size={17} className="flex-none text-good" aria-label={x.cumple} /> : <Circle size={17} className="flex-none text-off" aria-label={x.falta} />}
              {t('blogAdmin.revision.' + clave, { min: MIN_PALABRAS, n: contarPalabras(a.contenido) })}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
