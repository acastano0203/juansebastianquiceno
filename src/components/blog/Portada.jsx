import RootLines from '../ui/RootLines';
import { Imagotipo } from '../ui/Logo';

/** Imagen de un artículo; sin imagen, un fondo con la marca. prioridad: es lo primero que se ve de la página. */
export default function Portada({ articulo, alt = '', prioridad = false, className = '' }) {
  const caja = 'relative aspect-[1200/630] w-full overflow-hidden bg-ink ' + className;
  if (!articulo.portada_url) {
    return (
      <div className={caja + ' flex items-center justify-center'}>
        <RootLines variant="side" opacity={0.3} className="-right-10 -bottom-14" />
        <Imagotipo className="relative h-auto w-3/5 max-w-[240px] opacity-80" />
      </div>
    );
  }
  return (
    <div className={caja}>
      <img
        src={articulo.portada_url}
        alt={alt}
        width="1200"
        height="630"
        {...(prioridad ? { fetchpriority: 'high' } : { loading: 'lazy', decoding: 'async' })}
        className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    </div>
  );
}
