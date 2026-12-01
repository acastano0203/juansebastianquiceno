import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Delete02Icon, Edit02Icon, FileExportIcon, Notebook01Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { Button } from '../ui/Button';
import { apuntesPorLeccion } from '../../lib/curso';
import { exportarApuntesPdf, nombreArchivo } from '../../lib/pdfApuntes';
import { fechaCorta } from './Comentarios';

const MAX = 5000;

// Borrador por lección en el navegador: si recarga o cambia de lección a mitad de un apunte, no lo pierde.
const claveBorrador = (leccionId) => `aula-borrador-apunte-${leccionId}`;
const leerBorrador = (id) => {
  try {
    return localStorage.getItem(claveBorrador(id)) || '';
  } catch {
    return '';
  }
};
const guardarBorrador = (id, texto) => {
  try {
    if (texto) localStorage.setItem(claveBorrador(id), texto);
    else localStorage.removeItem(claveBorrador(id));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
};

/** Exporta a PDF los grupos de apuntes ({ paso, apuntes }[]). */
export function useExportarApuntes(ctx) {
  const { t, lang } = useI18n();
  const [estado, setEstado] = useState('listo'); // listo | generando | error
  const exportar = async (grupos, sufijo = '') => {
    setEstado('generando');
    try {
      const x = t('aula.apuntes.pdf');
      await exportarApuntesPdf({
        secciones: grupos.map((g) => ({
          etiqueta: t('aula.leccion', { n: g.paso.numero }),
          titulo: g.paso.dato.titulo,
          apuntes: g.apuntes.map((a) => ({ texto: a.texto, fecha: fechaCorta(a.creado_en, lang) })),
        })),
        alumno: ctx.alumno.nombre,
        textos: { ...x, fecha: new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { dateStyle: 'long' }).format(new Date()) },
        archivo: nombreArchivo([x.archivo, sufijo].filter(Boolean).join(' '), ctx.alumno.nombre),
      });
      setEstado('listo');
    } catch {
      setEstado('error');
    }
  };
  return { exportar, estado };
}

/** Botón de exportar con su estado (generando / error). */
export function BotonExportar({ onClick, estado, disabled, texto, variant = 'outline' }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant={variant} size="md" onClick={onClick} disabled={disabled || estado === 'generando'}>
        <HugeiconsIcon icon={FileExportIcon} size={18} aria-hidden="true" />
        {estado === 'generando' ? t('aula.apuntes.generando') : texto}
      </Button>
      {estado === 'error' && (
        <p role="alert" className="m-0 text-[13px] text-clay-ink">
          {t('aula.apuntes.errorPdf')}
        </p>
      )}
    </div>
  );
}

