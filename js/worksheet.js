(function (root) {
  'use strict';
  const day = 86400000;
  const dateFormat = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'UTC' });
  const numberFormat = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 8 });
  const { recalculate } = root.SheetEngine;
  const cloneRows = rows => rows.map(row => row.map(cell =>
    cell && typeof cell === 'object' ? { ...cell } : cell));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const dateFromSerial = serial => new Date((serial - 25569) * day);
  const format = cell => {
    if (cell.error) return cell.error;
    if (typeof cell.v !== 'number') return cell.v ?? '';
    if (cell.format === 'money') return root.Finance.money(cell.v);
    if (cell.format === 'percent') return numberFormat.format(cell.v * 100) + ' %';
    if (cell.format === 'date') {
      const date = dateFromSerial(cell.v);
      return Number.isNaN(date.getTime()) ? 'Fecha fuera de rango' : dateFormat.format(date);
    }
    return numberFormat.format(cell.v);
  };

  function inputValue(cell) {
    if (cell.format === 'percent') return String(Number((cell.value * 100).toPrecision(15)));
    if (cell.format === 'date') return dateFromSerial(cell.value).toISOString().slice(0, 10);
    return String(cell.value ?? '');
  }

  function parseInput(raw, cell) {
    if (cell.options) return cell.options.includes(raw) ? raw : null;
    const value = raw.trim();
    if (!value) return null;
    if (cell.format === 'text') return value;
    if (cell.format === 'date') {
      const timestamp = Date.parse(value + 'T00:00:00Z');
      return Number.isFinite(timestamp) ? timestamp / day + 25569 : null;
    }
    if (!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(value)) return null;
    const parsed = Number(value.replace(',', '.'));
    if (!Number.isFinite(parsed)) return null;
    return cell.format === 'percent' ? parsed / 100 : parsed;
  }

  function readBindings(rows, initialData, initialFlows) {
    const data = { ...initialData };
    const flows = initialFlows.map(flow => ({ ...flow }));
    const cells = rows.flat().filter(cell => cell?.input && cell.binding);

    function assign(cell) {
      let value = cell.value;
      const binding = cell.binding;
      if (value !== null && binding.values && Object.hasOwn(binding.values, value)) value = binding.values[value];
      if (value !== null && cell.format === 'percent') value *= 100;
      if (value !== null && cell.format === 'date') value = dateFromSerial(value).toISOString().slice(0, 10);
      const destination = binding.flow === undefined ? data : flows[binding.flow];
      destination[binding.key] = value ?? '';
    }
    for (const cell of cells) if (!cell.binding.when) assign(cell);
    for (const cell of cells) {
      const when = cell.binding.when;
      if (when && data[when.key] === when.value) assign(cell);
    }
    return { data, flows };
  }

  function render(target, model, callbacks) {
    let rows = cloneRows(model.rows);
    let selected;
    const first = rows.findIndex(row => row[0]?.header && row[0].value === 'Entradas editables');
    const end = rows.findIndex(row => row[0]?.header && row[0].value === 'Procedimiento');
    const visible = rows.slice(first, end).map((row, index) => [row, first + index]).filter(([row]) => row.length);
    const count = Math.max(2, ...visible.map(([row]) => row.length));
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    function cellMarkup(cell, ri, ci, row) {
      const address = letters[ci] + (ri + 1);
      const coordinate = `data-ri="${ri}" data-ci="${ci}" data-address="${address}"`;
      const name = typeof row[0] === 'string' ? row[0] : 'Celda ' + address;
      if (cell?.input) {
        const label = `${name}${ci > 1 ? (cell.binding?.key === 't' ? ' · Fecha' : cell.binding?.key === 'side' ? ' · Tipo' : '') : ''} · ${address}`;
        const flow = cell.binding?.flow === undefined ? '' : ` data-flow-index="${cell.binding.flow}" data-flow-key="${cell.binding.key}"`;
        const accessibility = `${coordinate}${flow} aria-label="${esc(label)}"`;
        const field = cell.options
          ? `<select ${accessibility}>${cell.options.map(value =>
              `<option${value === cell.value ? ' selected' : ''}>${esc(value)}</option>`).join('')}</select>`
          : `<input ${accessibility} type="${cell.format === 'date' ? 'date' : 'text'}" inputmode="${cell.format === 'text' ? 'text' : 'decimal'}" autocomplete="off" value="${esc(inputValue(cell))}">`;
        return `<td class="sheet-entry"><div class="sheet-field">${field}${cell.format === 'percent' ? '<span aria-hidden="true">%</span>' : ''}</div></td>`;
      }
      if (cell?.f) return `<td class="sheet-computed"><button type="button" ${coordinate} data-computed aria-label="${esc(name)} · ${address} · Ver fórmula"></button></td>`;
      const tag = ci === 0 ? 'th' : 'td';
      return `<${tag}${ci === 0 ? ' scope="row"' : ''}>${esc(cell)}${ci === 0 && row[1]?.binding?.flow !== undefined && callbacks.canRemove
        ? ` <button type="button" class="sheet-remove" data-remove="${row[1].binding.flow}" aria-label="Quitar movimiento ${row[1].binding.flow + 1}" title="Quitar movimiento">×</button>` : ''}</${tag}>`;
    }

    target.innerHTML = `<div class="sheet-formula-bar"><span class="sheet-address" aria-hidden="true">—</span><span class="sheet-fx" aria-hidden="true">ƒx</span><output class="sheet-formula-text" aria-label="Fórmula de la celda seleccionada">Selecciona una celda lila para ver su fórmula</output></div>
      <div class="sheet-scroll" tabindex="0" role="region" aria-label="Cuadrícula de la hoja de cálculo">
        <table class="sheet-grid" data-columns="${count}" aria-label="Celdas del ejercicio">
          <colgroup><col class="sheet-col-number"><col class="sheet-col-label">${Array.from({length:count - 1}, (_, i) => `<col class="${i === 0 ? 'sheet-col-value' : 'sheet-col-extra'}">`).join('')}</colgroup>
          <thead><tr><td aria-hidden="true"></td>${Array.from({length:count}, (_, i) => `<th scope="col">${letters[i]}</th>`).join('')}</tr></thead>
          <tbody>${visible.map(([row, ri]) => row[0]?.header
            ? `<tr class="sheet-group"><td class="sheet-number">${ri + 1}</td><th scope="row" colspan="${count}">${esc(row[0].value)}</th></tr>`
            : `<tr><td class="sheet-number">${ri + 1}</td>${row.map((cell, ci) => cellMarkup(cell, ri, ci, row)).join('')}${row.length < count ? `<td colspan="${count - row.length}" class="sheet-empty"></td>` : ''}</tr>`).join('')}</tbody>
        </table>
      </div>`;
    const computed = Array.from(target.querySelectorAll('[data-computed]'));
    function calc(notify) {
      rows = recalculate(rows);
      for (const output of computed) {
        const cell = rows[output.dataset.ri][output.dataset.ci];
        output.textContent = format(cell);
        output.classList.toggle('sheet-cell-error', Boolean(cell.error));
      }
      if (notify) callbacks.onUpdate(rows);
    }
    function select(field) {
      if (!field?.dataset.address) return;
      selected?.classList.remove('sheet-selected');
      selected = field;
      selected.classList.add('sheet-selected');
      const cell = rows[field.dataset.ri][field.dataset.ci];
      target.querySelector('.sheet-address').textContent = field.dataset.address;
      target.querySelector('.sheet-formula-text').textContent = cell.f
        ? '=' + cell.f.replace(/^=/, '') 
        : 'Entrada editable';
    }
    const grid = target.querySelector('.sheet-scroll');
    grid.addEventListener('focusin', event => select(event.target));
    grid.addEventListener('input', ({ target: field }) => {
      if (!field.matches('input[data-ri],select[data-ri]')) return;
      const cell = rows[field.dataset.ri][field.dataset.ci];
      cell.value = parseInput(field.value, cell);
      field.setAttribute('aria-invalid', String(cell.value === null));
      calc(true);
    });
    grid.addEventListener('click', ({ target: field }) => {
      if (field.matches('[data-remove]')) callbacks.onRemove(Number(field.dataset.remove));
      else if (field.matches('[data-address]')) select(field);
    });
    calc(true);
  }

  root.Worksheet = { render, readBindings };
})(window);
