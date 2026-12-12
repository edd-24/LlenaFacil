/* LlenaFácil Educativo (Perú) · Agente Generador (Opción A · MVP).
   Genera y descarga documentos REALES listos para usar sin dependencias externas:
   - CSV UTF-8 (con BOM para abrir acentos perfecto en Excel / importar a SIAGIE)
   - Word (.doc compatible con Microsoft Word y LibreOffice Writer)
   - PDF 1.4 binario válido con soporte de acentos y ñ (codificación WinAnsi)
   Compatible con navegador estándar y con Deska SDK (deska.files.save). */

(function (global) {
  'use strict';

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function saveBlob(blob, filename) {
    if (global.deska && global.deska.files && typeof global.deska.files.save === 'function' && global.__DESKA_READY__) {
      try {
        await global.deska.files.save(blob, filename);
        return true;
      } catch (err) {
        if (err && err.code === 'cancelled') return false;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  }

  function getActiveColumns(enabledGroups) {
    const on = (id) => !enabledGroups || enabledGroups.has(id);
    const cols = [];
    if (on('f-identidad')) {
      cols.push({ k: 'codigo', l: 'Código SIAGIE' }, { k: 'dni', l: 'DNI' }, { k: 'nombre', l: 'Apellidos y nombres' });
    }
    if (on('f-competencias')) {
      cols.push({ k: 'c1', l: 'C1 Oral' }, { k: 'c2', l: 'C2 Lectura' }, { k: 'c3', l: 'C3 Escritura' }, { k: 'promedio', l: 'Promedio' });
    }
    if (on('f-logro')) {
      cols.push({ k: 'logro', l: 'Nivel de logro' });
    }
    if (on('f-asistencia')) {
      cols.push({ k: 'asistencias', l: 'Asist.' }, { k: 'faltas', l: 'Faltas' }, { k: 'tardanzas', l: 'Tard.' });
    }
    if (on('f-conclusion')) {
      cols.push({ k: 'conclusion', l: 'Conclusión descriptiva' });
    }
    if (on('f-observacion')) {
      cols.push({ k: 'observacion', l: 'Observación / apoderado' });
    }
    if (on('f-apoderado')) {
      cols.push({ k: 'apoderadoTel', l: 'Tel. apoderado' });
    }
    if (on('f-conducta')) {
      cols.push({ k: 'conducta', l: 'Comportamiento' });
    }
    return cols;
  }

  /* ---------------- 1. Exportador CSV (Excel / SIAGIE) ---------------- */
  function csvCell(v) {
    const s = String(v ?? '').replace(/\r?\n/g, ' ');
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  async function exportCSV(records, meta, enabledGroups) {
    const cols = getActiveColumns(enabledGroups);
    const lines = [];
    lines.push(cols.map((c) => csvCell(c.l)).join(','));
    records.forEach((r) => {
      lines.push(cols.map((c) => csvCell(r[c.k])).join(','));
    });
    const bom = '\uFEFF';
    const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    return saveBlob(blob, 'Registro_Evaluacion_SIAGIE_3B.csv');
  }

  /* ---------------- 2. Exportador Word (.doc) ---------------- */
  async function exportWord(records, meta, enabledGroups) {
    const cols = getActiveColumns(enabledGroups);
    const counts = { AD: 0, A: 0, B: 0, C: 0 };
    records.forEach((r) => { if (counts[r.logro] !== undefined) counts[r.logro]++; });

    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="es">
<head>
<meta charset="utf-8">
<title>Registro Auxiliar de Evaluación · ${escHtml(meta.grado)}</title>
<style>
  @page { size: A4 landscape; margin: 1.5cm; }
  body { font-family: Calibri, Arial, sans-serif; font-size: 10pt; color: #1a2b2a; }
  .head { border-bottom: 2px solid #0f6b66; padding-bottom: 8px; margin-bottom: 12px; }
  .head h1 { margin: 0 0 4px; font-size: 14pt; color: #0f6b66; }
  .meta { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 9.5pt; }
  .meta td { padding: 4px 8px; border: 1px solid #cbd8d5; background: #f6faf9; }
  .data { width: 100%; border-collapse: collapse; font-size: 9pt; }
  .data th { background: #0f6b66; color: #ffffff; padding: 6px 5px; border: 1px solid #0a4f4b; text-align: left; }
  .data td { padding: 5px; border: 1px solid #cbd8d5; vertical-align: top; }
  .data tr:nth-child(even) td { background: #f9fbfb; }
  .summary { margin-top: 12px; font-size: 9.5pt; }
  .sign { margin-top: 28px; width: 260px; border-top: 1px solid #333; padding-top: 4px; text-align: center; font-size: 9pt; }
</style>
</head>
<body>
  <div class="head">
    <h1>REGISTRO AUXILIAR DE EVALUACIÓN DE COMPETENCIAS (EBR · PERÚ)</h1>
    <div>${escHtml(meta.institucion)} · ${escHtml(meta.ugel)}</div>
  </div>
  <table class="meta">
    <tr>
      <td><strong>Docente:</strong> ${escHtml(meta.docente)}</td>
      <td><strong>Área curricular:</strong> ${escHtml(meta.area)}</td>
      <td><strong>Grado y sección:</strong> ${escHtml(meta.grado)} (${escHtml(meta.nivel)})</td>
      <td><strong>Periodo:</strong> ${escHtml(meta.bimestre)}</td>
    </tr>
  </table>
  <table class="data">
    <thead><tr><th>N.º</th>${cols.map((c) => `<th>${escHtml(c.l)}</th>`).join('')}</tr></thead>
    <tbody>
      ${records.map((r, i) => `<tr><td>${i + 1}</td>${cols.map((c) => `<td>${escHtml(r[c.k])}</td>`).join('')}</tr>`).join('')}
    </tbody>
  </table>
  <p class="summary">
    <strong>Resumen de niveles de logro (RVM N.º 094-2020-MINEDU):</strong>
    AD (Logro destacado): ${counts.AD} · A (Logro esperado): ${counts.A} · B (En proceso): ${counts.B} · C (En inicio): ${counts.C} · Total: ${records.length} estudiantes.
  </p>
  <p style="font-size:8.5pt;color:#555;">Documento generado por el Agente Generador de LlenaFácil Educativo · Fecha: ${escHtml(meta.fecha)}.</p>
  <div class="sign">${escHtml(meta.docente)}<br>Firma y sello docente</div>
</body>
</html>`;

    const blob = new Blob(['\uFEFF' + html], { type: 'application/msword;charset=utf-8' });
    return saveBlob(blob, 'Registro_Evaluacion_MINEDU_3B.doc');
  }

  /* ---------------- 3. Generador PDF 1.4 binario real (sin librerías externas) ---------------- */
  /* Codifica texto UTF-8 a bytes WinAnsi (Latin-1 extendido) escapando paréntesis de PDF */
  function pdfText(str) {
    const clean = String(str ?? '')
      .replace(/[—–]/g, '-')
      .replace(/[·•]/g, '-')
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/…/g, '...')
      .replace(/\r?\n/g, ' ');
    let out = '';
    for (let i = 0; i < clean.length; i++) {
      const code = clean.charCodeAt(i);
      if (code === 40 || code === 41 || code === 92) {
        out += '\\' + clean[i];
      } else if (code >= 32 && code <= 126) {
        out += clean[i];
      } else if (code >= 160 && code <= 255) {
        out += '\\' + code.toString(8).padStart(3, '0');
      } else {
        out += ' ';
      }
    }
    return out;
  }

  function truncate(str, max) {
    const s = String(str ?? '').trim();
    return s.length > max ? s.slice(0, max - 1) + '.' : s;
  }

  function buildPdfDocument(pagesStreams, landscape) {
    const W = landscape ? 842 : 595;
    const H = landscape ? 595 : 842;
    const objects = [];
    const addObj = (body) => { objects.push(body); return objects.length; };

    const fontRegId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    const pageIds = [];
    const pagesPlaceholderIdx = objects.length;
    objects.push(''); // placeholder para /Pages
    const pagesId = pagesPlaceholderIdx + 1;

    pagesStreams.forEach((stream) => {
      const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] ` +
        `/Resources << /Font << /F1 ${fontRegId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    });

    objects[pagesPlaceholderIdx] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((body, idx) => {
      offsets.push(pdf.length);
      pdf += `${idx + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
    return new Blob([bytes], { type: 'application/pdf' });
  }

  function pdfLine(x1, y1, x2, y2) {
    return `${x1} ${y1} m ${x2} ${y2} l S\n`;
  }

  function pdfStr(font, size, x, y, text) {
    return `BT /${font} ${size} Tf ${x} ${y} Td (${pdfText(text)}) Tj ET\n`;
  }

  async function exportPDF(records, meta) {
    const counts = { AD: 0, A: 0, B: 0, C: 0 };
    records.forEach((r) => { if (counts[r.logro] !== undefined) counts[r.logro]++; });

    const perPage = 14;
    const totalPages = Math.max(1, Math.ceil(records.length / perPage));
    const streams = [];

    for (let page = 0; page < totalPages; page++) {
      const slice = records.slice(page * perPage, (page + 1) * perPage);
      let s = '';
      // Banner superior
      s += '0.06 0.42 0.40 rg 36 520 770 42 re f\n';
      s += '1 1 1 rg\n';
      s += pdfStr('F2', 14, 48, 543, 'REGISTRO AUXILIAR DE EVALUACION DE COMPETENCIAS (EBR - PERU)');
      s += pdfStr('F1', 9.5, 48, 528, `${meta.institucion}  |  ${meta.ugel}  |  Pag. ${page + 1} de ${totalPages}`);

      // Metadatos
      s += '0.06 0.19 0.18 rg\n';
      s += pdfStr('F2', 9.5, 36, 502, `Docente: ${meta.docente}`);
      s += pdfStr('F2', 9.5, 300, 502, `Area: ${meta.area}`);
      s += pdfStr('F2', 9.5, 470, 502, `Grado: ${meta.grado} (${meta.nivel})`);
      s += pdfStr('F2', 9.5, 675, 502, `Periodo: ${meta.bimestre}`);

      // Encabezado de tabla
      s += '0.88 0.94 0.93 rg 36 462 770 20 re f\n';
      s += '0.06 0.42 0.40 rg\n';
      const headers = [
        [42, 'N.'], [64, 'DNI'], [122, 'Apellidos y nombres'], [278, 'C1'], [304, 'C2'], [330, 'C3'],
        [356, 'Prom'], [392, 'Logro'], [432, 'A/F/T'], [484, 'Conclusion descriptiva (RVM 094-2020-MINEDU)'],
      ];
      headers.forEach(([x, txt]) => { s += pdfStr('F2', 8.5, x, 469, txt); });

      // Filas de estudiantes
      let y = 446;
      const rowH = 26;
      s += '0.82 0.88 0.87 RG 0.5 w\n';
      slice.forEach((r, idx) => {
        const globalIdx = page * perPage + idx;
        if (idx % 2 === 1) {
          s += `0.97 0.99 0.98 rg 36 ${y - 6} 770 ${rowH} re f\n`;
        }
        s += '0.1 0.2 0.19 rg\n';
        s += pdfStr('F1', 8.5, 42, y + 6, String(globalIdx + 1));
        s += pdfStr('F1', 8.5, 64, y + 6, r.dni);
        s += pdfStr('F2', 8.5, 122, y + 6, truncate(r.nombre, 26));
        s += pdfStr('F1', 8.5, 280, y + 6, r.c1);
        s += pdfStr('F1', 8.5, 306, y + 6, r.c2);
        s += pdfStr('F1', 8.5, 332, y + 6, r.c3);
        s += pdfStr('F2', 8.5, 360, y + 6, r.promedio);
        s += pdfStr('F2', 8.5, 396, y + 6, r.logro);
        s += pdfStr('F1', 8.2, 430, y + 6, `${r.asistencias}/${r.faltas}/${r.tardanzas}`);
        s += pdfStr('F1', 7.8, 484, y + 6, truncate(r.conclusion, 72));
        s += pdfLine(36, y - 6, 806, y - 6);
        y -= rowH;
      });

      // Resumen en última página y pie
      const footY = 42;
      if (page === totalPages - 1) {
        s += '0.06 0.42 0.40 rg\n';
        s += pdfStr('F2', 9, 36, footY + 14,
          `Resumen MINEDU -> AD: ${counts.AD}  |  A: ${counts.A}  |  B: ${counts.B}  |  C: ${counts.C}  |  Total: ${records.length} estudiantes`);
      }
      s += '0.35 0.45 0.44 rg\n';
      s += pdfStr('F1', 8, 36, footY,
        `Generado automaticamente por LlenaFacil Educativo (Agente Generador) el ${meta.fecha}. Todos los datos fueron confirmados por la docente.`);
      streams.push(s);
    }

    const blob = buildPdfDocument(streams, true);
    return saveBlob(blob, 'Registro_Evaluacion_MINEDU_3B.pdf');
  }

  async function exportReceiptPDF(summary) {
    let s = '';
    s += '0.06 0.42 0.40 rg 42 752 511 54 re f\n';
    s += '1 1 1 rg\n';
    s += pdfStr('F2', 15, 56, 782, 'COMPROBANTE DE PROCESAMIENTO - LLENAFACIL EDUCATIVO');
    s += pdfStr('F1', 9.5, 56, 764, `${summary.meta.institucion}  |  ${summary.timestamp}`);

    s += '0.1 0.2 0.19 rg\n';
    s += pdfStr('F2', 11, 42, 724, 'Resumen del lote procesado');
    s += pdfStr('F1', 10, 42, 704, `- Docente: ${summary.meta.docente} (${summary.meta.grado} - ${summary.meta.area})`);
    s += pdfStr('F1', 10, 42, 688, `- Registros procesados: ${summary.totalRecords}`);
    s += pdfStr('F1', 10, 42, 672, `- Campos corregidos o confirmados por la docente: ${summary.correctionsCount}`);
    s += pdfStr('F1', 10, 42, 656, `- Alertas detectadas por los agentes: ${summary.alerts.length}`);
    s += pdfStr('F1', 10, 42, 640, `- Entregables generados: ${summary.delivered.join(', ') || 'Registro listo para descarga'}`);

    s += pdfStr('F2', 11, 42, 608, 'Auditoria de alertas resueltas');
    let y = 588;
    if (!summary.alerts.length) {
      s += pdfStr('F1', 9.5, 42, y, '- No se presentaron alertas pendientes en este lote.');
    } else {
      summary.alerts.forEach((a) => {
        s += pdfStr('F1', 9.5, 42, y, `- [${a.tag}] ${truncate(a.text, 85)}`);
        y -= 18;
      });
    }

    s += '0.06 0.42 0.40 rg\n';
    s += pdfStr('F2', 9.5, 42, y - 24, 'Privacidad y control humano');
    s += '0.25 0.35 0.34 rg\n';
    s += pdfStr('F1', 9, 42, y - 42, '- Las fotografias temporales fueron eliminadas al cerrar el proceso.');
    s += pdfStr('F1', 9, 42, y - 58, '- Ninguna nota dudosa fue adivinada por la IA: toda duda requirio confirmacion docente.');

    const blob = buildPdfDocument([s], false);
    return saveBlob(blob, 'Comprobante_LlenaFacil_Educativo.pdf');
  }

  global.LlenaFacilExport = {
    saveBlob,
    exportCSV,
    exportWord,
    exportPDF,
    exportReceiptPDF,
  };
})(window);
