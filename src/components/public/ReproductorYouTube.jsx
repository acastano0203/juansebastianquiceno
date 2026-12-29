import { useEffect, useRef, useState } from 'react';
import { Captions, CaptionsOff, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react';

// Reproductor con controles propios sobre la API oficial de YouTube (controls=0).
// Sin los controles de YouTube no aparecen su logo, "copiar enlace" ni "ver en YouTube"; una capa transparente
// recibe los clics (así el iframe nunca recibe el mouse y no muestra su barra de título), y al pausar o terminar
// se muestra nuestra propia pantalla en lugar de la de YouTube (que sugiere otros videos).

let cargaApi;
function cargarApiYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!cargaApi) {
    cargaApi = new Promise((resolve) => {
      const previo = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previo?.();
        resolve(window.YT);
      };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      document.head.appendChild(s);
    });
  }
  return cargaApi;
}

/**
 * Adelanta lo que el reproductor necesita antes del clic: abre las conexiones con los servidores de YouTube
 * y descarga su API. Se llama al pasar el mouse, tocar o enfocar una portada de video, así al hacer clic
 * el reproductor se crea de inmediato en lugar de encadenar DNS + script + script + iframe. Una sola vez por página.
 */
let precalentado = false;
export function precalentarYouTube() {
  if (precalentado || typeof document === 'undefined') return;
  precalentado = true;
  ['https://www.youtube-nocookie.com', 'https://www.youtube.com', 'https://i.ytimg.com'].forEach((href) => {
    const l = document.createElement('link');
    l.rel = 'preconnect';
    l.href = href;
    l.crossOrigin = '';
    document.head.appendChild(l);
  });
  cargarApiYouTube();
}

/** Props para la portada (botón) de un video: precalienta YouTube en cuanto la persona muestra intención. */
export const propsPrecalentar = { onPointerEnter: precalentarYouTube, onTouchStart: precalentarYouTube, onFocus: precalentarYouTube };

/**
 * Ref para el contenedor de un video: precalienta YouTube cuando el video se acerca a la pantalla (antes del clic).
 * En celular no hay "pasar el mouse", así que sin esto la API se descargaba recién al tocar y el video tardaba.
 */
export function usePrecalentarCerca() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          precalentarYouTube();
          obs.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

