import { useNavigate, useSearchParams } from 'react-router-dom';
import { ANCLA_AGENDA } from '../../lib/contacto';

const ID_AGENDA = ANCLA_AGENDA.slice(1);

/**
 * Lleva a la agenda del pie (#agendar-sesion) de la página actual con el tema «Compra de café verde» ya elegido.
 * pedido (opcional): { lote, sacos, entrega } desde «Tu pedido»; la agenda lo lee de ?tema=cafe&lote=&sacos=&entrega=.
 *
 * El desplazamiento se hace aquí y no se deja solo al ancla de la URL: al salir de «Tu pedido» el panel tenía la
 * página bloqueada (overflow hidden) y el salto automático de ScrollAlNavegar se perdía; el botón no parecía hacer nada.
 */
export function useAgendaCafe() {
  const navigate = useNavigate();
  const [actuales] = useSearchParams();
  return (pedido) => {
    // Se conservan los parámetros de la página (p. ej. ?proceso=natural en /cafe-verde): si se borraban, el filtro
    // volvía a «todos», el inventario crecía mientras bajaba la página y el desplazamiento se quedaba corto.
    const q = new URLSearchParams(actuales);
    ['lote', 'sacos', 'entrega'].forEach((k) => q.delete(k));
    q.set('tema', 'cafe');
    if (pedido?.lote) q.set('lote', pedido.lote.id);
    if (pedido?.sacos) q.set('sacos', String(pedido.sacos));
    if (pedido?.entrega) q.set('entrega', pedido.entrega);
    navigate({ search: `?${q}`, hash: ANCLA_AGENDA });
    // Se espera a que el panel suelte la página (y a que la agenda pinte el pedido) antes de bajar
    setTimeout(() => {
      const el = document.getElementById(ID_AGENDA);
      if (el) bajarA(el);
    }, 120);
  };
}

/**
 * Baja hasta el elemento y, si al terminar no quedó ahí, corrige. La primera vez que se visita la página las imágenes
 * (carga diferida) aún no existen: aparecen mientras la página baja, la empujan hacia abajo y el desplazamiento suave
 * se quedaba corto, en medio de los lotes. La segunda vez ya estaban cargadas y sí llegaba.
 */
function bajarA(el) {
  const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let intentos = 0;
  let cancelado = false;
  const cancelar = () => {
    cancelado = true;
  };
  // Si la persona mueve la página por su cuenta, no se le pelea el scroll
  const eventos = ['wheel', 'touchstart', 'keydown'];
  eventos.forEach((e) => window.addEventListener(e, cancelar, { once: true, passive: true }));
  const terminar = () => eventos.forEach((e) => window.removeEventListener(e, cancelar));

  const ir = (behavior) => el.scrollIntoView({ behavior, block: 'start' });
  const revisar = () => {
    if (cancelado) return terminar();
    const margen = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const desvio = Math.abs(el.getBoundingClientRect().top - margen);
    const alFinal = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (desvio > 4 && !alFinal && intentos++ < 5) {
      ir('auto');
      setTimeout(revisar, 300);
    } else terminar();
  };
  ir(suave ? 'smooth' : 'auto');
  setTimeout(revisar, suave ? 900 : 300);
}
