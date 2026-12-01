/* Una sola calculadora para los doce temas del primer parcial. */
(function (root) {
  'use strict';

  const clone = value => JSON.parse(JSON.stringify(value));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);

  function metricText(metric) {
    const F = root.Finance;
    if (metric.percent) return F.num(metric.value * 100) + ' %';
    if (metric.plain) return F.num(metric.value);
    return F.money(metric.value);
  }

  function initialCase(topic, index) {
    if (index === 0) return {
      title: 'Caso inicial', statement: topic.example,
      data: clone(topic.defaults), flows: clone(topic.flows || [])
    };
    const exercise = topic.exercises[index - 1];
    return {
      title: 'Ejercicio ' + index, statement: exercise.text,
      data: { ...clone(topic.defaults), ...clone(exercise.data || {}) },
      flows: clone(exercise.flows || topic.flows || [])
    };
  }

  function mount(target) {
    const { Finance: F, Course, Worksheet, ExcelModel, ExcelExport, Diagrams } = root;
    if (!target || !F || !Course || !Worksheet || !ExcelModel || !ExcelExport || !Diagrams) {
      throw Error('No se pudo iniciar la calculadora multifuncional.');
    }
    const topics = Course.modules;
    const drafts = new Map();
    let current;
    const $ = selector => target.querySelector(selector);

    target.innerHTML = `<div class="breadcrumb"><a href="#inicio">Inicio</a> / Calculadora multifuncional</div>
      <section class="multi-intro"><div><p class="eyebrow">HERRAMIENTA DEL PRIMER PARCIAL</p>
        <h1>Calculadora multifuncional</h1>
        <p>Selecciona un tema, modifica los datos de la hoja y consulta el cálculo, las fórmulas y el diagrama en esta misma página.</p></div>
        <img src="assets/illustrations/hojas-de-ejercicios.jpg" alt="Calculadora y hoja de trabajo" width="1536" height="1024"></section>
      <div class="multi-controls">
        <label for="multi-topic">Operación <select id="multi-topic">${topics.map((topic, index) =>
          `<option value="${index}">${String(index + 1).padStart(2, '0')} · ${esc(topic.title)}</option>`).join('')}</select></label>
        <label for="multi-case">Datos de práctica <select id="multi-case"></select></label>
      </div>
      <article class="multi-statement"><div><span class="multi-kicker" id="multi-kind"></span>
        <h2 id="multi-name"></h2><p id="multi-prompt"></p></div>
        <a id="multi-content" class="button secondary" href="#interes-simple">Ver conceptos y fórmulas ↗</a></article>
      <section class="workbook multi-workbook" aria-labelledby="multi-sheet-title">
        <div class="workbook-header"><div><h2 id="multi-sheet-title">Datos editables y fórmulas</h2>
          <p>Las celdas azules son entradas; las lilas se calculan con fórmulas.</p></div>
          <button id="multi-download" class="button" type="button">↓ Descargar Excel</button></div>
        <div class="workbook-tools"><span class="sheet-legend">Entrada editable</span>
          <span class="sheet-legend legend-result">Celda con fórmula</span>
          <div class="sheet-tool-actions"><button id="multi-add" class="button secondary small" type="button" hidden>+ Movimiento</button>
            <button id="multi-clear" class="button secondary small" type="button">Limpiar</button>
            <button id="multi-reset" class="button secondary small" type="button">Restablecer datos</button>
            <button id="multi-calculate" class="button small" type="button">Calcular</button></div></div>
        <div id="multi-sheet"></div>
        <div class="workbook-feedback"><p id="multi-error" class="error" role="alert"></p>
          <p id="multi-status" class="status-note" role="status"></p></div></section>
      <section id="multi-result" class="result-panel multi-result" aria-live="polite"></section>
      <div id="multi-visuals"></div>`;

    function recordKey() { return current.topic.id + ':' + current.caseIndex; }

    function renderResult(result) {
      $('#multi-result').innerHTML = `<h2>Resultado</h2>
        <div class="result-grid">${result.metrics.map(metric =>
          `<div><span>${esc(metric.label)}</span><strong>${esc(metricText(metric))}</strong></div>`).join('')}</div>
        <h3>Fórmula y procedimiento</h3><div class="formula">${esc(result.formula)}</div>
        <ol class="steps">${result.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
        <p class="interpretation">${esc(result.interpretation)}</p>`;
      $('#multi-visuals').innerHTML = (result.flows ? Diagrams.timelineSVG(result) : '') +
        (result.chart ? Diagrams.chartSVG(result.chart) : '') +
        (result.rows ? Diagrams.tableHTML(result) : '');
    }

    function update(rows) {
      current.rows = rows;
      drafts.set(recordKey(), { rows, data: current.data, flows: current.flows });
      try {
        if (rows.flat().some(cell => cell?.input && cell.value === null)) {
          throw Error('Completa las celdas marcadas para calcular.');
        }
        const { data, flows } = Worksheet.readBindings(rows, current.initialData, current.initialFlows);
        const result = F[current.topic.calc](data, flows);
        if (rows.flat().some(cell => cell?.error)) throw Error('Revisa la fórmula o los datos marcados.');
        current.data = data;
        current.flows = flows;
        current.result = result;
        drafts.set(recordKey(), { rows, data, flows });
        $('#multi-error').textContent = '';
        $('#multi-download').disabled = false;
        $('#multi-add').disabled = false;
        renderResult(result);
      } catch (error) {
        current.result = null;
        $('#multi-error').textContent = error.message;
        $('#multi-download').disabled = true;
        $('#multi-add').disabled = true;
        $('#multi-result').innerHTML = '<h2>Revisa los datos</h2><p>Completa las entradas válidas para ver el procedimiento.</p>';
        $('#multi-visuals').textContent = '';
      }
      $('#multi-status').textContent = '';
    }

    function showSheet(savedRows) {
      let model;
      if (savedRows) model = { rows: savedRows };
      else {
        const result = F[current.topic.calc](current.data, current.flows);
        model = ExcelModel.build({
          calc: current.topic.calc, data: current.data, flows: current.flows, result,
          title: current.topic.title, example: current.case.statement
        });
      }
      Worksheet.render($('#multi-sheet'), model, {
        canRemove: current.flows.length > 1,
        onUpdate: update,
        onRemove: index => {
          if (!current.result || current.flows.length <= 1) return;
          current.flows = current.flows.filter((_, position) => position !== index);
          current.initialFlows = clone(current.flows);
          current.rows = null;
          showSheet();
        }
      });
    }

    function loadCase() {
      const topic = topics[Number($('#multi-topic').value)];
      const caseIndex = Number($('#multi-case').value);
      const example = initialCase(topic, caseIndex);
      const saved = drafts.get(topic.id + ':' + caseIndex);
      current = {
        topic, caseIndex, case: example,
        initialData: clone(saved?.data || example.data),
        initialFlows: clone(saved?.flows || example.flows),
        data: clone(saved?.data || example.data),
        flows: clone(saved?.flows || example.flows),
        rows: null, result: null
      };
      $('#multi-kind').textContent = topic.group + ' · ' + example.title;
      $('#multi-name').textContent = topic.title;
      $('#multi-prompt').textContent = example.statement;
      $('#multi-content').href = '#' + topic.id;
      $('#multi-add').hidden = !['timeline', 'equivalent'].includes(topic.calc);
      $('#multi-error').textContent = '';
      $('#multi-status').textContent = '';
      showSheet(saved?.rows);
    }

    function setTopic() {
      const topic = topics[Number($('#multi-topic').value)];
      $('#multi-case').innerHTML = `<option value="0">Caso inicial</option>` + topic.exercises.map((exercise, index) =>
        `<option value="${index + 1}">Ejercicio ${index + 1} · ${esc(exercise.text.slice(0, 65))}</option>`).join('');
      loadCase();
    }

    $('#multi-topic').addEventListener('change', setTopic);
    $('#multi-case').addEventListener('change', loadCase);
    $('#multi-clear').addEventListener('click', () => {
      for (const field of $('#multi-sheet').querySelectorAll('.sheet-entry input')) {
        field.value = '';
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
      $('#multi-status').textContent = 'Celdas numéricas vacías. Ingresa nuevos datos para calcular.';
      $('#multi-sheet').querySelector('.sheet-entry input')?.focus();
    });
    $('#multi-reset').addEventListener('click', () => {
      drafts.delete(recordKey());
      loadCase();
      $('#multi-status').textContent = 'Se restablecieron los datos del caso.';
    });
    $('#multi-calculate').addEventListener('click', () => {
      if (current.rows) update(current.rows);
      if (current.result) {
        $('#multi-status').textContent = 'Resultado actualizado con las entradas de la hoja.';
        $('#multi-result').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    $('#multi-add').addEventListener('click', () => {
      if (!current.result) return;
      if (current.flows.length >= 24) {
        $('#multi-error').textContent = 'Puedes registrar hasta 24 movimientos.';
        return;
      }
      current.flows = [...current.flows, current.topic.calc === 'timeline'
        ? { a: 1000, t: 1 } : { a: 1000, t: 1, side: 'debt' }];
      current.initialFlows = clone(current.flows);
      current.rows = null;
      showSheet();
    });
    $('#multi-download').addEventListener('click', () => {
      if (!current.result) return;
      try {
        const rows = ExcelModel.build({
          calc: current.topic.calc, data: current.data, flows: current.flows,
          result: current.result, title: current.topic.title, example: current.case.statement
        }).rows;
        const bytes = ExcelExport.makeFromRows(rows);
        const url = URL.createObjectURL(new Blob([bytes], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'calculadora-' + current.topic.id + '.xlsx';
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        $('#multi-status').textContent = 'Excel descargado con las entradas actuales y fórmulas editables.';
      } catch (error) {
        $('#multi-error').textContent = 'No se pudo descargar el Excel. ' + error.message;
      }
    });
    setTopic();
  }

  root.MultiCalculator = { mount, initialCase };
  if (typeof module !== 'undefined') module.exports = root.MultiCalculator;
})(typeof window !== 'undefined' ? window : globalThis);
