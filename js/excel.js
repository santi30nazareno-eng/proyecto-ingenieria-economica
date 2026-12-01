/* Produce standards-based .xlsx downloads in the browser, with no external scripts. */
(function (root) {
  'use strict';

  const encoder = new TextEncoder();
  const xml = value => String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
  const zipSums = Array.from({ length: 256 }, (_, n) => {
    for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const relations = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const packages = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const numberFormats = { number: 164, money: 165, percent: 166, date: 167 };
  const formatCodes = ['#,##0.########', '"$"#,##0.00', '0.00####%', 'dd/mm/yyyy'];

  function checksum(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = zipSums[(crc ^ byte) & 255] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function zip(files) {
    const contents = [], directory = [];
    let offset = 0;
    for (const [filename, body] of Object.entries(files)) {
      const name = encoder.encode(filename), data = encoder.encode(body);
      const crc = checksum(data);
      const header = new Uint8Array(30 + name.length), shared = new DataView(header.buffer);
      shared.setUint32(0, 0x04034b50, true);
      shared.setUint16(4, 20, true);
      shared.setUint16(6, 0x800, true); // UTF-8 filenames, uncompressed.
      shared.setUint16(12, 33, true); // Jan 1, 1980 in DOS format.
      shared.setUint32(14, crc, true);
      shared.setUint32(18, data.length, true);
      shared.setUint32(22, data.length, true);
      shared.setUint16(26, name.length, true);
      header.set(name, 30);
      contents.push(header, data);

      const central = new Uint8Array(46 + name.length), index = new DataView(central.buffer);
      index.setUint32(0, 0x02014b50, true);
      index.setUint16(4, 20, true);
      index.setUint16(6, 20, true);
      index.setUint16(8, 0x800, true);
      index.setUint16(14, 33, true);
      index.setUint32(16, crc, true);
      index.setUint32(20, data.length, true);
      index.setUint32(24, data.length, true);
      index.setUint16(28, name.length, true);
      index.setUint32(42, offset, true);
      central.set(name, 46);
      directory.push(central);
      offset += header.length + data.length;
    }
    const directorySize = directory.reduce((size, part) => size + part.length, 0);
    const end = new Uint8Array(22), info = new DataView(end.buffer);
    info.setUint32(0, 0x06054b50, true);
    info.setUint16(8, directory.length, true);
    info.setUint16(10, directory.length, true);
    info.setUint32(12, directorySize, true);
    info.setUint32(16, offset, true);
    const output = new Uint8Array(offset + directorySize + end.length);
    let cursor = 0;
    for (const chunk of [...contents, ...directory, end]) {
      output.set(chunk, cursor);
      cursor += chunk.length;
    }
    return output;
  }

  function styleSheet() {
    const numeric = Object.values(numberFormats);
    const xf = (n, font, fill) => `<xf numFmtId="${n}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`;
    const styles = [
      xf(0, 0, 0), xf(0, 3, 4), xf(0, 2, 2),
      ...numeric.map(n => xf(n, 2, 2)), ...numeric.map(n => xf(n, 1, 3))
    ];
    const fill = color => `<fill><patternFill patternType="solid"><fgColor rgb="${color}"/><bgColor indexed="64"/></patternFill></fill>`;
    const font = (color, bold = false) => `<font><sz val="11"/><name val="Calibri"/>${bold ? '<b/>' : ''}<color rgb="${color}"/></font>`;
    return `${declaration}<styleSheet xmlns="${main}">
      <numFmts count="4">${formatCodes.map((format, i) => `<numFmt numFmtId="${164 + i}" formatCode="${xml(format)}"/>`).join('')}</numFmts>
      <fonts count="4">${font('FF172C50')}${font('FF3E326E', true)}${font('FF183C6B')}${font('FFFFFFFF', true)}</fonts>
      <fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('FFE5F0FF')}${fill('FFEEE9FF')}${fill('FF304D8D')}</fills>
      <borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
      <cellXfs count="${styles.length}">${styles.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
    </styleSheet>`;
  }

  function worksheet(rows) {
    const validation = [];
    const body = rows.map((row, ri) => {
      const tallNote = typeof row[1] === 'string' ? Math.ceil(row[1].length / 72) * 16 : 0;
      const tallHeader = row[0]?.header ? Math.ceil(String(row[0].value).length / 36) * 16 : 0;
      const height = Math.max(22, tallNote + 4, tallHeader + 4);
      const cells = row.map((cell, ci) => {
        const address = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[ci] + (ri + 1);
        const descriptor = cell && typeof cell === 'object' ? cell : { value: cell };
        const offset = (numberFormats[descriptor.format] ?? 164) - 164;
        if (descriptor.f) {
          const cached = Number.isFinite(descriptor.v) ? `<v>${descriptor.v}</v>` : '';
          return `<c r="${address}" s="${7 + offset}"><f>${xml(descriptor.f.replace(/^=/, ''))}</f>${cached}</c>`;
        }
        const value = descriptor.value;
        if (descriptor.options) {
          const line = `"${descriptor.options.join(',')}"`;
          validation.push(`<dataValidation type="list" allowBlank="0" showErrorMessage="1" errorTitle="Selecciona una opción" error="El valor debe ser una de las opciones de la lista." sqref="${address}"><formula1>${xml(line)}</formula1></dataValidation>`);
        }
        const index = descriptor.header ? 1 : descriptor.input ? (typeof value === 'number' ? 3 + offset : 2) : 0;
        if (typeof value === 'number' && Number.isFinite(value)) return `<c r="${address}" s="${index}"><v>${value}</v></c>`;
        return `<c r="${address}" s="${index}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
      }).join('');
      return `<row r="${ri + 1}" ht="${height}" customHeight="1">${cells}</row>`;
    }).join('');
    const rules = validation.length ? `<dataValidations count="${validation.length}">${validation.join('')}</dataValidations>` : '';
    return `${declaration}<worksheet xmlns="${main}">
      <sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews>
      <cols><col min="1" max="1" width="43" customWidth="1"/><col min="2" max="2" width="76" customWidth="1"/><col min="3" max="6" width="23" customWidth="1"/></cols>
      <sheetData>${body}</sheetData>${rules}</worksheet>`;
  }

  function workbook(sheets) {
    const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
    const rel = (id, type, target) => `<Relationship Id="${id}" Type="${relations}/${type}" Target="${target}"/>`;
    const files = {
      '[Content_Types].xml': `${declaration}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
        <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
        <Default Extension="xml" ContentType="application/xml"/>
        <Override PartName="/xl/workbook.xml" ContentType="${mime}.sheet.main+xml"/>
        <Override PartName="/xl/styles.xml" ContentType="${mime}.styles+xml"/>
        ${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${mime}.worksheet+xml"/>`).join('')}
      </Types>`,
      '_rels/.rels': `${declaration}<Relationships xmlns="${packages}">${rel('rId1', 'officeDocument', 'xl/workbook.xml')}</Relationships>`,
      'xl/workbook.xml': `${declaration}<workbook xmlns="${main}" xmlns:r="${relations}">
        <bookViews><workbookView/></bookViews>
        <sheets>${sheets.map((sheet, i) => `<sheet name="${xml(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>
        <calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1"/>
      </workbook>`,
      'xl/_rels/workbook.xml.rels': `${declaration}<Relationships xmlns="${packages}">
        ${rel('styles', 'styles', 'styles.xml')}${sheets.map((_, i) => rel('rId' + (i + 1), 'worksheet', 'worksheets/sheet' + (i + 1) + '.xml')).join('')}
      </Relationships>`,
      'xl/styles.xml': styleSheet()
    };
    sheets.forEach((sheet, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = worksheet(sheet.rows); });
    return zip(files);
  }

  function model(entry) {
    return (root.ExcelModel || require('./excel-model.js')).build(entry);
  }

  function makeEditable(entry) {
    return makeFromRows(model(entry).rows);
  }

  function makeFromRows(rows) {
    return workbook([{ name: 'Ejercicio', rows }]);
  }

  function makeAllEditable(entries, groups = []) {
    const index = [
      [{ value: 'Ingeniería Económica', header: true }],
      ['Primer parcial', 'Ejercicios de clase. Cada pestaña contiene sus entradas editables, resultados y procedimiento.'],
      ['Cómo editar', 'Cambia las celdas azules. Las celdas lilas se recalculan con fórmulas de Excel.'],
      ['Pestaña', 'Ejercicio']
    ];
    const sheets = entries.map(entry => {
      const name = entry.id.replace(/[\\/:?*\[\]]/g, '_').slice(0, 31);
      index.push([name, entry.title]);
      return { name, rows: model(entry).rows };
    });
    const sourceIndex = new Map(entries.map(entry => [entry.id, entry]));
    const groupRows = [
      [{ value: 'Ejercicios de las Unidades 1 y 2', header: true }],
      ['Organización', 'Apariciones ordenadas por unidad y material. Los ejercicios repetidos comparten la misma pestaña editable.'],
      ['Unidad', 'Material', 'Orden', 'Ejercicio', 'Pestaña editable']
    ];
    for (const group of groups) {
      for (const [index, item] of group.items.entries()) {
        const entry = sourceIndex.get(item.id);
        if (!entry) throw Error(`El ejercicio ${item.id} del índice no tiene hoja editable.`);
        groupRows.push([`Unidad ${group.unit}`, group.title, index + 1, item.title, entry.id.slice(0, 31)]);
      }
    }
    return workbook([{ name: 'Índice', rows: index }, ...(groups.length ? [{ name: 'Grupo 9', rows: groupRows }] : []), ...sheets]);
  }

  root.ExcelExport = { makeEditable, makeAllEditable, makeFromRows };
  if (typeof module !== 'undefined') module.exports = root.ExcelExport;
})(typeof window !== 'undefined' ? window : globalThis);
