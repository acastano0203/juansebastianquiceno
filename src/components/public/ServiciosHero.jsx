import { Link } from 'react-router-dom';
import { BriefcaseBusiness, Coffee, GraduationCap } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { ANCLA_AGENDA } from '../../lib/contacto';
import { LOTES, RUTA_CAFE_VERDE } from '../../config/cafeVerde';
import { RUTA_CURSO_CAFE } from '../../config/cursoCafe';
import { ArrowRight } from '../ui/Icons';
import { Elemento, Grupo } from '../ui/Aparecer';

// «¿Qué necesitas?»: reemplaza las tres cifras sueltas del hero. Cada servicio dice para quién es, qué recibe,
// una prueba concreta y lleva al siguiente paso: la agenda con el tema ya elegido, los lotes o el curso.
// Los datos del café salen del inventario (config/cafeVerde.js): al cambiar los lotes, la tarjeta se actualiza sola.
function datosCafe() {
  const disponibles = LOTES.filter((l) => l.sacos > 0);
  const puntajes = disponibles.map((l) => l.puntaje);
  return { n: disponibles.length, max: Math.floor(Math.max(...puntajes)) };
}

const SERVICIOS = [
  // La agenda está al pie de la misma página: ?tema= la abre con el tema ya elegido
  { key: 'consultoria', Icono: BriefcaseBusiness, to: `/?tema=comex${ANCLA_AGENDA}` },
  { key: 'cafe', Icono: Coffee, to: RUTA_CAFE_VERDE },
  { key: 'curso', Icono: GraduationCap, to: RUTA_CURSO_CAFE },
];

export default function ServiciosHero() {
  const { t } = useI18n();
  const cafe = datosCafe();
  return (
    <div className="border-t border-ink-3 pt-8 pb-14 md:pt-10 md:pb-20">
      <div className="mb-6 flex flex-col gap-1 md:mb-7 md:flex-row md:items-baseline md:gap-4">
        <h2 className="m-0 font-serif text-[26px] leading-tight font-semibold text-white md:text-[30px]">{t('inicio.servicios.titulo')}</h2>
        <p className="m-0 text-[15px] text-pale">{t('inicio.servicios.sub')}</p>
      </div>
      <Grupo as="ul" pausa={0.08} className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3 md:gap-5">
        {SERVICIOS.map(({ key, Icono, to }) => {
          const s = (k, v) => t(`inicio.servicios.${key}.${k}`, v);
          return (
            <Elemento as="li" key={key} className="flex">
              <Link
                to={to}
                className="group flex w-full flex-col gap-3 rounded-[22px] border border-ink-3 bg-ink-2/90 p-5 text-left no-underline transition-colors hover:border-gold/70 hover:bg-ink-2 focus-visible:border-gold md:p-6"
              >
                <span className="flex items-center gap-3">
                  <span className="flex size-10 flex-none items-center justify-center rounded-full bg-gold/15 text-gold" aria-hidden="true">
                    <Icono size={20} strokeWidth={1.8} />
                  </span>
                  <span className="text-[12px] font-medium tracking-[0.08em] text-gold uppercase">{s('para')}</span>
                </span>
                <span className="font-serif text-[22px] leading-[1.15] font-semibold text-white">{s('t')}</span>
                <span className="text-[14.5px] leading-[1.5] text-pale">{s('d')}</span>
                <span className="mt-auto border-t border-ink-3 pt-3 text-[13px] font-semibold text-sage">{s('prueba', key === 'cafe' ? cafe : undefined)}</span>
                <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-gold">
                  {s('cta')}
                  <span className="transition-transform group-hover:translate-x-1">
                    <ArrowRight />
                  </span>
                </span>
              </Link>
            </Elemento>
          );
        })}
      </Grupo>
    </div>
  );
}
