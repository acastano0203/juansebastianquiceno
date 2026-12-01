// Exporta los apuntes del alumno a un PDF con la identidad del sitio (A4, colores de la marca).
// jsPDF se carga solo al exportar, para no pesar en el resto del aula.

const COLOR = {
  ink: [18, 54, 56],
  gold: [221, 189, 98],
  clay: [153, 88, 55],
  muted: [74, 99, 100],
  line: [217, 230, 220],
  mist: [243, 248, 243],
  sage: [184, 216, 184],
};

/**
 * Las fuentes estándar del PDF solo cubren Latin-1: se cambian comillas tipográficas, guiones, viñetas, etc.
 * por su equivalente y se quita lo que no se puede dibujar (emojis), para que no salgan símbolos raros.
 */
export function textoPdf(s = '') {
  return String(s)
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[–—−]/g, '-')
    .replace(/[•●▪‣⁃]/g, '-')
    .replace(/…/g, '...')
    .replace(/[   ]/g, ' ')
    .replace(/\t/g, '    ')
    .replace(/[^\n\x20-\x7E¡-ÿ]/gu, '');
}

/** Nombre de archivo seguro: "apuntes-curso-cafe-juan-perez.pdf" */
export function nombreArchivo(base, persona = '') {
  const limpio = (x) =>
    x
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  return [limpio(base), limpio(persona)].filter(Boolean).join('-') + '.pdf';
}

/**
 * secciones: [{ etiqueta: 'Lección 3', titulo, apuntes: [{ texto, fecha }] }]
 * textos: { marca, titulo, curso, alumno, exportado, total, pagina, sitio }
 */
export async function exportarApuntesPdf({ secciones, alumno, textos, archivo }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 20; // margen
  const ANCHO = W - M * 2;
  const PIE = H - 16;
  let y = 0;

  const color = (c, tipo = 'text') => (tipo === 'text' ? doc.setTextColor(...c) : tipo === 'fill' ? doc.setFillColor(...c) : doc.setDrawColor(...c));
  const fuente = (familia, estilo, tam) => {
    doc.setFont(familia, estilo);
    doc.setFontSize(tam);
  };
  const nuevaPagina = () => {
    doc.addPage();
    // Franja delgada arriba en las páginas siguientes
    color(COLOR.ink, 'fill');
    doc.rect(0, 0, W, 6, 'F');
    y = 20;
  };
  const asegurar = (alto) => {
    if (y + alto > PIE - 6) nuevaPagina();
  };

  // ── Portada (encabezado de la primera página) ──
  color(COLOR.ink, 'fill');
  doc.rect(0, 0, W, 62, 'F');
  color(COLOR.gold, 'fill');
  doc.rect(M, 46, 24, 1.2, 'F');
  fuente('helvetica', 'bold', 8);
  color(COLOR.gold);
  doc.text(textoPdf(textos.marca).toUpperCase(), M, 18, { charSpace: 1.2 });
  fuente('times', 'bold', 28);
  color([255, 255, 255]);
  doc.text(textoPdf(textos.titulo), M, 32);
  fuente('helvetica', 'normal', 11);
  color(COLOR.sage);
  doc.text(textoPdf(textos.curso), M, 40);

  // Ficha: alumno, fecha y total
  y = 74;
  const total = secciones.reduce((n, s) => n + s.apuntes.length, 0);
  const ficha = [
    [textos.alumno, alumno],
    [textos.exportado, textos.fecha],
    [textos.total, String(total)],
  ];
  const col = ANCHO / ficha.length;
  ficha.forEach(([k, v], i) => {
    fuente('helvetica', 'bold', 7.5);
    color(COLOR.muted);
    doc.text(textoPdf(k).toUpperCase(), M + col * i, y, { charSpace: 0.6 });
    fuente('helvetica', 'normal', 11);
    color(COLOR.ink);
    doc.text(doc.splitTextToSize(textoPdf(v), col - 4)[0], M + col * i, y + 6);
  });
  y += 14;
  color(COLOR.line, 'draw');
  doc.setLineWidth(0.3);
  doc.line(M, y, W - M, y);
  y += 12;

  // ── Una sección por lección ──
  for (const s of secciones) {
    fuente('times', 'bold', 17);
    const tituloLineas = doc.splitTextToSize(textoPdf(s.titulo), ANCHO);
    asegurar(10 + tituloLineas.length * 7 + 20); // que el título no quede solo al final de la página
    fuente('helvetica', 'bold', 8);
    color(COLOR.clay);
    doc.text(textoPdf(s.etiqueta).toUpperCase(), M, y, { charSpace: 0.8 });
    y += 7;
    fuente('times', 'bold', 17);
    color(COLOR.ink);
    doc.text(tituloLineas, M, y);
    y += tituloLineas.length * 7 + 3;

    for (const a of s.apuntes) {
      fuente('helvetica', 'normal', 10.5);
      const lineas = doc.splitTextToSize(textoPdf(a.texto), ANCHO - 10);
      const ALTO_LINEA = 5.2;
      // Los apuntes largos se parten entre páginas, con la barra dorada en cada tramo
      let i = 0;
      let primero = true;
      while (i < lineas.length) {
        asegurar(primero ? 16 : 10);
        const caben = Math.max(1, Math.floor((PIE - 6 - y - (primero ? 8 : 4)) / ALTO_LINEA));
        const tramo = lineas.slice(i, i + caben);
        const alto = tramo.length * ALTO_LINEA + (primero ? 9 : 4);
        color(COLOR.mist, 'fill');
        doc.roundedRect(M, y - 4, ANCHO, alto + 2, 1.5, 1.5, 'F');
        color(COLOR.gold, 'fill');
        doc.rect(M, y - 4, 1.2, alto + 2, 'F');
        let yy = y + 1;
        if (primero) {
          fuente('helvetica', 'bold', 7.5);
          color(COLOR.muted);
          doc.text(textoPdf(a.fecha), M + 5, yy);
          yy += 5.5;
        }
        fuente('helvetica', 'normal', 10.5);
        color(COLOR.ink);
        doc.text(tramo, M + 5, yy, { lineHeightFactor: 1.4 });
        y += alto + 5;
        i += tramo.length;
        primero = false;
      }
    }
    y += 6;
  }

  // ── Pie con numeración en todas las páginas ──
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    color(COLOR.line, 'draw');
    doc.setLineWidth(0.3);
    doc.line(M, PIE, W - M, PIE);
    fuente('helvetica', 'normal', 8);
    color(COLOR.muted);
    doc.text(textoPdf(textos.sitio), M, PIE + 5);
    doc.text(textoPdf(textos.pagina.replace('{n}', p).replace('{total}', paginas)), W - M, PIE + 5, { align: 'right' });
  }

  doc.save(archivo);
}
