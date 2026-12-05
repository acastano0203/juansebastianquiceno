import { Bean, MapPin, Sprout } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { ArrowRight } from '../ui/Icons';

// Tarjeta de un lote de café verde. Mientras no haya fotos de los lotes, la cabecera es un fondo de color
// según el proceso (lavado: verde menta, honey: dorado, natural: arcilla) con un grano grande de marca de agua.
const FONDOS = {
  lavado: 'bg-gradient-to-br from-mist-2 to-sage/60 text-ink',
  honey: 'bg-gradient-to-br from-[#FBF3DC] to-gold/55 text-ink',
  natural: 'bg-gradient-to-br from-clay-bg to-[#E3BFA8] text-clay-ink',
};

export const usd = (n, lang) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(n);

export const puntajeTexto = (lote, lang) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO', { maximumFractionDigits: 2 }).format(lote.puntaje) + (lote.mas ? '+' : '');

// onProceso: muestra todos los lotes del mismo proceso (botón de la etiqueta y doble clic en la tarjeta)
export default function TarjetaLote({ lote, onPedir, onProceso, filtroActivo = false, compacto = false }) {
  const { t, lang } = useI18n();
  const c = t('cafe.lote');
  const pocos = lote.sacos <= 6;
  const proceso = t(`cafe.procesos.${lote.proceso}`);
  const datos = [
    [c.cuerpo, t(`cafe.cuerpos.${lote.cuerpo}`)],
    [c.acidez, t(`cafe.acideces.${lote.acidez}`)],
    lote.variedad ? [c.variedad, lote.variedad] : [c.mallas, lote.mallas],
    [t('cafe.lote.cosecha', { n: lote.cosecha }), lote.nuevaCosecha ? c.nueva : lote.fermentacion ? t(`cafe.fermentaciones.${lote.fermentacion}`) : '—'],
  ];

  return (
    <article
      onDoubleClick={onProceso && !filtroActivo ? (e) => !e.target.closest('button, a, select, input') && onProceso(lote.proceso) : undefined}
      // Evita que el doble clic seleccione texto de la tarjeta
      onMouseDown={onProceso ? (e) => e.detail > 1 && e.preventDefault() : undefined}
      title={onProceso && !filtroActivo ? t('cafe.lote.dobleClic', { proceso }) : undefined}
      className="group relative flex h-full flex-col overflow-clip rounded-[28px_28px_28px_6px] border border-line bg-white shadow-[0_18px_40px_rgba(4,20,21,.07)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_26px_50px_rgba(4,20,21,.13)]">
      <div className={'relative flex items-start justify-between gap-3 overflow-hidden px-5 pt-5 pb-6 ' + FONDOS[lote.proceso]}>
        <Bean
          aria-hidden="true"
          strokeWidth={1}
          className="pointer-events-none absolute -right-5 -bottom-9 size-[130px] rotate-[24deg] opacity-[0.16] transition-transform duration-700 ease-out group-hover:rotate-[34deg] group-hover:scale-105"
        />
        <div className="relative flex flex-wrap gap-1.5">
          {onProceso && !filtroActivo ? (
            <button
              type="button"
              onClick={() => onProceso(lote.proceso)}
              aria-label={t('cafe.lote.verTodosAria', { proceso })}
              className="group/etiqueta inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-full border-0 bg-white/85 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] text-inherit uppercase transition-colors duration-200 hover:bg-white"
            >
              {t('cafe.lote.verTodos', { proceso })}
              <ArrowRight size={12} className="transition-transform duration-200 group-hover/etiqueta:translate-x-0.5" />
            </button>
          ) : (
            <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] uppercase">{proceso}</span>
          )}
          {lote.nuevaCosecha && !compacto && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/55 px-2.5 py-1 text-[11px] font-semibold">
              <Sprout size={12} aria-hidden="true" />
              {c.nueva}
            </span>
          )}
        </div>
        <div className="relative flex flex-col items-end leading-none">
          <span className="font-serif text-[34px] font-semibold tracking-[-0.02em]">{puntajeTexto(lote, lang)}</span>
          <span className="mt-1 text-[11px] font-medium tracking-[0.08em] uppercase opacity-75">{c.puntaje}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5">
          <h3 className="m-0 font-serif text-[20px] leading-[1.2] font-semibold text-balance">{lote.nombre}</h3>
          <span className="flex items-center gap-1.5 text-sm text-muted">
            <MapPin size={15} className="flex-none text-clay" aria-hidden="true" />
            {lote.origen}, Colombia
          </span>
        </div>

        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {lote.notas[lang].slice(0, compacto ? 3 : 6).map((n) => (
            <li key={n} className="rounded-full bg-mist px-2.5 py-1 text-[12.5px] font-medium text-ink">
              {n}
            </li>
          ))}
        </ul>

        {!compacto && (
          <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-line pt-4 text-[13px]">
            {datos.map(([k, v]) => (
              <div key={k} className="flex min-w-0 flex-col gap-0.5">
                <dt className="text-muted">{k}</dt>
                <dd className="m-0 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-auto flex flex-col gap-3 border-t border-line pt-4">
          <div className="flex items-end justify-between gap-3">
            <div className="flex flex-col">
              <span className="font-serif text-[28px] leading-none font-semibold">
                {usd(lote.precioLb, lang)} <span className="font-sans text-sm font-medium text-muted">{c.porLb}</span>
              </span>
              <span className="mt-1.5 text-[12.5px] text-muted">{t('cafe.lote.porSaco', { p: usd(lote.precioSaco, lang) })}</span>
            </div>
            <div className="flex flex-col items-end text-right">
              <span className={'inline-flex items-center gap-1.5 text-[13px] font-semibold ' + (pocos ? 'text-clay' : 'text-good')}>
                <span aria-hidden="true" className={'size-2 rounded-full ' + (pocos ? 'animate-pulse bg-clay' : 'bg-good')} />
                {t('cafe.lote.sacos', { n: lote.sacos })}
              </span>
              <span className="mt-1 text-[12px] text-muted">{pocos ? c.pocos : t('cafe.lote.saco', { n: new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO', { maximumFractionDigits: 2 }).format(lote.lbsSaco) })}</span>
            </div>
          </div>
          {onPedir && (
            <button
              type="button"
              onClick={() => onPedir(lote)}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-ink bg-transparent px-5 text-sm font-semibold text-ink transition-colors duration-200 hover:bg-ink hover:text-white"
            >
              {c.pedir}
              <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
