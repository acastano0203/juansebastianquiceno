import { useEffect, useMemo, useState } from 'react';
import { LoaderCircle, Search } from 'lucide-react';
import { useI18n } from '../../../i18n/LanguageContext';
import { entrada } from '../../academia/ModalAgendar';
import { Button } from '../../ui/Button';
import Dialogo from '../Dialogo';
import { agregarEstudiantes, listarInscritosCurso } from '../../../services/cohortes';

const normal = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Elegir inscritos del curso de café (hayan pagado o no, tengan o no cuenta en el aula) y agregarlos a la cohorte.
 * Por defecto se les envía el correo con el horario. yaEstan: inscripciones que ya están en la cohorte (no se muestran).
 */
export default function ModalAgregarEstudiantes({ cohorte, yaEstan, haySesiones, onCerrar, onAgregados }) {
  const { t } = useI18n();
  const x = t('coh.agregar');
  const [todos, setTodos] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [busca, setBusca] = useState('');
  const [elegidos, setElegidos] = useState(() => new Set());
  const [notificar, setNotificar] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listarInscritosCurso()
      .then(setTodos)
      .catch(() => setErrorCarga(true));
  }, []);

  const disponibles = useMemo(() => (todos ?? []).filter((a) => !yaEstan.has(a.id)), [todos, yaEstan]);
  const visibles = useMemo(() => {
    const q = normal(busca.trim());
    return q ? disponibles.filter((a) => normal(`${a.nombre} ${a.correo} ${a.telefono ?? ''} ${a.pais ?? ''}`).includes(q)) : disponibles;
  }, [disponibles, busca]);
  const todosVisiblesElegidos = visibles.length > 0 && visibles.every((a) => elegidos.has(a.id));

  const alternar = (id) =>
    setElegidos((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const alternarVisibles = () =>
    setElegidos((s) => {
      const n = new Set(s);
      visibles.forEach((a) => (todosVisiblesElegidos ? n.delete(a.id) : n.add(a.id)));
      return n;
    });

  const enviar = async () => {
    if (!elegidos.size) return;
    setEnviando(true);
    setError('');
    try {
      const r = await agregarEstudiantes(cohorte.id, [...elegidos], notificar);
      onAgregados({ ...r, notificar });
    } catch (ex) {
      const msgs = t('coh.errores');
      setError(msgs[ex.codigo] || msgs.servidor);
      setEnviando(false);
    }
  };

  return (
    <Dialogo titulo={x.titulo} subtitulo={cohorte.nombre} cerrarLabel={t('coh.cerrar')} onCerrar={onCerrar} ancho={640}>
      <div className="flex flex-col gap-4">
        <label className="relative block">
          <span className="sr-only">{x.buscar}</span>
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input type="search" className={entrada(false) + ' pl-10'} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={x.buscar} autoComplete="off" />
        </label>

        {errorCarga ? (
          <p role="alert" className="m-0 rounded-xl bg-[#FFF7F6] p-3.5 text-sm text-[#8C1D18]">
            {t('coh.errores.cargar')}
          </p>
        ) : todos === null ? (
          <p className="m-0 py-6 text-center text-sm text-muted" aria-busy="true">
            {x.cargando}
          </p>
        ) : disponibles.length === 0 ? (
          <p className="m-0 rounded-xl bg-mist p-4 text-sm text-muted">{todos.length ? x.todosEstan : x.sinEstudiantes}</p>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3 text-[13px] text-muted">
              <button type="button" onClick={alternarVisibles} disabled={!visibles.length} className="min-h-9 cursor-pointer border-0 bg-transparent p-0 font-sans text-[13px] font-semibold text-ink underline">
                {todosVisiblesElegidos ? x.ninguno : x.todos}
              </button>
              <span role="status">{t('coh.agregar.elegidos', { n: elegidos.size })}</span>
            </div>
            <ul className="m-0 max-h-[340px] list-none overflow-y-auto rounded-xl border border-line p-0">
              {visibles.map((a) => (
                <li key={a.id} className="border-b border-line-2 last:border-0">
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3.5 py-2 hover:bg-mist/60">
                    <input type="checkbox" className="size-5 flex-none cursor-pointer accent-[#123638]" checked={elegidos.has(a.id)} onChange={() => alternar(a.id)} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] font-semibold">{a.nombre}</span>
                      <span className="truncate text-[13px] text-muted">
                        {a.correo}
                        {a.pais && ` · ${a.pais}`}
                      </span>
                    </span>
                    <span className="flex flex-none flex-col items-end gap-1">
                      <span className={'rounded-full px-2.5 py-1 text-[11.5px] font-semibold ' + (a.pagado ? 'bg-[#DDF1E2] text-good' : 'bg-clay-pale text-clay-dark')}>
                        {t(`insc.estados.${a.estado}`)}
                      </span>
                      <span className="text-[11.5px] text-muted">{a.alumno_id ? x.conCuenta : x.sinCuenta}</span>
                    </span>
                  </label>
                </li>
              ))}
              {!visibles.length && <li className="px-3.5 py-5 text-center text-sm text-muted">{x.sinResultados}</li>}
            </ul>
          </div>
        )}

        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl bg-[#F6F9F7] p-4 text-[15px]">
          <input type="checkbox" className="mt-0.5 size-5 flex-none cursor-pointer accent-[#123638]" checked={notificar} onChange={(e) => setNotificar(e.target.checked)} />
          <span>
            <strong className="block">{x.notificar}</strong>
            <span className="text-[13px] text-muted">{haySesiones ? x.notificarAyuda : x.notificarSinSesiones}</span>
          </span>
        </label>

        {error && (
          <p role="alert" className="m-0 rounded-xl border border-[#B3261E]/30 bg-[#FFF7F6] p-3.5 text-sm text-[#8C1D18]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5">
          <Button variant="outline" size="md" onClick={onCerrar}>
            {x.cancelar}
          </Button>
          <Button variant="ink" size="md" onClick={enviar} disabled={enviando || !elegidos.size} aria-busy={enviando}>
            {enviando && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
            {elegidos.size ? t('coh.agregar.boton', { n: elegidos.size }) : x.botonVacio}
          </Button>
        </div>
      </div>
    </Dialogo>
  );
}
