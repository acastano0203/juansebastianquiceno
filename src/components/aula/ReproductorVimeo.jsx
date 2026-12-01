import { useEffect, useRef } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Video01Icon } from '@hugeicons/core-free-icons';
import { urlReproductor } from '../../lib/curso';

// Reproductor embebido de la lección: Vimeo u OneDrive. Con Vimeo Escucha la API de postMessage del reproductor para avisar cuando el video
// termina (onTerminado), sin cargar el SDK de Vimeo. Si el navegador bloquea los mensajes, el alumno igual
// puede marcar la lección como vista con el botón.
export default function ReproductorVimeo({ enlace, titulo, sinVideo, onTerminado }) {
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
