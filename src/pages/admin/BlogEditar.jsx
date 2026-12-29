import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, Eye, ImagePlus } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { MODO_DEMO } from '../../lib/AuthContext';
import { Button, classes } from '../../components/ui/Button';
import { ChevronLeft } from '../../components/ui/Icons';
import Dialogo from '../../components/admin/Dialogo';
import EditorTexto from '../../components/admin/blog/EditorTexto';
import EstadoArticulo from '../../components/admin/blog/EstadoArticulo';
import PanelGoogle from '../../components/admin/blog/PanelGoogle';
import Contenido from '../../components/blog/Contenido';
import Portada from '../../components/blog/Portada';
import { Categoria } from '../../components/blog/TarjetaArticulo';
import { cargarArticuloPanel, guardarArticulo, listarArticulosPanel, subirImagen } from '../../services/blog';
import { categoriasDe, crearSlug, esSlug, faltaParaPublicar, rutaArticulo } from '../../lib/blog';

const VACIO = {
  estado: 'borrador',
  publicado_en: null,
  slug: '',
  titulo: '',
  resumen: '',
  contenido: { type: 'doc', content: [{ type: 'paragraph' }] },
  portada_url: null,
  portada_alt: '',
  categoria: '',
  seo_titulo: '',
  seo_descripcion: '',
};
/** Fila de la base → formulario (los campos vacíos llegan como null) */
const aFormulario = (fila) => ({ ...fila, portada_alt: fila.portada_alt ?? '', categoria: fila.categoria ?? '', seo_titulo: fila.seo_titulo ?? '', seo_descripcion: fila.seo_descripcion ?? '' });

