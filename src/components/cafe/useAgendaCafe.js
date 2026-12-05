import { useNavigate } from 'react-router-dom';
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
  return (pedido) => {
    const q = new URLSearchParams({ tema: 'cafe' });
    if (pedido?.lote) q.set('lote', pedido.lote.id);
    if (pedido?.sacos) q.set('sacos', String(pedido.sacos));
    if (pedido?.entrega) q.set('entrega', pedido.entrega);
    navigate({ search: `?${q}`, hash: ANCLA_AGENDA });
    // Se espera a que el panel suelte la página (y a que la agenda pinte el pedido) antes de bajar
    setTimeout(() => {
      const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById(ID_AGENDA)?.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
    }, 120);
  };
}
