import { useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Pilcrow, Quote, Redo2, Undo2 } from 'lucide-react';
import { useI18n } from '../../../i18n/LanguageContext';
import { Button } from '../../ui/Button';
import { enlaceSeguro, textoDe } from '../../../lib/blog';

// Editor visual del artículo (TipTap). Solo permite los bloques que sabe dibujar components/blog/Contenido.jsx:
// lo que se pega desde Word o Google Docs llega limpio, sin colores ni tipografías ajenas al sitio.
const EXTENSIONES = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    underline: false,
    link: { openOnClick: false, autolink: true, isAllowedUri: (url) => !!enlaceSeguro(url) },
  }),
  Image, // sin allowBase64: las imágenes se suben, no quedan dentro del texto
];

function Boton({ activo, etiqueta, Icono, ...rest }) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      title={etiqueta}
      aria-pressed={activo}
      // Sin esto, pulsar el botón quita la selección del texto
      onMouseDown={(e) => e.preventDefault()}
      className={'flex size-10 cursor-pointer items-center justify-center rounded-lg border-0 disabled:cursor-not-allowed disabled:opacity-35 ' + (activo ? 'bg-ink text-white' : 'bg-transparent text-ink hover:bg-mist-2')}
      {...rest}
    >
      <Icono size={18} aria-hidden="true" />
    </button>
  );
}

const Separador = () => <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />;

/**
 * inicial: contenido con el que arranca (después manda el editor). onCambio(doc) en cada cambio.
 * onSubir(archivo): sube la imagen y devuelve su dirección. onError(codigo): textos en blogAdmin.errores.
 */