const mmss = (seg) => {
  const s = Math.max(0, Math.floor(seg || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function BotonControl({ etiqueta, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiqueta}
      title={etiqueta}
      className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-white/10 text-white transition-colors hover:bg-gold hover:text-ink"
    >
      {children}
    </button>
  );
}

/**
 * videoId: id de YouTube. portadaPausa(reanudar): lo que se muestra en pausa o al terminar.
 * textos: { pausar, reproducir, silenciar, activarSonido, pantallaCompleta, salirPantallaCompleta, progreso,
 *           subtitulos?, quitarSubtitulos? }
 * conSubtitulos: muestra un botón propio para activar/quitar los subtítulos del video (en el idioma idioma, o el primero que haya).
 * onTerminado: se llama cuando el video llega al final.
 * autoplay=false: el reproductor se prepara (iframe y API listos) pero espera el clic, que así arranca al instante.
 *   portadaPausa recibe entonces (reanudar, iniciado): iniciado=false antes del primer play (la portada debe ser opaca).
 * escala: YouTube elige la calidad según el tamaño del reproductor; con escala 2 el iframe mide el doble y se muestra
 *   reducido a la mitad, así entrega 720p/1080p en un recuadro mediano en lugar de 360p/480p (sigue adaptándose a la conexión).
 * vertical: Short en un marco 9:16. El recorte ya deja fuera el título de YouTube, así que no lleva la franja oscura
 *   de arriba, que taparía los textos propios del video.
 */
export default function ReproductorYouTube({ videoId, titulo, textos, portadaPausa, conSubtitulos = false, idioma = 'es', onTerminado, autoplay = true, escala = 1, vertical = false }) {
  const marco = useRef(null);
  const destino = useRef(null);
  const player = useRef(null);
  // cargando → reproduciendo | pausado | terminado. Sin fase oculta ni rebobinado: el video se muestra apenas arranca
  const [estado, setEstado] = useState('cargando');
  const [tiempo, setTiempo] = useState({ actual: 0, total: 0 });
  const [silencio, setSilencio] = useState(false);
  const [completa, setCompleta] = useState(false);
  const [arrastrando, setArrastrando] = useState(null);
  // true si el navegador no dejó arrancar con sonido y el video va sin sonido: se ofrece activarlo con un toque
  const [avisoSonido, setAvisoSonido] = useState(false);
  // Subtítulos: apagados por defecto; el alumno los activa con su botón
  const [subtitulos, setSubtitulos] = useState(false);
  const subtitulosRef = useRef(false);
  subtitulosRef.current = subtitulos;
  // true desde el primer play: antes, la portada tapa por completo la miniatura y el botón de YouTube
  const [iniciado, setIniciado] = useState(false);
  const alTerminar = useRef(onTerminado);
  alTerminar.current = onTerminado;

  // Crear el reproductor (o cambiar de video) cuando cambia el id
  useEffect(() => {
    let vivo = true;
    cargarApiYouTube().then((YT) => {
      if (!vivo || !destino.current) return;
      if (player.current) {
        setEstado('cargando');
        player.current.loadVideoById(videoId);
        return;
      }
      // YouTube reemplaza este nodo por su iframe: se crea fuera de React para que React no pierda su árbol
      const nodo = document.createElement('div');
      destino.current.appendChild(nodo);
      player.current = new YT.Player(nodo, {
        host: 'https://www.youtube-nocookie.com',
        videoId,
        width: '100%',
        height: '100%',
        playerVars: { autoplay: autoplay ? 1 : 0, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, modestbranding: 1, cc_load_policy: 0 },
        events: {
          onReady: (e) => {
            e.target.getIframe().setAttribute('title', titulo);
            if (!autoplay) {
              setEstado('pausado');
              return;
            }
            e.target.playVideo();
            // En celulares (iPhone, navegador de WhatsApp) el toque ya "se perdió" mientras cargaba YouTube y el
            // navegador no deja arrancar con sonido: antes volvía la portada y había que tocar otra vez. Ahora, si no
            // arrancó, se reproduce sin sonido (eso siempre está permitido) y se ofrece «Activar sonido».
            setTimeout(() => {
              const st = e.target.getPlayerState?.();
              const S = window.YT.PlayerState;
              if (st === S.PLAYING || st === S.BUFFERING || st === S.ENDED) return;
              e.target.mute();
              e.target.playVideo();
              setSilencio(true);
              setAvisoSonido(true);
              // Si ni así arranca, se deja la portada para que la persona lo inicie
              setTimeout(() => {
                const st2 = e.target.getPlayerState?.();
                if (st2 === -1 || st2 === S.CUED) setEstado((x) => (x === 'cargando' ? 'pausado' : x));
              }, 1500);
            }, 800);
          },
          onStateChange: (e) => {
            const S = window.YT.PlayerState;
            if (e.data === S.PLAYING) {
              // Los subtítulos automáticos tapan el video: se descargan al arrancar, salvo que la persona los haya pedido
              if (!subtitulosRef.current) {
                e.target.unloadModule?.('captions');
                e.target.unloadModule?.('cc');
              }
              setEstado('reproduciendo');
              setIniciado(true);
            } else if (e.data === S.PAUSED) setEstado('pausado');
            else if (e.data === S.ENDED) {
              setEstado('terminado');
              alTerminar.current?.();
            }
          },
        },
      });
    });
    return () => {
      vivo = false;
    };
  }, [videoId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Destruir al desmontar
  useEffect(
    () => () => {
      player.current?.destroy?.();
      player.current = null;
    },
    [],
  );

  // Avance de la barra
  useEffect(() => {
    const id = setInterval(() => {
      const p = player.current;
      if (!p?.getCurrentTime) return;
      const actual = p.getCurrentTime();
      setTiempo({ actual, total: p.getDuration() || 0 });
    }, 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const cambio = () => setCompleta(document.fullscreenElement === marco.current);
    document.addEventListener('fullscreenchange', cambio);
    return () => document.removeEventListener('fullscreenchange', cambio);
  }, []);

  const alternar = () => {
    const p = player.current;
    if (!p?.getPlayerState) return;
    if (estado === 'reproduciendo') p.pauseVideo();
    else {
      if (estado === 'terminado') p.seekTo(0, true);
      p.playVideo();
      // Si el navegador (iPhone) no deja arrancar con sonido, se reproduce sin sonido y se ofrece activarlo
      setTimeout(() => {
        const S = window.YT?.PlayerState;
        const st = p.getPlayerState?.();
        // Solo si ni siquiera empezó (sin iniciar o en cola); si la persona ya pausó, no se toca
        if (!S || (st !== -1 && st !== S.CUED)) return;
        p.mute();
        p.playVideo();
        setSilencio(true);
        setAvisoSonido(true);
      }, 1200);
    }
  };
  const sonido = () => {
    const p = player.current;
    if (!p) return;
    if (silencio) p.unMute();
    else p.mute();
    setSilencio(!silencio);
    setAvisoSonido(false);
  };
  const activarSonido = () => {
    const p = player.current;
    if (!p) return;
    p.unMute();
    p.setVolume?.(100);
    p.playVideo();
    setSilencio(false);
    setAvisoSonido(false);
  };
  // Activa los subtítulos con la API del reproductor: carga el módulo y elige la pista del idioma (o la primera)
  const alternarSubtitulos = () => {
    const p = player.current;
    if (!p) return;
    const activar = !subtitulos;
    setSubtitulos(activar);
    if (!activar) {
      p.unloadModule?.('captions');
      p.unloadModule?.('cc');
      return;
    }
    p.loadModule?.('captions');
    p.loadModule?.('cc');
    const elegir = (intentos) => {
      const pistas = p.getOption?.('captions', 'tracklist') || [];
      if (!pistas.length && intentos > 0) return setTimeout(() => elegir(intentos - 1), 300);
      const pista = pistas.find((x) => x.languageCode?.startsWith(idioma)) || pistas[0];
      p.setOption?.('captions', 'track', pista ? { languageCode: pista.languageCode } : { languageCode: idioma });
      return undefined;
    };
    elegir(10);
  };
  const pantalla = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else marco.current?.requestFullscreen?.();
  };
  const buscar = (valor) => {
    setArrastrando(null);
    player.current?.seekTo(valor, true);
    setTiempo((t) => ({ ...t, actual: valor }));
  };

  const actual = arrastrando ?? tiempo.actual;
  const avance = tiempo.total ? (actual / tiempo.total) * 100 : 0;
  const detenido = estado === 'pausado' || estado === 'terminado';
  const sonando = estado === 'reproduciendo';

  return (
    <div ref={marco} className="group/rep @container absolute inset-0 overflow-hidden bg-ink">
      {/* El iframe es 80px más alto por arriba y por abajo que el marco visible. YouTube ajusta el video al ancho,
          así que el video se ve completo, y lo que YouTube pinta en los bordes del iframe (barra con título,
          foto y nombre del canal arriba; logo de YouTube abajo a la derecha) queda fuera del recorte. */}
      <div className="absolute inset-x-0 -top-20 -bottom-20">
        <div
          ref={destino}
          className="absolute top-0 left-0 [&>iframe]:size-full"
          style={{ width: `${escala * 100}%`, height: `${escala * 100}%`, transform: escala === 1 ? undefined : `scale(${1 / escala})`, transformOrigin: '0 0' }}
        />
      </div>

      {/* Capa que recibe los clics: el iframe no recibe el mouse, así YouTube no muestra su barra */}
      <button type="button" onClick={alternar} aria-label={sonando ? textos.pausar : textos.reproducir} className="absolute inset-0 cursor-pointer border-0 bg-transparent p-0" />

      {/* Franja superior: el reproductor de YouTube muestra el título unos segundos al arrancar */}
      {!vertical && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[72px] bg-gradient-to-b from-ink to-transparent" />}

      {/* Mientras carga: fondo de la marca con un indicador (sin imágenes); al arrancar se desvanece */}
      <div
        aria-hidden="true"
        className={
          'pointer-events-none absolute inset-0 flex items-center justify-center bg-ink transition-opacity duration-500 ' +
          (estado === 'cargando' ? 'opacity-100' : 'opacity-0')
        }
      >
        <span className="relative size-12 animate-spin rounded-full border-[3px] border-gold/30 border-t-gold" />
      </div>

      {/* En pausa o al terminar: nuestra portada, no la pantalla de YouTube con videos sugeridos */}
      {detenido && <div className="absolute inset-0">{portadaPausa(alternar, iniciado)}</div>}

      {/* Arrancó sin sonido porque el navegador no lo permitió: un toque lo activa */}
      {avisoSonido && sonando && (
        <button
          type="button"
          onClick={activarSonido}
          className="absolute top-4 left-1/2 inline-flex -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full border-0 bg-gold px-4 py-2.5 text-[13px] font-bold whitespace-nowrap text-ink shadow-[0_10px_30px_rgba(0,0,0,.35)]"
        >
          <VolumeX size={16} aria-hidden="true" />
          {textos.activarSonido}
        </button>
      )}

      {/* Barra de controles. En marcos angostos (Shorts) el avance va en su propia línea, arriba de los botones;
          en los muy angostos (celular) se oculta el tiempo para que quepan todos los botones */}
      <div
        className={
          'absolute inset-x-0 bottom-0 flex items-center gap-2.5 @max-[360px]:flex-wrap @max-[360px]:justify-between @max-[360px]:gap-y-1 @max-[360px]:px-3 bg-gradient-to-t from-ink/95 via-ink/70 to-transparent px-3 pt-10 pb-3 transition-opacity duration-300 md:gap-3 md:px-5 md:pb-4 ' +
          (estado === 'reproduciendo' ? 'opacity-0 group-hover/rep:opacity-100 focus-within:opacity-100' : 'opacity-100') +
          (estado === 'cargando' ? ' invisible' : '')
        }
      >
        <BotonControl etiqueta={sonando ? textos.pausar : textos.reproducir} onClick={alternar}>
          {sonando ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} className="ml-0.5" fill="currentColor" strokeWidth={0} />}
        </BotonControl>
        <span className="w-[86px] flex-none text-center @max-[230px]:hidden text-[12px] font-semibold text-white tabular-nums md:text-[13px]">
          {mmss(actual)} / {mmss(tiempo.total)}
        </span>
        <div className="relative flex h-10 min-w-0 flex-1 items-center @max-[360px]:order-first @max-[360px]:h-7 @max-[360px]:basis-full">
          <div className="pointer-events-none absolute inset-x-0 h-1.5 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-gold" style={{ width: `${avance}%` }} />
          </div>
          <input
            type="range"
            min={0}
            max={tiempo.total || 0}
            step={0.5}
            value={actual}
            aria-label={textos.progreso}
            aria-valuetext={`${mmss(actual)} / ${mmss(tiempo.total)}`}
            onChange={(e) => setArrastrando(Number(e.target.value))}
            onPointerUp={(e) => buscar(Number(e.currentTarget.value))}
            onKeyUp={(e) => buscar(Number(e.currentTarget.value))}
            className="relative h-10 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-gold [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gold [&::-webkit-slider-thumb]:shadow-[0_0_0_4px_rgba(221,189,98,.25)]"
          />
        </div>
        <BotonControl etiqueta={silencio ? textos.activarSonido : textos.silenciar} onClick={sonido}>
          {silencio ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </BotonControl>
        {conSubtitulos && (
          <BotonControl etiqueta={subtitulos ? textos.quitarSubtitulos : textos.subtitulos} onClick={alternarSubtitulos}>
            {subtitulos ? <Captions size={18} /> : <CaptionsOff size={18} />}
          </BotonControl>
        )}
        <BotonControl etiqueta={completa ? textos.salirPantallaCompleta : textos.pantallaCompleta} onClick={pantalla}>
          {completa ? <Minimize size={17} /> : <Maximize size={17} />}
        </BotonControl>
      </div>
    </div>
  );
}
