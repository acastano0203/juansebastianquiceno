import { useOutletContext } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { ButtonLink } from '../../components/ui/Button';
import Temario, { BarraAvance, rutaPaso } from '../../components/aula/Temario';
import { pasoSiguiente } from '../../lib/curso';

// Portada del aula: saludo, avance, botón para seguir donde iba y el temario completo.
export default function Inicio() {
  const { t } = useI18n();
  const ctx = useOutletContext();
  const { pasos, alumno } = ctx;
  const siguiente = pasoSiguiente(pasos);
  const empezo = pasos.some((p) => p.hecho);
  const terminado = pasos.length > 0 && pasos.every((p) => p.hecho);
  const nLecciones = pasos.filter((p) => p.tipo === 'leccion').length;
  const nTests = pasos.length - nLecciones;

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-8">
      <section className="flex flex-col gap-5 rounded-[28px_28px_28px_6px] bg-white p-6 md:p-8">
        <div className="flex flex-col gap-1.5">
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold md:text-[40px]">{t('aula.inicio.hola', { nombre: alumno.nombre.split(' ')[0] })}</h1>
          <p className="m-0 text-[15px] text-muted">
            {t('aula.inicio.sub')}
            {pasos.length > 0 && ` · ${t('aula.inicio.lecciones', { n: nLecciones })}${nTests ? ` · ${t('aula.inicio.tests', { n: nTests })}` : ''}`}
          </p>
        </div>
        {pasos.length === 0 ? (
          <p className="m-0 rounded-2xl bg-mist p-5 text-[15px] leading-[1.6] text-muted">{t('aula.vacio')}</p>
        ) : (
          <>
            <BarraAvance valor={ctx.avance} etiqueta={t('aula.inicio.avance', { n: ctx.avance })} />
            {terminado ? (
              <p className="m-0 rounded-2xl bg-[#DDF1E2] p-4 text-[15px] text-good">{t('aula.inicio.terminado')}</p>
            ) : (
              siguiente && (
                <ButtonLink to={rutaPaso(siguiente)} variant="gold" size="lg" lift className="self-start text-left">
                  {empezo ? t('aula.inicio.continuar', { titulo: siguiente.dato.titulo }) : t('aula.inicio.empezar')}
                  <HugeiconsIcon icon={ArrowRight01Icon} size={18} aria-hidden="true" />
                </ButtonLink>
              )
            )}
          </>
        )}
      </section>

      {pasos.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="m-0 font-serif text-[24px] font-semibold">{t('aula.temario')}</h2>
          <div className="rounded-2xl bg-white p-2">
            <Temario pasos={pasos} mejores={ctx.mejores} />
          </div>
        </section>
      )}
    </div>
  );
}
