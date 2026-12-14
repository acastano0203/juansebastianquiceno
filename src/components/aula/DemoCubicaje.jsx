import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'motion/react';

// Ilustración animada del Cubicaje para el inicio del aula: un contenedor en perspectiva isométrica
// que se va llenando de cajas desde el fondo hacia la puerta, con el % de ocupación subiendo a la par.
// Es decorativa (aria-hidden): el texto de la tarjeta explica la herramienta.
// Solo se repite mientras está en pantalla, y con "reducir movimiento" se muestra quieta y llena.

const L = 5; // largo del contenedor, en cajas (eje x: del fondo a la puerta)
const W = 2; // ancho (eje y)
const H = 3; // alto (eje z)
const CARGADAS = 26; // de L*W*H = 30 espacios → 87 % de ocupación
const U = 24; // tamaño de una caja en px
const C = Math.cos(Math.PI / 6);
const PAUSA = 0.11; // segundos entre caja y caja
const CICLO = 7200; // ms de cada vuelta completa

const p = (x, y, z) => [(x - y) * C * U, (x + y) * 0.5 * U - z * U];
const pts = (...v) => v.map((q) => p(...q).map((n) => n.toFixed(1)).join(',')).join(' ');

// Dos productos, como en un despacho real: cajas kraft (dorado) y sacos/cajas verdes
const TONOS = [
  { top: '#EDD592', izq: '#DDBD62', der: '#B8973F' },
  { top: '#D3E9D3', izq: '#B8D8B8', der: '#8FBB8F' },
];

// Orden de carga: del fondo (x=0) hacia la puerta, de abajo hacia arriba
const ESPACIOS = [];
for (let x = 0; x < L; x++) for (let z = 0; z < H; z++) for (let y = 0; y < W; y++) ESPACIOS.push({ x, y, z });
const CAJAS = ESPACIOS.slice(0, CARGADAS).map((c, i) => ({ ...c, orden: i, tono: TONOS[c.x >= 3 ? 1 : 0] }));
// Para pintar, las de atrás primero (algoritmo del pintor en isométrico)
const PINTAR = [...CAJAS].sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z) || a.z - b.z);

function Caja({ x, y, z, tono }) {
  const g = 0.06; // separación entre cajas
  const [x0, y0, z0, x1, y1, z1] = [x + g, y + g, z, x + 1 - g, y + 1 - g, z + 1 - g * 1.5];
  return (
    <>
      <polygon points={pts([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1])} fill={tono.izq} />
      <polygon points={pts([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1])} fill={tono.der} />
      <polygon points={pts([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])} fill={tono.top} />
      {/* cinta de la caja */}
      <polyline points={pts([x0 + (x1 - x0) / 2, y0, z1], [x0 + (x1 - x0) / 2, y1, z1], [x0 + (x1 - x0) / 2, y1, z0 + 0.55])} fill="none" stroke="rgba(18,54,56,0.18)" strokeWidth="1.5" />
    </>
  );
}

