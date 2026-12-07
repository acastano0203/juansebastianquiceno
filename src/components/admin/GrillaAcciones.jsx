import { useState } from 'react';
import { useI18n } from '../../i18n/LanguageContext';
import Dialogo from './Dialogo';
import { Button } from '../ui/Button';
import { Trash } from '../ui/Icons';

// Piezas comunes de las grillas del panel: botón de eliminar por fila, confirmación antes de borrar
// y ficha con todos los detalles de la fila (se abre con doble clic o Enter sobre la fila).

const rojo = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-[#8C1D18] px-5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60';

/** Props para una fila de tabla: doble clic (o Enter con el foco en la fila) abre su ficha. */
export function propsFila(abrir) {
  return {
    tabIndex: 0,
    onDoubleClick: (e) => {
      if (!e.target.closest('a, button, select, input, label')) abrir();
    },
    onKeyDown: (e) => {
      if (e.key === 'Enter' && e.target === e.currentTarget) abrir();
    },
    className: 'cursor-pointer hover:bg-mist/60 focus-visible:bg-mist focus-visible:outline-none',
  };
}

export function BotonEliminar({ nombre, onClick }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('grilla.eliminarA', { n: nombre })}
      title={t('grilla.eliminar')}
      className="flex size-9 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted transition-colors hover:bg-[#FBE4E2] hover:text-[#8C1D18]"
    >
      <Trash size={15} />
    </button>
  );
}

/** Pide confirmación. onConfirmar puede ser async: si lanza error se muestra y la ventana sigue abierta. */
export function ConfirmarEliminar({ titulo, nombre, texto, onConfirmar, onCerrar }) {
  const { t } = useI18n();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(false);
  const confirmar = async () => {
    setOcupado(true);
    setError(false);
    try {
      await onConfirmar();
      onCerrar();
    } catch {
      setError(true);
      setOcupado(false);
    }
  };
  return (
    <Dialogo titulo={titulo || t('grilla.confirmarT')} subtitulo={nombre} cerrarLabel={t('grilla.cancelar')} onCerrar={onCerrar} ancho={440}>
      <p className="m-0 text-[15px] leading-[1.55] text-muted">{texto || t('grilla.confirmarTexto')}</p>
      {error && (
        <p role="alert" className="mt-3 mb-0 text-sm text-[#8C1D18]">
          {t('grilla.error')}
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="outline" size="md" onClick={onCerrar}>
          {t('grilla.cancelar')}
        </Button>
        <button type="button" className={rojo} onClick={confirmar} disabled={ocupado}>
          <Trash size={15} />
          {t('grilla.eliminar')}
        </button>
      </div>
    </Dialogo>
  );
}

/** Ficha de una fila: filas = [[etiqueta, valor], ...] (las vacías no se muestran). */
export function FichaDetalle({ titulo, subtitulo, filas, onEliminar, onCerrar, children }) {
  const { t } = useI18n();
  return (
    <Dialogo titulo={titulo} subtitulo={subtitulo} cerrarLabel={t('grilla.cerrar')} onCerrar={onCerrar} ancho={560}>
      <dl className="m-0 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-[minmax(0,170px)_minmax(0,1fr)]">
        {filas
          .filter(([, v]) => v !== null && v !== undefined && v !== '')
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-[13px] font-semibold text-muted">{k}</dt>
              <dd className="m-0 text-[15px] break-words">{v}</dd>
            </div>
          ))}
      </dl>
      {children}
      {onEliminar && (
        <div className="mt-6 flex justify-end border-t border-line-2 pt-4">
          <button type="button" onClick={onEliminar} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-[#8C1D18]/30 bg-transparent px-4 text-sm font-semibold text-[#8C1D18] hover:bg-[#FBE4E2]">
            <Trash size={15} />
            {t('grilla.eliminar')}
          </button>
        </div>
      )}
    </Dialogo>
  );
}
