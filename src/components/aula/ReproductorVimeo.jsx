import { useEffect, useRef } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PlayIcon, Video01Icon } from '@hugeicons/core-free-icons';
import { datosYouTube, urlReproductor } from '../../lib/curso';
import { useI18n } from '../../i18n/LanguageContext';
import ReproductorYouTube from '../public/ReproductorYouTube';

/** Botón dorado de reproducir sobre la portada. */
function BotonPlay({ etiqueta, onClick, children, fondo }) {
  return (
    <button type="button" onClick={onClick} aria-label={etiqueta} className={'group absolute inset-0 grid cursor-pointer place-items-center overflow-hidden border-0 p-0 ' + fondo}>
      {children}
      <span className="relative grid size-16 place-items-center rounded-full bg-gold text-ink shadow-[0_10px_30px_rgba(0,0,0,.35)] transition-transform group-hover:scale-110 md:size-[72px]">
        <HugeiconsIcon icon={PlayIcon} size={28} aria-hidden="true" />
      </span>
    </button>
  );
}

/**
 * Video de YouTube en el aula con nuestro propio reproductor (ReproductorYouTube): sin logo, título, canal,
 * "ver en YouTube" ni videos sugeridos; solo nuestros controles y el botón de subtítulos.
 * El reproductor se prepara al abrir la lección (el clic arranca al instante) y va a escala 2 para que YouTube
 * entregue alta calidad. Antes del primer play se ve la miniatura del video (imagen sola, sin marcas de YouTube).
 */
function VideoYouTube({ id, titulo, onTerminado }) {
  const { t } = useI18n();
  const textos = t('videos.controles');
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[24px_24px_24px_6px] bg-ink">
      <ReproductorYouTube
        videoId={id}
        titulo={titulo}
        textos={textos}
        conSubtitulos
        autoplay={false}
        escala={2}
        onTerminado={onTerminado}
        portadaPausa={(reanudar, iniciado) =>
          iniciado ? (
            <BotonPlay etiqueta={textos.reproducir} onClick={reanudar} fondo="bg-ink/40" />
          ) : (
            <BotonPlay etiqueta={textos.reproducir} onClick={reanudar} fondo="bg-ink">
              <img src={`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`} alt="" className="absolute inset-0 size-full object-cover" />
              <span className="absolute inset-0 bg-ink/25" aria-hidden="true" />
            </BotonPlay>
          )
        }
      />
    </div>
  );
}

// Reproductor embebido de la lección: Vimeo, YouTube (reproductor propio) u OneDrive. Con Vimeo Escucha la API de postMessage del reproductor para avisar cuando el video
// termina (onTerminado), sin cargar el SDK de Vimeo. Si el navegador bloquea los mensajes, el alumno igual
// puede marcar la lección como vista con el botón.
export default function ReproductorVimeo(props) {
  const yt = datosYouTube(props.enlace);
  if (yt) return <VideoYouTube key={yt.id} id={yt.id} titulo={props.titulo} onTerminado={props.onTerminado} />;
  return <ReproductorIframe {...props} />;
}

function ReproductorIframe({ enlace, titulo, sinVideo, onTerminado }) {
  const src = urlReproductor(enlace);
  const ref = useRef(null);
  const alTerminar = useRef(onTerminado);
  alTerminar.current = onTerminado;

  useEffect(() => {
    if (!src) return undefined;
    const alMensaje = (e) => {
      if (e.origin !== 'https://player.vimeo.com' || e.source !== ref.current?.contentWindow) return;
      let d = e.data;
      if (typeof d === 'string') {
        try {
          d = JSON.parse(d);
        } catch {
          return;
        }
      }
      if (d?.event === 'ready') ref.current.contentWindow.postMessage(JSON.stringify({ method: 'addEventListener', value: 'ended' }), e.origin);
      if (d?.event === 'ended') alTerminar.current?.();
    };
    window.addEventListener('message', alMensaje);
    return () => window.removeEventListener('message', alMensaje);
  }, [src]);

  if (!src)
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-[24px_24px_24px_6px] bg-ink px-6 text-center text-pale">
        <HugeiconsIcon icon={Video01Icon} size={34} aria-hidden="true" />
        <p className="m-0 max-w-[360px] text-[15px] leading-[1.6]">{sinVideo}</p>
      </div>
    );

  return (
    <div className="aspect-video w-full overflow-hidden rounded-[24px_24px_24px_6px] bg-ink">
      <iframe
        ref={ref}
        key={src}
        src={src}
        title={titulo}
        allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media"
        allowFullScreen
        className="block size-full border-0"
      />
    </div>
  );
}