export default function DemoCubicaje({ etiquetaContenedor, etiquetaOcupacion, etiquetaCajas }) {
  const ref = useRef(null);
  const enVista = useInView(ref, { amount: 0.4 });
  const quieto = useReducedMotion();
  const [arranco, setArranco] = useState(false); // la primera vez que entra en pantalla
  const [ciclo, setCiclo] = useState(0);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (enVista) setArranco(true);
  }, [enVista]);

  // Una vuelta nueva cada CICLO ms, solo mientras se ve
  useEffect(() => {
    if (quieto || !arranco || !enVista) return undefined;
    const id = setInterval(() => setCiclo((c) => c + 1), CICLO);
    return () => clearInterval(id);
  }, [quieto, arranco, enVista]);

  // El contador acompaña la caída de las cajas (en las vueltas siguientes espera a que se vaya la carga anterior)
  useEffect(() => {
    if (quieto) return setN(CARGADAS);
    if (!arranco) return undefined;
    setN(0);
    const ctrl = animate(0, CARGADAS, {
      duration: CARGADAS * PAUSA,
      delay: ciclo === 0 ? 0.35 : 0.75,
      ease: 'linear',
      onUpdate: (v) => setN(Math.floor(v)),
    });
    return () => ctrl.stop();
  }, [ciclo, quieto, arranco]);

  const visible = quieto || arranco;
  const pct = Math.round((n / (L * W * H)) * 100);
  const [minX, maxX] = [p(0, W, 0)[0] - 10, p(L, 0, 0)[0] + 10];
  const [minY, maxY] = [p(0, 0, H)[1] - 24, p(L, W, 0)[1] + 10];
  const costillas = Array.from({ length: L * 2 - 1 }, (_, i) => (i + 1) / 2);

  return (
    <div ref={ref} className="relative flex flex-col items-center gap-4" aria-hidden="true">
      {/* halo de fondo */}
      <div className="pointer-events-none absolute inset-x-6 top-10 bottom-16 rounded-full bg-gold/15 blur-3xl" />
      <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className="relative w-full max-w-[340px] overflow-visible">
        {/* piso y paredes del fondo */}
        <polygon points={pts([0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0])} fill="#0d2a2c" />
        <polygon points={pts([0, 0, 0], [L, 0, 0], [L, 0, H], [0, 0, H])} fill="#1c4a4c" />
        <polygon points={pts([0, 0, 0], [0, W, 0], [0, W, H], [0, 0, H])} fill="#2c5e60" />
        {costillas.map((x) => (
          <line key={x} x1={p(x, 0, 0)[0]} y1={p(x, 0, 0)[1]} x2={p(x, 0, H)[0]} y2={p(x, 0, H)[1]} stroke="rgba(255,255,255,0.07)" strokeWidth="2" />
        ))}

        <AnimatePresence mode="wait">
          <motion.g key={ciclo} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
            {PINTAR.map((c) => (
              <motion.g
                key={`${c.x}-${c.y}-${c.z}`}
                initial={quieto ? false : { opacity: 0, y: -46 }}
                animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: -46 }}
                transition={{ delay: 0.35 + c.orden * PAUSA, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                <Caja {...c} />
              </motion.g>
            ))}
          </motion.g>
        </AnimatePresence>

        {/* aristas del frente: el contenedor se ve "de cristal" para mostrar la carga */}
        <g fill="none" stroke="#B8D8B8" strokeOpacity="0.55" strokeWidth="1.4" strokeLinejoin="round">
          <polyline points={pts([0, W, 0], [L, W, 0], [L, 0, 0])} />
          <polyline points={pts([0, 0, H], [0, W, H], [L, W, H], [L, 0, H], [0, 0, H])} />
          <line x1={p(0, W, 0)[0]} y1={p(0, W, 0)[1]} x2={p(0, W, H)[0]} y2={p(0, W, H)[1]} />
          <line x1={p(L, W, 0)[0]} y1={p(L, W, 0)[1]} x2={p(L, W, H)[0]} y2={p(L, W, H)[1]} />
          <line x1={p(L, 0, 0)[0]} y1={p(L, 0, 0)[1]} x2={p(L, 0, H)[0]} y2={p(L, 0, H)[1]} />
        </g>
      </svg>

      <div className="relative flex w-full max-w-[320px] flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm">
        <div className="flex items-baseline justify-between gap-3 text-[12.5px] text-pale">
          <span className="font-semibold text-white">{etiquetaContenedor}</span>
          <span>{etiquetaCajas(n)}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gold transition-[width] duration-150 ease-linear" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-baseline justify-between text-[12.5px] text-pale">
          <span>{etiquetaOcupacion}</span>
          <span className="font-serif text-[20px] leading-none font-semibold text-gold tabular-nums">{pct} %</span>
        </div>
      </div>
    </div>
  );
}
