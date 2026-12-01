import { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Comment01Icon, Delete02Icon, SentIcon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { Button } from '../ui/Button';
import { hilos } from '../../lib/curso';
import { borrarComentario, comentar, listarComentarios } from '../../services/aula';

export const fechaCorta = (iso, lang) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

const iniciales = (n = '') =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '·';

function Formulario({ placeholder, boton, onEnviar, onCancelar, autoFocus }) {
  const { t } = useI18n();
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(false);
  const enviar = async (e) => {
    e.preventDefault();
    if (!texto.trim()) return;
    setEnviando(true);
    setError(false);
    try {
      await onEnviar(texto);
      setTexto('');
    } catch {
      setError(true);
    }
    setEnviando(false);
  };
  return (
    <form onSubmit={enviar} className="flex flex-col gap-2">
      <textarea
        className="field min-h-[88px] resize-y py-3 leading-[1.5]"
        aria-label={placeholder}
        placeholder={placeholder}
        maxLength={2000}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        autoFocus={autoFocus}
      />
      {error && (
        <p role="alert" className="m-0 text-sm text-clay-ink">
          {t('aula.comentarios.error')}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="ink" size="md" disabled={!texto.trim() || enviando}>
          <HugeiconsIcon icon={SentIcon} size={16} aria-hidden="true" />
          {boton}
        </Button>
        {onCancelar && (
          <Button variant="outline" size="md" onClick={onCancelar}>
            {t('aula.comentarios.cancelar')}
          </Button>
        )}
      </div>
    </form>
  );
}

function Comentario({ c, puedeBorrar, onBorrar, children }) {
  const { t, lang } = useI18n();
  return (
    <article className="flex gap-3">
      <span aria-hidden="true" className={'flex size-9 flex-none items-center justify-center rounded-full text-[12px] font-semibold ' + (c.es_equipo ? 'bg-gold text-ink' : 'bg-mist-3 text-ink')}>
        {iniciales(c.autor_nombre)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
          <strong>{c.autor_nombre}</strong>
          {c.es_equipo && <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">{t('aula.comentarios.equipo')}</span>}
          <span className="text-muted">{fechaCorta(c.creado_en, lang)}</span>
        </div>
        <p className="m-0 text-[15px] leading-[1.6] break-words whitespace-pre-line">{c.texto}</p>
        <div className="flex gap-3">
          {children}
          {puedeBorrar && (
            <button
              type="button"
              onClick={() => window.confirm(t('aula.comentarios.confirmarBorrar')) && onBorrar(c.id)}
              className="flex min-h-9 cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[13px] text-muted hover:text-ink"
            >
              <HugeiconsIcon icon={Delete02Icon} size={14} aria-hidden="true" />
              {t('aula.comentarios.borrar')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** Conversación de una lección: comentarios y respuestas de alumnos y equipo. */
export default function Comentarios({ leccionId, alumno, embebido = false }) {
  const { t } = useI18n();
  const x = t('aula.comentarios');
  const [lista, setLista] = useState(null);
  const [respondiendo, setRespondiendo] = useState(null);

  useEffect(() => {
    let vivo = true;
    setLista(null);
    listarComentarios(leccionId)
      .then((d) => vivo && setLista(d))
      .catch(() => vivo && setLista([]));
    return () => {
      vivo = false;
    };
  }, [leccionId]);

  const publicar = async (texto, respuestaA = null) => {
    const nuevo = await comentar(leccionId, texto, respuestaA);
    setLista((l) => [nuevo, ...l]);
    setRespondiendo(null);
  };
  const borrar = async (id) => {
    await borrarComentario(id);
    setLista((l) => l.filter((c) => c.id !== id && c.respuesta_a !== id));
  };
  const puedeBorrar = (c) => c.autor_id === alumno.id || alumno.equipo;

  return (
    <section aria-labelledby={embebido ? undefined : 'comentarios-t'} aria-label={embebido ? x.titulo : undefined} className={'flex flex-col gap-5 ' + (embebido ? '' : 'rounded-2xl bg-white p-5 md:p-6')}>
      <div className="flex flex-col gap-1">
        {!embebido && (
          <h2 id="comentarios-t" className="m-0 flex items-center gap-2 font-serif text-[22px] font-semibold">
            <HugeiconsIcon icon={Comment01Icon} size={22} aria-hidden="true" />
            {x.titulo}
          </h2>
        )}
        <p className="m-0 text-sm text-muted">{x.sub}</p>
      </div>
      <Formulario placeholder={x.placeholder} boton={x.publicar} onEnviar={(texto) => publicar(texto)} />
      {lista === null && <p className="m-0 text-sm text-muted">{x.cargando}</p>}
      {lista?.length === 0 && <p className="m-0 text-sm text-muted">{x.vacio}</p>}
      {lista && lista.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-6 p-0">
          {hilos(lista).map((c) => (
            <li key={c.id} className="flex flex-col gap-4">
              <Comentario c={c} puedeBorrar={puedeBorrar(c)} onBorrar={borrar}>
                <button
                  type="button"
                  onClick={() => setRespondiendo(respondiendo === c.id ? null : c.id)}
                  className="min-h-9 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-ink"
                >
                  {x.responder}
                </button>
              </Comentario>
              {(c.respuestas.length > 0 || respondiendo === c.id) && (
                <div className="ml-12 flex flex-col gap-4 border-l-2 border-line-2 pl-4">
                  {c.respuestas.map((r) => (
                    <Comentario key={r.id} c={r} puedeBorrar={puedeBorrar(r)} onBorrar={borrar} />
                  ))}
                  {respondiendo === c.id && (
                    <Formulario placeholder={x.respuestaPh} boton={x.responder} onEnviar={(texto) => publicar(texto, c.id)} onCancelar={() => setRespondiendo(null)} autoFocus />
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
