import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bean } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { LOTES, RUTA_CAFE_VERDE } from '../../config/cafeVerde';
import TarjetaLote from '../cafe/TarjetaLote';
import PanelPedido from '../cafe/PanelPedido';
import { useAgendaCafe } from '../cafe/useAgendaCafe';
import { ButtonLink, classes } from '../ui/Button';
import { ArrowRight } from '../ui/Icons';
import { Elemento, Grupo } from '../ui/Aparecer';

// Bloque de la portada: presenta la herramienta de compra de café verde de forma simple (3 lotes destacados)
// y lleva a /cafe-verde (inventario completo). «Ver precio de mi pedido» abre el panel «Tu pedido» aquí mismo y
// «Agendar para reservar» baja a la agenda del pie. La etiqueta del proceso (o doble clic) abre /cafe-verde filtrado por ese proceso.
// En celular las tarjetas se deslizan de lado.
export default function CafeVerdeDestacado() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const destacados = LOTES.filter((l) => l.destacado).slice(0, 3);
  const agendar = useAgendaCafe();
  const [abierto, setAbierto] = useState(null);
  const cerrar = useCallback(() => setAbierto(null), []);
  const verProceso = (p) => navigate(`${RUTA_CAFE_VERDE}?proceso=${p}#lotes`);

  return (
    <section id="cafe-verde" className="relative overflow-hidden bg-white">
      <Bean aria-hidden="true" strokeWidth={0.6} className="pointer-events-none absolute -top-10 -left-16 size-[260px] -rotate-12 text-sage opacity-40" />
      <div className="relative mx-auto flex max-w-[1240px] flex-col gap-10 px-[22px] py-14 md:px-10 md:py-20">
        <Grupo className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="flex max-w-[640px] flex-col gap-4">
            <Elemento as="span" className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] text-clay uppercase md:text-[13px] md:tracking-[0.14em]">
              <span className="size-2 animate-pulse rounded-full bg-good" aria-hidden="true" />
              {t('cafe.portada.eyebrow')}
            </Elemento>
            <Elemento as="h2" className="m-0 font-serif text-[32px] leading-[1.08] font-semibold tracking-[-0.015em] text-balance md:text-[44px]">
              {t('cafe.portada.titulo1')}
              <em className="font-normal text-clay italic">{t('cafe.portada.tituloEm')}</em>
            </Elemento>
            <Elemento as="p" className="m-0 text-base leading-[1.6] text-muted md:text-[17px]">
              {t('cafe.portada.intro')}
            </Elemento>
          </div>
          <Elemento className="flex flex-col gap-3 sm:flex-row md:flex-none">
            <ButtonLink to={RUTA_CAFE_VERDE} variant="gold" size="lg" lift>
              {t('cafe.portada.verTodos', { n: LOTES.length })}
              <ArrowRight />
            </ButtonLink>
            <button type="button" onClick={() => agendar()} className={classes({ variant: 'outline-ink', size: 'lg' })}>
              {t('cafe.solicitar')}
            </button>
          </Elemento>
        </Grupo>

        <Grupo
          as="ul"
          pausa={0.1}
          className="-mx-[22px] my-0 flex list-none snap-x snap-mandatory gap-4 overflow-x-auto px-[22px] pb-3 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0"
        >
          {destacados.map((lote) => (
            <Elemento as="li" key={lote.id} className="w-[82%] max-w-[340px] flex-none snap-start md:w-auto md:max-w-none">
              <TarjetaLote lote={lote} onPedir={setAbierto} onProceso={verProceso} compacto />
            </Elemento>
          ))}
        </Grupo>
      </div>
      <PanelPedido
        lote={abierto}
        onCerrar={cerrar}
        onReservar={(pedido) => {
          setAbierto(null);
          agendar(pedido);
        }}
      />
    </section>
  );
}
