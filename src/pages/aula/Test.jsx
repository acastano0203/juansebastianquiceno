import { useState } from 'react';
import { Navigate, useOutletContext, useParams } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Cancel01Icon, Refresh01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { Button, ButtonLink } from '../../components/ui/Button';
import { ConTemario, rutaPaso } from '../../components/aula/Temario';
import { enviarTest } from '../../services/aula';
import { Bloqueado, Navegacion } from './Leccion';

// Test intermedio: la calificación la hace la base (aula_enviar_test); el navegador nunca ve la respuesta correcta.
function Cuestionario({ ctx, paso, indice }) {
  const { t } = useI18n();
  const x = t('aula.prueba');
  const test = paso.dato;
  const [respuestas, setRespuestas] = useState(() => test.preguntas.map(() => null));
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const mejor = ctx.mejores[test.id];
  const completo = respuestas.every((r) => r !== null);
  const siguiente = ctx.pasos[indice + 1];

  const enviar = async (e) => {
    e.preventDefault();
    if (!completo) return setError(x.faltan);
    setEnviando(true);
    setError(null);
    try {
      const r = await enviarTest(test.id, respuestas);
      setResultado(r);
      ctx.registrarIntento(test.id, r);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError(x.error);
    }
    setEnviando(false);
  };

  const reintentar = () => {
    setResultado(null);
    setRespuestas(test.preguntas.map(() => null));
  };

  return (
    <>
      <header className="flex flex-col gap-2 rounded-2xl bg-white p-5 md:p-6">
        <span className="text-[13px] font-semibold tracking-[0.1em] text-clay uppercase">{x.eyebrow.replace('{n}', paso.numero)}</span>
        <h1 className="m-0 font-serif text-[28px] leading-[1.15] font-semibold md:text-[34px]">{test.titulo}</h1>
        {test.descripcion && <p className="m-0 text-[15px] leading-[1.6] whitespace-pre-line text-muted">{test.descripcion}</p>}
        <p className="m-0 text-sm text-muted">
          {t('aula.prueba.instrucciones', { n: test.preguntas.length, min: test.nota_minima })} {test.obligatorio && x.obligatorio}
        </p>
        {mejor && !resultado && <p className="m-0 text-sm font-semibold">{t('aula.prueba.mejor', { p: mejor.puntaje, n: mejor.intentos })}</p>}
      </header>

      {resultado && (
        <div role="status" className={'flex flex-col gap-3 rounded-2xl p-5 md:p-6 ' + (resultado.aprobado ? 'bg-[#DDF1E2]' : 'bg-clay-bg')}>
          <p className={'m-0 font-serif text-[24px] font-semibold ' + (resultado.aprobado ? 'text-good' : 'text-clay-ink')}>
            {resultado.aprobado ? t('aula.prueba.aprobado', { p: resultado.puntaje }) : t('aula.prueba.reprobado', { p: resultado.puntaje, min: test.nota_minima })}
          </p>
          <p className="m-0 text-[15px]">
            {t('aula.prueba.detalle', { b: resultado.buenas, t: resultado.total })} {!resultado.aprobado && x.repasar}
          </p>
          <div className="flex flex-wrap gap-3">
            {resultado.aprobado && siguiente ? (
              <ButtonLink to={rutaPaso(siguiente)} variant="ink" size="md">
                {x.continuar}
                <HugeiconsIcon icon={ArrowRight01Icon} size={18} aria-hidden="true" />
              </ButtonLink>
            ) : null}
            <Button variant={resultado.aprobado ? 'outline' : 'ink'} size="md" onClick={reintentar}>
              <HugeiconsIcon icon={Refresh01Icon} size={16} aria-hidden="true" />
              {x.reintentar}
            </Button>
          </div>
        </div>
      )}

      <form onSubmit={enviar} className="flex flex-col gap-4">
        {test.preguntas.map((p, i) => {
          const acierto = resultado?.aciertos?.[i];
          return (
            <fieldset key={i} className="m-0 flex flex-col gap-3 rounded-2xl border-0 bg-white p-5 md:p-6" disabled={!!resultado}>
              <legend className="float-left mb-1 w-full p-0">
                <span className="block text-[12px] font-semibold tracking-[0.08em] text-muted uppercase">{t('aula.prueba.pregunta', { n: i + 1, total: test.preguntas.length })}</span>
                <span className="mt-1 block text-[17px] leading-[1.45] font-semibold">{p.texto}</span>
              </legend>
              <div className="flex flex-col gap-2">
                {p.opciones.map((o, j) => (
                  <label
                    key={j}
                    className={
                      'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] px-4 py-2.5 text-[15px] has-[:checked]:border-ink has-[:checked]:bg-mist has-[:disabled]:cursor-default ' +
                      'border-line'
                    }
                  >
                    <input
                      type="radio"
                      name={`p${i}`}
                      className="size-4 flex-none accent-[var(--color-ink)]"
                      checked={respuestas[i] === j}
                      onChange={() => setRespuestas((r) => r.map((v, k) => (k === i ? j : v)))}
                    />
                    {o}
                  </label>
                ))}
              </div>
              {resultado && (
                <p className={'m-0 flex items-center gap-1.5 text-sm font-semibold ' + (acierto ? 'text-good' : 'text-clay-ink')}>
                  <HugeiconsIcon icon={acierto ? Tick02Icon : Cancel01Icon} size={16} aria-hidden="true" />
                  {acierto ? x.correcta : x.incorrecta}
                </p>
              )}
            </fieldset>
          );
        })}
        {!resultado && (
          <>
            {error && (
              <p role="alert" className="m-0 rounded-[14px] bg-clay-bg px-4 py-3 text-sm text-clay-ink">
                {error}
              </p>
            )}
            <Button type="submit" variant="gold" size="lg" disabled={enviando} className="self-start">
              {enviando ? x.enviando : x.enviar}
            </Button>
          </>
        )}
      </form>
    </>
  );
}

export default function Test() {
  const { id } = useParams();
  const ctx = useOutletContext();
  const indice = ctx.pasos.findIndex((p) => p.id === id && p.tipo === 'test');
  if (indice < 0) return <Navigate to="/aula" replace />;
  const paso = ctx.pasos[indice];
  return (
    <ConTemario ctx={ctx}>
      {paso.bloqueado ? (
        <Bloqueado pasos={ctx.pasos} indice={indice} />
      ) : (
        <>
          <Cuestionario key={paso.id} ctx={ctx} paso={paso} indice={indice} />
          <Navegacion pasos={ctx.pasos} indice={indice} />
        </>
      )}
    </ConTemario>
  );
}