export default function EditorTexto({ inicial, onCambio, onSubir, onError }) {
  const { t } = useI18n();
  const x = t('blogAdmin.editor');
  const archivoRef = useRef(null);
  const [subiendo, setSubiendo] = useState(false);
  const [enlace, setEnlace] = useState(null); // texto del campo de enlace; null: cerrado
  const [enlaceMalo, setEnlaceMalo] = useState(false);
  const insertarRef = useRef(null);

  const editor = useEditor({
    extensions: EXTENSIONES,
    content: inicial,
    onUpdate: ({ editor: e }) => onCambio(e.getJSON()),
    editorProps: {
      attributes: { class: 'articulo min-h-[420px] px-5 py-6 outline-none md:px-8', role: 'textbox', 'aria-multiline': 'true', 'aria-label': t('blogAdmin.contenido') },
      // Pegar o soltar un archivo de imagen lo sube
      handlePaste: (_, e) => insertarRef.current(e.clipboardData?.files),
      handleDrop: (_, e, __, movida) => !movida && insertarRef.current(e.dataTransfer?.files),
    },
  });

  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      vacio: !textoDe(e.getJSON()).trim() && !e.isActive('image') && e.state.doc.childCount <= 1,
      parrafo: e.isActive('paragraph'),
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      negrita: e.isActive('bold'),
      cursiva: e.isActive('italic'),
      lista: e.isActive('bulletList'),
      numerada: e.isActive('orderedList'),
      cita: e.isActive('blockquote'),
      enlace: e.isActive('link'),
      sinSeleccion: e.state.selection.empty,
      imagen: e.isActive('image') ? e.getAttributes('image').alt || '' : null,
      deshacer: e.can().undo(),
      rehacer: e.can().redo(),
    }),
  });

  const insertar = (archivos) => {
    const imagenes = [...(archivos || [])].filter((f) => f.type.startsWith('image/'));
    if (!imagenes.length) return false;
    (async () => {
      setSubiendo(true);
      try {
        for (const f of imagenes) {
          const src = await onSubir(f);
          editor.chain().focus().setImage({ src, alt: '' }).run();
        }
      } catch (e) {
        onError(e.codigo || 'subir');
      }
      setSubiendo(false);
    })();
    return true;
  };
  insertarRef.current = insertar;

  const orden = (fn) => () => fn(editor.chain().focus()).run();
  const abrirEnlace = () => {
    setEnlaceMalo(false);
    setEnlace(editor.getAttributes('link').href || '');
  };
  const aplicarEnlace = () => {
    const href = enlaceSeguro(enlace);
    if (!href) return setEnlaceMalo(true);
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    return setEnlace(null);
  };

  return (
    <div className="rounded-2xl border-[1.5px] border-line bg-white focus-within:border-ink">
      {/* Fija al bajar por un artículo largo */}
      <div className="sticky top-0 z-10 rounded-t-2xl border-b border-line bg-white">
        <div role="toolbar" aria-label={x.barra} className="flex flex-wrap items-center gap-0.5 p-2">
          <Boton Icono={Pilcrow} etiqueta={x.parrafo} activo={s.parrafo} onClick={orden((c) => c.setParagraph())} />
          <Boton Icono={Heading2} etiqueta={x.h2} activo={s.h2} onClick={orden((c) => c.toggleHeading({ level: 2 }))} />
          <Boton Icono={Heading3} etiqueta={x.h3} activo={s.h3} onClick={orden((c) => c.toggleHeading({ level: 3 }))} />
          <Separador />
          <Boton Icono={Bold} etiqueta={x.negrita} activo={s.negrita} onClick={orden((c) => c.toggleBold())} />
          <Boton Icono={Italic} etiqueta={x.cursiva} activo={s.cursiva} onClick={orden((c) => c.toggleItalic())} />
          <Boton Icono={Link2} etiqueta={x.enlace} activo={s.enlace} onClick={abrirEnlace} />
          <Separador />
          <Boton Icono={List} etiqueta={x.lista} activo={s.lista} onClick={orden((c) => c.toggleBulletList())} />
          <Boton Icono={ListOrdered} etiqueta={x.numerada} activo={s.numerada} onClick={orden((c) => c.toggleOrderedList())} />
          <Boton Icono={Quote} etiqueta={x.cita} activo={s.cita} onClick={orden((c) => c.toggleBlockquote())} />
          <Boton Icono={Minus} etiqueta={x.linea} onClick={orden((c) => c.setHorizontalRule())} />
          <Boton Icono={ImagePlus} etiqueta={x.imagen} disabled={subiendo} onClick={() => archivoRef.current.click()} />
          <Separador />
          <Boton Icono={Undo2} etiqueta={x.deshacer} disabled={!s.deshacer} onClick={orden((c) => c.undo())} />
          <Boton Icono={Redo2} etiqueta={x.rehacer} disabled={!s.rehacer} onClick={orden((c) => c.redo())} />
          {subiendo && (
            <span role="status" className="ml-2 text-[13px] text-muted">
              {t('blogAdmin.subiendo')}
            </span>
          )}
          <input
            ref={archivoRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-label={x.imagen}
            onChange={(e) => {
              insertar(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        {enlace !== null && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line bg-mist p-2.5">
            {s.sinSeleccion && !s.enlace ? (
              <span className="flex-1 px-2 text-sm text-muted">{x.enlaceAyuda}</span>
            ) : (
              <>
                <input
                  autoFocus
                  aria-label={x.enlace}
                  aria-invalid={enlaceMalo}
                  value={enlace}
                  placeholder={x.enlacePh}
                  onChange={(e) => {
                    setEnlace(e.target.value);
                    setEnlaceMalo(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      aplicarEnlace();
                    } else if (e.key === 'Escape') setEnlace(null);
                  }}
                  className="field min-h-10 min-w-[200px] flex-1 bg-white"
                />
                <Button variant="ink" size="sm" onClick={aplicarEnlace}>
                  {x.aplicar}
                </Button>
                {s.enlace && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      editor.chain().focus().extendMarkRange('link').unsetLink().run();
                      setEnlace(null);
                    }}
                  >
                    {x.quitarEnlace}
                  </Button>
                )}
                {enlaceMalo && (
                  <span role="alert" className="w-full px-2 text-[13px] text-[#8C1D18]">
                    {x.enlaceInvalido}
                  </span>
                )}
              </>
            )}
            <Button variant="outline" size="sm" onClick={() => setEnlace(null)}>
              {t('blogAdmin.cerrar')}
            </Button>
          </div>
        )}

        {/* Con una imagen seleccionada: su descripción, para Google y para quien no ve */}
        {s.imagen !== null && (
          <label className="flex flex-wrap items-center gap-2 border-t border-line bg-mist p-2.5 text-[13px] font-semibold">
            {t('blogAdmin.alt')}
            <input
              value={s.imagen}
              maxLength={200}
              placeholder={t('blogAdmin.altPh')}
              onChange={(e) => editor.commands.updateAttributes('image', { alt: e.target.value })}
              className="field min-h-10 min-w-[200px] flex-1 bg-white"
            />
          </label>
        )}
      </div>

      <div className="relative">
        {s.vacio && s.parrafo && <span className="pointer-events-none absolute top-6 left-5 text-[17px] leading-[1.75] text-off md:left-8">{x.ph}</span>}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