/** Caja para escribir: crear (con borrador guardado) o editar un apunte. */
function Editor({ inicial = '', borrador, onGuardar, onCancelar, boton, autoFocus }) {
  const { t } = useI18n();
  const x = t('aula.apuntes');
  const [texto, setTexto] = useState(() => inicial || (borrador ? leerBorrador(borrador) : ''));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(false);
  const area = useRef(null);

  useEffect(() => {
    if (borrador) setTexto(leerBorrador(borrador));
  }, [borrador]);

  const cambiar = (v) => {
    setTexto(v);
    if (borrador) guardarBorrador(borrador, v);
  };
  const guardar = async (e) => {
    e?.preventDefault();
    if (!texto.trim() || guardando) return;
    setGuardando(true);
    setError(false);
    try {
      await onGuardar(texto);
      if (borrador) {
        cambiar('');
        area.current?.focus();
      }
    } catch {
      setError(true);
    }
    setGuardando(false);
  };

  return (
    <form onSubmit={guardar} className="flex flex-col gap-2">
      <textarea
        ref={area}
        className="field min-h-[120px] resize-y py-3 leading-[1.6]"
        aria-label={x.placeholder}
        placeholder={x.placeholder}
        maxLength={MAX}
        value={texto}
        autoFocus={autoFocus}
        onChange={(e) => cambiar(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) guardar(e);
          if (e.key === 'Escape' && onCancelar) onCancelar();
        }}
      />
      {error && (
        <p role="alert" className="m-0 text-sm text-clay-ink">
          {x.error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="ink" size="md" disabled={!texto.trim() || guardando}>
          {guardando ? x.guardando : boton}
        </Button>
        {onCancelar && (
          <Button variant="outline" size="md" onClick={onCancelar}>
            {x.cancelar}
          </Button>
        )}
        <span className="ml-auto hidden text-[12px] text-muted sm:inline">{x.atajo}</span>
        {texto.length > MAX * 0.8 && <span className="text-[12px] text-muted">{MAX - texto.length}</span>}
      </div>
    </form>
  );
}

/** Un apunte: fecha, texto y acciones (editar / borrar). */
export function Apunte({ a, ctx }) {
  const { t, lang } = useI18n();
  const x = t('aula.apuntes');
  const [editando, setEditando] = useState(false);
  const [error, setError] = useState(false);
  const editado = new Date(a.actualizado_en) - new Date(a.creado_en) > 60_000;

  const borrar = async () => {
    if (!window.confirm(x.confirmarBorrar)) return;
    setError(false);
    try {
      await ctx.quitarApunte(a.id);
    } catch {
      setError(true);
    }
  };

  if (editando)
    return (
      <li className="rounded-2xl bg-mist p-4">
        <Editor
          inicial={a.texto}
          boton={x.guardar}
          autoFocus
          onGuardar={async (texto) => {
            await ctx.cambiarApunte(a.id, texto);
            setEditando(false);
          }}
          onCancelar={() => setEditando(false)}
        />
      </li>
    );

  return (
    <li className="group relative flex flex-col gap-2 rounded-2xl border-l-4 border-gold bg-mist py-3.5 pr-3 pl-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] font-semibold tracking-[0.04em] text-muted">
          {fechaCorta(a.creado_en, lang)}
          {editado && <span className="font-normal"> · {x.editado}</span>}
        </span>
        <span className="flex gap-1">
          <button
            type="button"
            onClick={() => setEditando(true)}
            aria-label={x.editar}
            title={x.editar}
            className="flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-white hover:text-ink"
          >
            <HugeiconsIcon icon={Edit02Icon} size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={borrar}
            aria-label={x.borrar}
            title={x.borrar}
            className="flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-white hover:text-clay-ink"
          >
            <HugeiconsIcon icon={Delete02Icon} size={16} aria-hidden="true" />
          </button>
        </span>
      </div>
      <p className="m-0 text-[15px] leading-[1.65] break-words whitespace-pre-line">{a.texto}</p>
      {error && (
        <p role="alert" className="m-0 text-sm text-clay-ink">
          {x.error}
        </p>
      )}
    </li>
  );
}

/** Pestaña "Mis apuntes" de una lección. */
export default function ApuntesLeccion({ ctx, paso }) {
  const { t } = useI18n();
  const x = t('aula.apuntes');
  const { exportar, estado } = useExportarApuntes(ctx);
  const grupos = apuntesPorLeccion([paso], ctx.apuntes);
  const lista = grupos[0]?.apuntes ?? [];

  if (!ctx.apuntesDisponibles) return <p className="m-0 text-[15px] text-muted">{x.noDisponible}</p>;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="m-0 max-w-[520px] text-sm leading-[1.6] text-muted">{x.sub}</p>
        <BotonExportar onClick={() => exportar(grupos, t('aula.leccion', { n: paso.numero }))} estado={estado} disabled={!lista.length} texto={x.exportarLeccion} />
      </div>
      <Editor borrador={paso.id} boton={x.agregar} onGuardar={(texto) => ctx.agregarApunte(paso.id, texto)} />
      {lista.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line p-5 text-sm text-muted">
          <HugeiconsIcon icon={Notebook01Icon} size={22} className="flex-none" aria-hidden="true" />
          {x.vacioLeccion}
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {[...lista].reverse().map((a) => (
            <Apunte key={a.id} a={a} ctx={ctx} />
          ))}
        </ul>
      )}
      <Link to="/aula/apuntes" className="flex items-center gap-1.5 self-start text-sm font-semibold text-ink">
        {x.verTodos}
        <HugeiconsIcon icon={ArrowRight01Icon} size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