function Tarjeta({ titulo, children }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-5">
      <h2 className="m-0 text-[16px] font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

function Formulario({ inicial, existia }) {
  const { t } = useI18n();
  const x = t('blogAdmin');
  const navigate = useNavigate();
  const [a, setA] = useState(inicial);
  const [existe, setExiste] = useState(existia);
  // La dirección sale del título hasta que la persona la escribe o el artículo ya se guardó
  const [slugPropio, setSlugPropio] = useState(existia);
  const [cambios, setCambios] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [mensaje, setMensaje] = useState(null); // { tipo: 'error' | 'ok', texto }
  const [previa, setPrevia] = useState(false);
  const [categorias, setCategorias] = useState([]);
  const portadaRef = useRef(null);
  const version = useRef(0);

  useEffect(() => {
    listarArticulosPanel().then((l) => setCategorias(categoriasDe(l)), () => {});
  }, []);

  useEffect(() => {
    if (!cambios) return undefined;
    const avisar = (e) => e.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [cambios]);

  const cambiar = (parte) => {
    version.current += 1;
    setCambios(true);
    setMensaje(null);
    setA((v) => ({ ...v, ...parte }));
  };
  const error = (codigo) => setMensaje({ tipo: 'error', texto: x.errores[codigo] || x.errores.guardar });

  const guardar = async (estado) => {
    if (a.titulo.trim().length < 3) return error('titulo');
    if (!esSlug(a.slug)) return error('slug');
    if (a.categoria.trim().length === 1) return error('categoria');
    const falta = estado === 'publicado' && faltaParaPublicar(a);
    if (falta) return error(falta);
    if (a.estado === 'publicado' && estado === 'borrador' && !window.confirm(x.confirmarRetirar)) return undefined;

    setGuardando(true);
    setMensaje(null);
    const enviada = version.current;
    try {
      const fila = await guardarArticulo({ ...a, estado }, existe);
      // Si se siguió escribiendo mientras guardaba, eso no se pisa: solo se actualiza lo que decide la base
      const alDia = version.current === enviada;
      setA((v) => (alDia ? { ...aFormulario(fila), contenido: v.contenido } : { ...v, estado: fila.estado, publicado_en: fila.publicado_en }));
      setCambios(!alDia);
      setSlugPropio(true);
      setMensaje({ tipo: 'ok', texto: estado === 'publicado' ? x.guardadoSitio : x.guardado });
      if (!existe) {
        setExiste(true);
        // Sin pasar por el enrutador: cambiar de ruta volvería a montar el editor y perdería el cursor
        window.history.replaceState(window.history.state, '', `/admin/blog/${fila.id}`);
      }
    } catch (e) {
      error(e.codigo);
    }
    setGuardando(false);
    return undefined;
  };

  const subirPortada = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setSubiendo(true);
    try {
      cambiar({ portada_url: await subirImagen(a.id, f, { portada: true }) });
    } catch (ex) {
      error(ex.codigo || 'subir');
    }
    setSubiendo(false);
  };

  const publicado = a.estado === 'publicado';

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link
          to="/admin/blog"
          onClick={(e) => {
            if (cambios && !window.confirm(x.confirmarSalir)) e.preventDefault();
          }}
          className="inline-flex min-h-11 items-center gap-1 self-start text-sm text-muted no-underline hover:text-ink"
        >
          <ChevronLeft size={16} />
          {x.volver}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold">{existe ? x.editarTitulo : x.nuevo}</h1>
          <EstadoArticulo estado={a.estado} />
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-2xl bg-white p-5">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {x.campoTitulo}
              <input
                className="field font-serif text-[20px] font-semibold"
                value={a.titulo}
                maxLength={160}
                placeholder={x.campoTituloPh}
                onChange={(e) => cambiar({ titulo: e.target.value, ...(slugPropio ? {} : { slug: crearSlug(e.target.value) }) })}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {x.campoResumen}
              <textarea className="field min-h-[96px] py-3 leading-[1.5]" value={a.resumen} maxLength={320} onChange={(e) => cambiar({ resumen: e.target.value })} />
              <span className="text-[12px] font-normal text-muted">{x.campoResumenAyuda}</span>
            </label>
          </section>
          <EditorTexto inicial={inicial.contenido} onCambio={(contenido) => cambiar({ contenido })} onSubir={(f) => subirImagen(a.id, f)} onError={error} />
        </div>

        <aside className="flex flex-col gap-5">
          <Tarjeta titulo={x.publicacion}>
            <div className="flex flex-col gap-2.5">
              <Button variant="gold" size="md" disabled={guardando || subiendo} onClick={() => guardar('publicado')}>
                {guardando ? x.guardando : publicado ? x.guardarCambios : x.publicar}
              </Button>
              <Button variant="outline" size="md" disabled={guardando || subiendo} onClick={() => guardar('borrador')}>
                {publicado ? x.retirar : x.guardarBorrador}
              </Button>
              <Button variant="outline" size="md" onClick={() => setPrevia(true)}>
                <Eye size={16} aria-hidden="true" />
                {x.vistaPrevia}
              </Button>
              {publicado && (
                <a href={rutaArticulo(a.slug)} target="_blank" rel="noopener noreferrer" className={classes({ variant: 'outline', size: 'md' })}>
                  <ExternalLink size={16} aria-hidden="true" />
                  {x.verEnSitio}
                </a>
              )}
            </div>
            <div role="status" className="text-[13px]">
              {mensaje ? <span className={mensaje.tipo === 'error' ? 'text-[#8C1D18]' : 'text-good'}>{mensaje.texto}</span> : cambios && <span className="text-muted">{x.sinGuardar}</span>}
            </div>
          </Tarjeta>

          <Tarjeta titulo={x.portada}>
            {a.portada_url && <Portada articulo={a} alt={a.portada_alt} className="rounded-xl" />}
            <input ref={portadaRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label={x.portada} onChange={subirPortada} />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" disabled={subiendo} onClick={() => portadaRef.current.click()}>
                <ImagePlus size={16} aria-hidden="true" />
                {subiendo ? x.subiendo : a.portada_url ? x.cambiar : x.subir}
              </Button>
              {a.portada_url && (
                <Button variant="outline" size="sm" disabled={subiendo} onClick={() => cambiar({ portada_url: null })}>
                  {x.quitar}
                </Button>
              )}
            </div>
            <span className="text-[12px] text-muted">{x.portadaAyuda}</span>
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              {x.alt}
              <input className="field min-h-11" value={a.portada_alt} maxLength={200} placeholder={x.altPh} onChange={(e) => cambiar({ portada_alt: e.target.value })} />
            </label>
          </Tarjeta>

          <Tarjeta titulo={x.categoria}>
            <input
              className="field min-h-11"
              aria-label={x.categoria}
              list="blog-categorias"
              value={a.categoria}
              maxLength={40}
              placeholder={x.categoriaPh}
              onChange={(e) => cambiar({ categoria: e.target.value })}
            />
            <datalist id="blog-categorias">
              {categorias.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <span className="text-[12px] text-muted">{x.categoriaAyuda}</span>
          </Tarjeta>

          <Tarjeta titulo={x.google}>
            <PanelGoogle
              articulo={a}
              slugFijo={!!a.publicado_en}
              onCambio={(parte) => {
                if ('slug' in parte) setSlugPropio(true);
                cambiar(parte);
              }}
            />
          </Tarjeta>
        </aside>
      </div>

      {previa && (
        <Dialogo titulo={x.vistaPrevia} cerrarLabel={x.cerrar} onCerrar={() => setPrevia(false)} ancho={860}>
          <article className="mx-auto flex max-w-[720px] flex-col gap-5">
            {a.categoria && <Categoria>{a.categoria}</Categoria>}
            <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold text-balance md:text-[40px]">{a.titulo}</h1>
            <p className="m-0 text-[17px] leading-[1.6] text-muted">{a.resumen}</p>
            {a.portada_url && <Portada articulo={a} alt={a.portada_alt} className="rounded-[28px_28px_28px_6px]" />}
            <Contenido doc={a.contenido} />
          </article>
        </Dialogo>
      )}
    </div>
  );
}

// Escribir (/admin/blog/nuevo) o editar (/admin/blog/:id) un artículo del blog.
export default function BlogEditar() {
  const { t } = useI18n();
  const { id } = useParams();
  // Un artículo nuevo ya tiene id antes de guardarse: es la carpeta de sus imágenes
  const [datos, setDatos] = useState(() => (id ? null : { ...VACIO, id: crypto.randomUUID() }));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id || MODO_DEMO) return undefined;
    let vivo = true;
    cargarArticuloPanel(id).then(
      (fila) => vivo && setDatos(aFormulario(fila)),
      (e) => vivo && setError(e.codigo === 'no_existe' ? 'noExiste' : 'error'),
    );
    return () => {
      vivo = false;
    };
  }, [id]);

  if (MODO_DEMO || error) return <p className="m-0 rounded-2xl bg-white p-5 text-[15px] text-muted">{t(MODO_DEMO ? 'blogAdmin.demo' : 'blogAdmin.' + error)}</p>;
  if (!datos) return <p className="m-0 text-muted">{t('blogAdmin.cargando')}</p>;
  return <Formulario key={datos.id} inicial={datos} existia={!!id} />;
}
