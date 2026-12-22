import { Link, useOutletContext } from 'react-router-dom';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Award01Icon, Clock01Icon, Notebook01Icon, PlayCircleIcon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { ButtonLink } from '../../components/ui/Button';
import Temario, { rutaPaso } from '../../components/aula/Temario';
import { Animaciones, Aparecer } from '../../components/ui/Aparecer';
import TarjetaHerramientas from '../../components/aula/TarjetaHerramientas';
import { duracionTotal, pasoSiguiente } from '../../lib/curso';
import { ProximaSesion } from './Cohortes';

const COLUMNAS = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4' };

// Anillo de avance del curso: se dibuja al entrar a la página
function AnilloAvance({ valor, texto }) {
  const r = 52;
  return (
    <div className="relative grid size-[150px] flex-none place-items-center self-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-mist-3)" strokeWidth="10" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="var(--color-gold)"
          strokeWidth="10"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.max(valor, 0.5) / 100, opacity: valor > 0 ? 1 : 0 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        />
      </svg>
      <div className="flex flex-col items-center" role="progressbar" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100} aria-label={`${valor}% ${texto}`}>
        <span className="font-serif text-[34px] leading-none font-semibold">{valor}%</span>
        <span className="mt-1 text-[12px] text-muted">{texto}</span>
      </div>
    </div>
  );
}

// Portada del aula: saludo, avance con la siguiente lección, las herramientas (Cubicaje destacado) y el temario.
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
    <Animaciones>
      <div className="mx-auto flex max-w-[960px] flex-col gap-10">
        <Aparecer as="section" className="relative overflow-hidden rounded-[28px_28px_28px_6px] bg-white">
          <div className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-sage/25 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-7 p-6 md:flex-row md:items-center md:justify-between md:gap-10 md:p-9">
            <div className="flex min-w-0 flex-1 flex-col gap-5">
              <div className="flex flex-col gap-2">
                <h1 className="m-0 font-serif text-[34px] leading-[1.05] font-semibold md:text-[44px]">{t('aula.inicio.hola', { nombre: alumno.nombre.split(' ')[0] })}</h1>
                <p className="m-0 text-[15px] text-muted">
                  {t('aula.inicio.sub')}
                  {pasos.length > 0 && ` · ${t('aula.inicio.lecciones', { n: nLecciones })}${nTests ? ` · ${t('aula.inicio.tests', { n: nTests })}` : ''}`}
                </p>
              </div>
              {pasos.length === 0 ? (
                <p className="m-0 rounded-2xl bg-mist p-5 text-[15px] leading-[1.6] text-muted">{t('aula.vacio')}</p>
              ) : terminado ? (
                <p className="m-0 rounded-2xl bg-[#DDF1E2] p-4 text-[15px] text-good">{t('aula.inicio.terminado')}</p>
              ) : (
                siguiente && (
                  <div className="flex flex-col gap-4 rounded-2xl bg-mist p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="grid size-12 flex-none place-items-center rounded-[0_20px_0_20px] bg-ink text-gold">
                        <HugeiconsIcon icon={siguiente.tipo === 'leccion' ? PlayCircleIcon : Award01Icon} size={22} aria-hidden="true" />
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-[11px] font-bold tracking-[0.1em] text-clay uppercase">
                          {siguiente.tipo === 'leccion' ? x.siguienteLeccion : x.siguienteTest}
                          {siguiente.tipo === 'leccion' && ` · ${t('aula.leccion', { n: siguiente.numero })}`}
                        </span>
                        <span className="truncate text-[16px] font-semibold">{siguiente.dato.titulo}</span>
                        {siguiente.tipo === 'leccion' && siguiente.dato.duracion_min > 0 && (
                          <span className="text-[13px] text-muted">{t('aula.min', { n: siguiente.dato.duracion_min })}</span>
                        )}
                      </span>
                    </div>
                    <ButtonLink to={rutaPaso(siguiente)} variant="gold" size="lg" lift className="flex-none self-start sm:self-auto" aria-label={empezo ? t('aula.inicio.continuar', { titulo: siguiente.dato.titulo }) : t('aula.inicio.empezar')}>
                      {empezo ? x.continuarCorto : x.empezarCorto}
                      <HugeiconsIcon icon={ArrowRight01Icon} size={18} aria-hidden="true" />
                    </ButtonLink>
                  </div>
                )
              )}
            </div>
            {pasos.length > 0 && <AnilloAvance valor={ctx.avance} texto={x.completado} />}
          </div>

          {pasos.length > 0 && (
            <ul className={'relative m-0 grid list-none grid-cols-2 border-t border-line-2 p-0 ' + COLUMNAS[tarjetas.length]}>
              {tarjetas.map((c, i) => {
                const cuerpo = (
                  <>
                    <span className="flex size-9 flex-none items-center justify-center rounded-xl bg-mist-3 text-ink">
                      <HugeiconsIcon icon={c.icono} size={18} aria-hidden="true" />
                    </span>
                    <span className="flex flex-col">
                      <span className="font-serif text-[22px] leading-none font-semibold">{c.valor}</span>
                      <span className="mt-1 text-[12.5px] text-muted">{c.texto}</span>
                    </span>
                  </>
                );
                const clase = 'flex h-full items-center gap-3 px-5 py-4 md:px-6';
                const borde = 'border-line-2' + (i % 2 === 1 ? ' border-l' : '') + (i >= 2 ? ' border-t md:border-t-0' : '') + (i > 0 ? ' md:border-l' : '');
                return (
                  <li key={c.texto} className={borde}>
                    {c.to ? (
                      <Link to={c.to} className={clase + ' text-ink no-underline transition-colors hover:bg-mist'}>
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
        </Aparecer>

        {/* Próxima sesión presencial o en vivo de sus cohortes (no aparece si no tiene ninguna por venir) */}
        {ctx.cohortes?.length > 0 && (
          <Aparecer retraso={0.05}>
            <ProximaSesion cohortes={ctx.cohortes} compacta />
          </Aparecer>
        )}

        <Aparecer retraso={0.1}>
          <TarjetaHerramientas alumno={alumno} />
        </Aparecer>

        {pasos.length > 0 && (
          <Aparecer as="section" className="flex flex-col gap-3">
            <h2 className="m-0 font-serif text-[24px] font-semibold">{t('aula.temario')}</h2>
            <div className="rounded-2xl bg-white p-2">
              <Temario pasos={pasos} mejores={ctx.mejores} />
            </div>
          </Aparecer>
        )}
      </div>
    </Animaciones>
  );
}
