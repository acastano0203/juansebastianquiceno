import { useI18n } from '../../i18n/LanguageContext';

// Tendencia real de los últimos meses: leads y llamadas (líneas) + cierres (barras).
// serie: [{ mesCorto, leads, llamadas, cierres }] del más antiguo al más reciente (data/metrics.js → ultimosMeses).
// La escala se ajusta a los datos (mínimo 5) para que meses con pocos prospectos se lean bien.
function topeEscala(max) {
  if (max <= 5) return 5;
  const paso = max <= 20 ? 5 : max <= 50 ? 10 : max <= 200 ? 25 : 100;
  return Math.ceil(max / paso) * paso;
}

export default function TrendChart({ serie }) {
  const { t } = useI18n();
  const n = serie.length;
  const leads = serie.map((s) => s.leads);
  const llamadas = serie.map((s) => s.llamadas);
  const cierres = serie.map((s) => s.cierres);
  const tope = topeEscala(Math.max(...leads, ...llamadas, ...cierres, 0));
  const ancho = 660 / Math.max(n, 1);
  const X = (i) => 44 + ancho * (i + 0.5);
  const Y = (v) => 260 - (v / tope) * 230;
  const last = n - 1;
  const line = (arr) => arr.map((v, i) => X(i) + ',' + Y(v)).join(' ');
  const marcas = Array.from({ length: 6 }, (_, i) => Math.round((tope / 5) * i));

  return (
    <svg
      role="img"
      aria-label={t('res.chartAria', { desde: serie[0]?.mesCorto, hasta: serie[last]?.mesCorto, l0: leads[0], l1: leads[last], c0: llamadas[0], c1: llamadas[last] })}
      viewBox="0 0 720 300"
      className="block h-auto w-full font-sans"
    >
      {marcas.map((v) => (
        <g key={v}>
          <line x1="44" x2="704" y1={Y(v)} y2={Y(v)} stroke="#E3EEE4" strokeWidth="1" />
          <text x="34" y={Y(v) + 4} textAnchor="end" fontSize="11" fill="#4A6364">
            {v}
          </text>
        </g>
      ))}
      {cierres.map((c, i) =>
        c > 0 ? (
          <g key={i}>
            <rect x={X(i) - 11} y={Y(c)} width="22" height={260 - Y(c)} rx="4" fill="#DDBD62">
              <title>{`${t('res.closes')}: ${c}`}</title>
            </rect>
            <text x={X(i)} y={Y(c) - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="#7A5A10">
              {c}
            </text>
          </g>
        ) : null,
      )}
      <polyline points={line(leads)} fill="none" stroke="#123638" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={line(llamadas)} fill="none" stroke="#995837" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {serie.map((s, i) => (
        <g key={s.id}>
          <circle cx={X(i)} cy={Y(s.leads)} r="5" fill="#FFFFFF" stroke="#123638" strokeWidth="2.5">
            <title>{`${s.mesCorto}: ${s.leads} leads`}</title>
          </circle>
          <circle cx={X(i)} cy={Y(s.llamadas)} r="5" fill="#FFFFFF" stroke="#995837" strokeWidth="2.5">
            <title>{`${s.mesCorto}: ${s.llamadas} ${t('res.calls').toLowerCase()}`}</title>
          </circle>
          <text x={X(i)} y="292" textAnchor="middle" fontSize="12" fill="#4A6364">
            {s.mesCorto}
          </text>
        </g>
      ))}
      {n > 0 && (
        <>
          <text x={X(last) - 4} y={Y(leads[last]) - 12} textAnchor="end" fontSize="13" fontWeight="600" fill="#123638">
            {leads[last]}
          </text>
          <text x={X(last) - 4} y={Y(llamadas[last]) - 12} textAnchor="end" fontSize="13" fontWeight="600" fill="#995837">
            {llamadas[last]}
          </text>
        </>
      )}
    </svg>
  );
}
