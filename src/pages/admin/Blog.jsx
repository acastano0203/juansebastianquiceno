import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, PenLine, RefreshCw } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { MODO_DEMO } from '../../lib/AuthContext';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Plus, Search, Trash } from '../../components/ui/Icons';
import Portada from '../../components/blog/Portada';
import EstadoArticulo from '../../components/admin/blog/EstadoArticulo';
import { eliminarArticulo, listarArticulosPanel } from '../../services/blog';
import { fechaBlog, filtrarArticulos, rutaArticulo } from '../../lib/blog';

const PESTANAS = ['todos', 'publicado', 'borrador'];
const claseAccion = 'flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-mist hover:text-ink disabled:opacity-50';

// Blog del sitio: lista de artículos (publicados y borradores). Se escriben en /admin/blog/nuevo y /admin/blog/:id.
export default function BlogPanel() {
  const { t, lang } = useI18n();
  const x = t('blogAdmin');
  const [articulos, setArticulos] = useState([]);
  const [estado, setEstado] = useState(MODO_DEMO ? 'demo' : 'cargando');
  const [pestana, setPestana] = useState('todos');
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');
  const [borrando, setBorrando] = useState('');

  const cargar = useCallback(async () => {
    if (MODO_DEMO) return;
    setEstado('cargando');
    try {
      setArticulos(await listarArticulosPanel());
      setEstado('listo');
    } catch {
      setEstado('error');
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const porPestana = useMemo(() => Object.fromEntries(PESTANAS.map((p) => [p, p === 'todos' ? articulos : articulos.filter((a) => a.estado === p)])), [articulos]);
  const lista = filtrarArticulos(porPestana[pestana], { texto });

  const borrar = async (a) => {
    if (!window.confirm(t('blogAdmin.confirmarEliminar', { titulo: a.titulo }))) return;
    setAviso('');
    setBorrando(a.id);
    try {
      await eliminarArticulo(a.id);
      setArticulos((as) => as.filter((v) => v.id !== a.id));
    } catch {
      setAviso(x.errores.eliminar);
    }
    setBorrando('');
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold">{x.titulo}</h1>
          <p className="m-0 max-w-[620px] text-[15px] text-muted">{x.sub}</p>
        </div>
        {estado !== 'demo' && (
          <div className="flex flex-wrap gap-2.5">
            <Button variant="outline" size="md" onClick={cargar}>
              <RefreshCw size={16} aria-hidden="true" />
              {x.actualizar}
            </Button>
            <ButtonLink to="/admin/blog/nuevo" variant="ink" size="md">
              <Plus size={16} />
              {x.nuevo}
            </ButtonLink>
          </div>
        )}
      </header>

      {estado === 'demo' && <p className="m-0 rounded-2xl bg-white p-5 text-[15px] text-muted">{x.demo}</p>}
      {estado === 'cargando' && <p className="m-0 text-muted">{x.cargando}</p>}
      {(estado === 'error' || aviso) && (
        <p role="alert" className="m-0 rounded-2xl bg-[#FFF7F6] p-5 text-[15px] text-[#8C1D18]">
          {aviso || x.error}
        </p>
      )}

      {estado === 'listo' && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line">
            <div role="tablist" aria-label={x.titulo} className="flex gap-6">
              {PESTANAS.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={pestana === p}
                  onClick={() => setPestana(p)}
                  className={
                    'min-h-11 cursor-pointer border-0 border-b-[3px] bg-transparent px-1 text-[15px] ' +
                    (pestana === p ? 'border-gold font-semibold text-ink' : 'border-transparent text-muted hover:text-ink')
                  }
                >
                  {x.pestanas[p]} · {porPestana[p].length}
                </button>
              ))}
            </div>
            {articulos.length > 0 && (
              <label className="relative mb-2.5 w-full sm:w-[300px]">
                <span className="sr-only">{x.buscar}</span>
                <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
                <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={x.buscar} className="field box-border min-h-11 w-full bg-white pl-10" />
              </label>
            )}
          </div>

          {!lista.length && (
            <div className="flex flex-col items-start gap-3 rounded-2xl bg-white p-6">
              <p className="m-0 text-[15px] text-muted">{articulos.length ? x.sinResultados : x.vacio}</p>
              {!articulos.length && (
                <ButtonLink to="/admin/blog/nuevo" variant="ink" size="md">
                  <Plus size={16} />
                  {x.nuevo}
                </ButtonLink>
              )}
            </div>
          )}

          <ul role="tabpanel" className="m-0 flex list-none flex-col gap-3 p-0">
            {lista.map((a) => {
              const publicado = a.estado === 'publicado';
              return (
                <li key={a.id} className="flex flex-col gap-4 rounded-2xl bg-white p-4 sm:flex-row sm:items-center">
                  <Portada articulo={a} className="rounded-xl sm:w-[170px] sm:flex-none" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                      <EstadoArticulo estado={a.estado} />
                      {a.categoria}
                    </div>
                    <h2 className="m-0 text-[17px] leading-[1.3] font-semibold">
                      <Link to={`/admin/blog/${a.id}`} className="no-underline hover:underline">
                        {a.titulo}
                      </Link>
                    </h2>
                    <span className="text-[13px] text-muted">
                      {publicado ? t('blogAdmin.publicadoEl', { fecha: fechaBlog(a.publicado_en, lang) }) : t('blogAdmin.editadoEl', { fecha: fechaBlog(a.actualizado_en, lang) })}
                    </span>
                  </div>
                  <div className="flex flex-none gap-1">
                    <Link to={`/admin/blog/${a.id}`} aria-label={`${x.editar}: ${a.titulo}`} title={x.editar} className={claseAccion}>
                      <PenLine size={17} aria-hidden="true" />
                    </Link>
                    {publicado && (
                      <a href={rutaArticulo(a.slug)} target="_blank" rel="noopener noreferrer" aria-label={`${x.verEnSitio}: ${a.titulo}`} title={x.verEnSitio} className={claseAccion}>
                        <ExternalLink size={17} aria-hidden="true" />
                      </a>
                    )}
                    <button type="button" onClick={() => borrar(a)} disabled={borrando === a.id} aria-label={`${x.eliminar}: ${a.titulo}`} title={x.eliminar} className={claseAccion + ' hover:text-[#8C1D18]'}>
                      <Trash size={17} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
