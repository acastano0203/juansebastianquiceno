import { useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { Download04Icon, UserGroupIcon, Video01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { Animaciones, Aparecer } from '../../components/ui/Aparecer';
import SesionCohorte, { cuandoEs, LugarSesion, useHorario } from '../../components/aula/SesionCohorte';
import BotonCalendario, { marcarAgendadas } from '../../components/aula/BotonCalendario';
import { archivoIcs, estadoSesion, ordenarSesiones, proximaSesion } from '../../lib/cohortes';

function descargarIcs(cohorte) {
  const url = URL.createObjectURL(new Blob([archivoIcs(cohorte, cohorte.sesiones)], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${cohorte.nombre.replace(/[^\w\- ]+/g, '').trim() || 'cohorte'}.ics` });
  a.click();
  marcarAgendadas(cohorte.sesiones.filter((s) => estadoSesion(s) !== 'pasada'));
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Tarjeta destacada con la próxima sesión (también la usa el inicio del aula). */
export function ProximaSesion({ cohortes, compacta = false }) {
  const { t } = useI18n();
  const x = t('aula.cohortes');
  const horario = useHorario();
  const prox = useMemo(() => {
    const todas = cohortes.flatMap((c) => c.sesiones.map((s) => ({ s, c })));
    const s = proximaSesion(todas.map((v) => v.s));
    return s ? todas.find((v) => v.s === s) : null;
  }, [cohortes]);
  if (!prox) return null;
  const { s, c } = prox;
  const h = horario(s, c);

  return (
    <article className="relative overflow-hidden rounded-[28px_28px_28px_6px] bg-ink text-white">
      <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-ink-3/60 blur-3xl" aria-hidden="true" />
      <div className={'relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between ' + (compacta ? 'p-5 md:p-7' : 'p-6 md:p-9')}>
        <div className="flex min-w-0 flex-col gap-2.5">
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-gold/15 px-3 py-1 text-[11.5px] font-bold tracking-[0.1em] text-gold uppercase">
            {x.proxima} · {cuandoEs(s, t)}
          </span>
          <h2 className={'m-0 font-serif leading-[1.12] font-semibold ' + (compacta ? 'text-[22px] md:text-[26px]' : 'text-[26px] md:text-[32px]')}>{s.tema}</h2>
          <p className="m-0 text-[15px] text-pale">
            <span className="first-letter:uppercase">{h.fecha}</span> · {h.horas}
            {h.zona && <span className="text-sage"> ({h.zona})</span>}
            {h.enCohorte && <span className="block text-[13px] text-sage">{h.enCohorte}</span>}
          </p>
          <LugarSesion s={s} oscuro />
          <span className="text-[13px] text-sage">
            {c.nombre}
            {compacta && (
              <>
                {' · '}
                <Link to="/aula/cohortes" className="font-semibold text-white">
                  {x.verTodas}
                </Link>
              </>
            )}
          </span>
        </div>
        <div className="flex flex-none flex-wrap gap-2 md:flex-col md:items-stretch">
          {s.modalidad === 'en_vivo' && s.enlace && (
            <a href={s.enlace} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gold px-5 text-[15px] font-bold text-ink no-underline hover:brightness-105">
              <HugeiconsIcon icon={Video01Icon} size={18} aria-hidden="true" />
              {x.entrar}
            </a>
          )}
          <BotonCalendario
            s={s}
            cohorte={c}
            icono={18}
            claseAgendada="min-h-11 justify-center text-[14px] font-semibold text-sage"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-white/25 px-5 text-[15px] font-semibold text-white no-underline hover:border-white"
          />
        </div>
      </div>
    </article>
  );
}

// Cohortes del alumno: las sesiones presenciales o en vivo en las que el equipo lo programó (fecha, hora, tema y
// lugar o enlace). Las crea y asigna el equipo desde el panel (/admin/cohortes); aquí solo se consultan.
export default function Cohortes() {
  const { t } = useI18n();
  const x = t('aula.cohortes');
  const { cohortes = [], alumno } = useOutletContext();
  // Primero las que tienen sesiones por venir; las terminadas al final
  const lista = useMemo(
    () =>
      cohortes
        .map((c) => ({ ...c, sesiones: ordenarSesiones(c.sesiones), pendiente: c.sesiones.some((s) => estadoSesion(s) !== 'pasada') }))
        .sort((a, b) => Number(b.pendiente) - Number(a.pendiente) || new Date(b.creado_en) - new Date(a.creado_en)),
    [cohortes],
  );

  return (
    <Animaciones>
      <div className="mx-auto flex max-w-[960px] flex-col gap-8">
        <Aparecer className="flex flex-col gap-2">
          <h1 className="m-0 font-serif text-[34px] leading-[1.05] font-semibold md:text-[44px]">{x.titulo}</h1>
          <p className="m-0 max-w-[640px] text-[15px] leading-[1.6] text-muted">{x.sub}</p>
        </Aparecer>

        {!lista.length ? (
          <Aparecer className="flex flex-col items-start gap-3 rounded-[28px_28px_28px_6px] bg-white p-6 md:p-9">
            <span className="grid size-12 place-items-center rounded-[0_20px_0_20px] bg-mist-3 text-ink">
              <HugeiconsIcon icon={UserGroupIcon} size={22} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[18px] font-semibold">{alumno.equipo ? x.vacioEquipoT : x.vacioT}</h2>
            <p className="m-0 max-w-[560px] text-[15px] leading-[1.6] text-muted">{alumno.equipo ? x.vacioEquipo : x.vacio}</p>
          </Aparecer>
        ) : (
          <>
            <Aparecer>
              <ProximaSesion cohortes={lista} />
            </Aparecer>
            {lista.map((c, i) => (
              <Aparecer key={c.id} as="section" retraso={0.05 * i} className="flex flex-col gap-3" aria-labelledby={`coh-${c.id}`}>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <h2 id={`coh-${c.id}`} className="m-0 font-serif text-[24px] leading-[1.15] font-semibold">
                      {c.nombre}
                    </h2>
                    {c.descripcion && <p className="m-0 max-w-[640px] text-[14.5px] leading-[1.55] text-muted">{c.descripcion}</p>}
                  </div>
                  {c.pendiente && c.sesiones.length > 0 && (
                    <button
                      type="button"
                      onClick={() => descargarIcs(c)}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-line bg-white px-4 font-sans text-sm font-semibold text-ink hover:border-ink"
                    >
                      <HugeiconsIcon icon={Download04Icon} size={16} aria-hidden="true" />
                      {x.descargarIcs}
                    </button>
                  )}
                </div>
                <div className="rounded-2xl bg-white">
                  {c.sesiones.length ? (
                    <ul className="m-0 list-none p-0">
                      {c.sesiones.map((s, n) => (
                        <SesionCohorte key={s.id} s={s} numero={n + 1} cohorte={c} />
                      ))}
                    </ul>
                  ) : (
                    <p className="m-0 p-5 text-[15px] text-muted">{x.sinSesiones}</p>
                  )}
                </div>
              </Aparecer>
            ))}
          </>
        )}
      </div>
    </Animaciones>
  );
}
