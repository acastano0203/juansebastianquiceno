import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { encabezados, enlaceSeguro, textoDe } from '../../lib/blog';

// Dibuja el contenido de un artículo (JSON del editor) con los estilos del sitio. Solo conoce estos bloques: cualquier
// otra cosa se ignora, así que un artículo no puede meter código en la página.
// Los estilos de .articulo (src/index.css) los comparte el editor del panel: se escribe viendo cómo va a quedar.

const MARCAS = {
  bold: (h) => <strong>{h}</strong>,
  italic: (h) => <em>{h}</em>,
  strike: (h) => <s>{h}</s>,
  link: (h, { href }) => {
    const destino = enlaceSeguro(href);
    if (!destino) return h;
    if (destino.startsWith('/')) return <Link to={destino}>{h}</Link>;
    if (/^https?:/.test(destino)) {
      return (
        <a href={destino} target="_blank" rel="noopener noreferrer">
          {h}
        </a>
      );
    }
    return <a href={destino}>{h}</a>;
  },
};

const BLOQUES = {
  paragraph: (n, h) => <p>{h}</p>,
  bulletList: (n, h) => <ul>{h}</ul>,
  orderedList: (n, h) => <ol start={n.attrs?.start || 1}>{h}</ol>,
  listItem: (n, h) => <li>{h}</li>,
  blockquote: (n, h) => <blockquote>{h}</blockquote>,
  horizontalRule: () => <hr />,
  hardBreak: () => <br />,
  image: (n) => (/^https:\/\//.test(n.attrs?.src || '') ? <img src={n.attrs.src} alt={n.attrs.alt || ''} loading="lazy" decoding="async" /> : null),
};

function dibujar(nodo) {
  if (nodo.type === 'text') return (nodo.marks || []).reduce((h, m) => MARCAS[m.type]?.(h, m.attrs || {}) ?? h, nodo.text);
  const hijos = nodo.content?.map((n, i) => <Fragment key={i}>{dibujar(n)}</Fragment>);
  return BLOQUES[nodo.type]?.(nodo, hijos) ?? null;
}

export default function Contenido({ doc }) {
  const titulos = encabezados(doc);
  let i = 0;
  return (
    <div className="articulo">
      {(doc?.content || []).map((n, k) => {
        if (n.type !== 'heading') return <Fragment key={k}>{dibujar(n)}</Fragment>;
        if (!textoDe(n).trim()) return null;
        const { id, nivel } = titulos[i++];
        const Tag = nivel === 3 ? 'h3' : 'h2';
        return (
          <Tag key={k} id={id}>
            {n.content.map((h, j) => (
              <Fragment key={j}>{dibujar(h)}</Fragment>
            ))}
          </Tag>
        );
      })}
    </div>
  );
}
