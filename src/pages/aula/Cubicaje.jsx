import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useI18n } from '../../i18n/LanguageContext';
import { CONTENEDOR_DEFAULT } from '../../cubicaje/config';
import { fechaConAnio } from '../../lib/format';
import { Button } from '../../components/ui/Button';
import { Download } from '../../components/ui/Icons';
import AccesoHerramientas from '../../components/aula/AccesoHerramientas';
import CubicajeEditor from '../../components/cubicaje/CubicajeEditor';
import VistaImpresion from '../../components/cubicaje/VistaImpresion';
import { useCubicajeEnVivo } from '../../components/cubicaje/useCubicajeEnVivo';

// /aula/cubicaje: el cubicaje del curso. A diferencia del que era público, no pide datos de contacto
// (ya sabemos quién es el alumno) ni crea prospectos: el reporte sale directo a su nombre.
function Herramienta() {
  const { t, lang } = useI18n();
  const { alumno } = useOutletContext();
  const [valor, setValor] = useState({ nombre: '', tipoContenedor: CONTENEDOR_DEFAULT, productos: [] });
  const { resultado, calculando, version } = useCubicajeEnVivo(valor.tipoContenedor, valor.productos);
  const apiRef = useRef(null);
  const [imprimir, setImprimir] = useState(null);
  const c = t('aula.cubicajeAula');

  useEffect(() => {
    if (!imprimir) return undefined;
    const titulo = document.title;
    document.title = 'Cubicaje_' + imprimir.cubicaje.nombre.replace(/[^\p{L}\p{N}]+/gu, '_');
    const id = setTimeout(() => {
      window.print();
      document.title = titulo;
    }, 80);
    return () => clearTimeout(id);
  }, [imprimir]);

  const descargar = () => {
    const nombre = valor.nombre.trim() || t('cub.nombreDefault', { f: fechaConAnio(new Date(), lang) });
    setImprimir({ cubicaje: { nombre, productos: valor.productos, resultado }, imagen: apiRef.current?.capturar() || null, n: Date.now() });
  };

  return (
    <>
      <div className="flex flex-col gap-6 print:hidden">
        <header className="flex max-w-[760px] flex-col gap-2">
          <span className="text-[11px] font-bold tracking-[0.12em] text-clay uppercase">{c.eyebrow}</span>
          <h1 className="m-0 font-serif text-[30px] leading-[1.1] font-semibold md:text-[38px]">{c.titulo}</h1>
          <p className="m-0 text-[15px] leading-[1.6] text-muted">{c.lead}</p>
        </header>
        <CubicajeEditor
          variante="diagnostico"
          valor={valor}
          onChange={setValor}
          resultado={resultado}
          calculando={calculando}
          version={version}
          apiRef={apiRef}
          acciones={
            resultado && (
              <div className="flex flex-col gap-2">
                <Button variant="gold" size="xl" className="w-full" onClick={descargar} disabled={calculando}>
                  <Download />
                  {c.descargar}
                </Button>
                <span className="text-center text-xs leading-normal text-muted">{c.nota}</span>
              </div>
            )
          }
        />
      </div>
      {imprimir && <VistaImpresion key={imprimir.n} cubicaje={imprimir.cubicaje} contacto={{ nombre: alumno.nombre }} imagen={imprimir.imagen} />}
    </>
  );
}

export default function Cubicaje() {
  return (
    <AccesoHerramientas>
      <Herramienta />
    </AccesoHerramientas>
  );
}
