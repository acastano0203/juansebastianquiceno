import { Link, useOutletContext } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Award01Icon, Clock01Icon, Notebook01Icon, PlayCircleIcon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { ButtonLink } from '../../components/ui/Button';
import Temario, { BarraAvance, rutaPaso } from '../../components/aula/Temario';
import TarjetaHerramientas from '../../components/aula/TarjetaHerramientas';
import { duracionTotal, pasoSiguiente } from '../../lib/curso';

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
  const vistas = pasos.filter((p) => p.tipo === 'leccion' && p.hecho).length;
  const aprobados = pasos.filter((p) => p.tipo === 'test' && p.hecho).length;
  const minutos = pasos.reduce((n, p) => n + (p.tipo === 'leccion' ? p.dato.duracion_min || 0 : 0), 0);
  const x = t('aula.inicio');
  const tarjetas = [
    { icono: PlayCircleIcon, valor: `${vistas}/${nLecciones}`, texto: x.statLecciones },
    nTests > 0 && { icono: Award01Icon, valor: `${aprobados}/${nTests}`, texto: x.statTests },
    minutos > 0 && { icono: Clock01Icon, valor: duracionTotal(minutos), texto: x.statDuracion },
    { icono: Notebook01Icon, valor: String(ctx.apuntes.length), texto: x.statApuntes, to: '/aula/apuntes' },
  ].filter(Boolean);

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
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-4">
          {tarjetas.map((c) => {
            const cuerpo = (
              <>
                <span className="flex size-10 items-center justify-center rounded-xl bg-mist-3 text-ink">
                  <HugeiconsIcon icon={c.icono} size={20} aria-hidden="true" />
                </span>
                <span className="font-serif text-[26px] leading-none font-semibold">{c.valor}</span>
                <span className="text-[13px] text-muted">{c.texto}</span>
              </>
            );
            const clase = 'flex h-full flex-col gap-3 rounded-2xl bg-white p-4 md:p-5';
            return (
              <li key={c.texto}>
                {c.to ? (
                  <Link to={c.to} className={clase + ' text-ink no-underline transition-shadow hover:shadow-[0_0_0_1.5px_var(--color-ink)]'}>
                    {cuerpo}
                  </Link>
                ) : (
                  <div className={clase}>{cuerpo}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <TarjetaHerramientas alumno={alumno} />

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
