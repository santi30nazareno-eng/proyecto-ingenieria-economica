(function () {
  'use strict';
  const { Finance: F, Course, ClassCourse, AnnuityClass, ReferenceExercises, Diagrams, ExcelModel, ExcelExport, Worksheet } = window;
  const modules = Course.modules;
  const peerFiles = [...new Map(ReferenceExercises.exercises.map(entry => [entry.source.name, entry.source])).values()];
  const classFiles = [...ClassCourse.files, AnnuityClass.file, ...peerFiles];
  const classExercises = [...ClassCourse.exercises, ...AnnuityClass.exercises, ...ReferenceExercises.exercises];
  const peerGroups = ReferenceExercises.groups || [];
  const main = document.querySelector('#main');
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const normalized = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const readNames = () => {
    try { return JSON.parse(localStorage.getItem('ie-members')) || ClassCourse.members; }
    catch { return ClassCourse.members; }
  };
  const projectTitle = 'Proyecto del Primer Parcial';
  const drafts = new Map();
  let currentCalculator;

  function navigation(id) {
    let previousGroup;
    $('#navigation').innerHTML = modules.map((topic, index) => {
      const group = topic.group === previousGroup ? '' : `<p class="nav-group">${esc(topic.group)}</p>`;
      previousGroup = topic.group;
      const selected = id === topic.id ? ' class="active" aria-current="page"' : '';
      return `${group}<a href="#${topic.id}"${selected}><span>${String(index + 1).padStart(2,'0')}</span>${esc(topic.title)}</a>`;
    }).join('');
    for (const [key, link] of [['inicio', '.home-link'], ['ejercicios-clase', '.class-link'], ['ejercicios-grupo-9', '.peer-link'], ['calculadora', '.calculator-link'], ['fuentes', '.sources-link']]) {
      const selected = key === id;
      const element = $(link);
      if (!element) continue;
      element.classList.toggle('active', selected);
      if (selected) element.setAttribute('aria-current', 'page');
      else element.removeAttribute('aria-current');
    }
  }

  function cards(topics) {
    return topics.map(topic => `<a href="#${topic.id}" class="module-card">
      <div class="card-top"><span class="number-badge">${String(modules.indexOf(topic) + 1).padStart(2,'0')}</span><span class="card-tag">${esc(topic.group)}</span></div>
      <h3>${esc(topic.title)}</h3><p>${esc(topic.desc)}</p><span class="card-action">Abrir tema ↗</span>
    </a>`).join('');
  }

  function home() {
    const names = readNames();
    main.innerHTML = `<section class="hero">
      <div><div class="hero-university">
        <img class="university-crest" src="assets/illustrations/escudo-uae.png" alt="Escudo de la Universidad Agraria del Ecuador" width="305" height="306">
        <p class="eyebrow">UNIVERSIDAD AGRARIA DEL ECUADOR</p>
      </div>
        <h1>Ingeniería Económica</h1><p class="project-subtitle">${projectTitle} · Semanas 1 a 8</p>
        <p>El valor del dinero cambia con el tiempo. La Ingeniería Económica permite comparar inversiones, pagos y alternativas de financiamiento llevando sus valores a una fecha común.</p>
        <div class="hero-actions"><a class="button light" href="#temas">Explorar temas ↗</a>
        <a class="source-link" href="#ejercicios-clase">Abrir ejercicios y hojas de cálculo ↗</a>
        <a class="source-link" href="#calculadora">Calculadora multifuncional ↗</a></div>
      </div>
      <div class="hero-media">
        <img class="hero-image" src="assets/illustrations/valor-del-dinero.jpg" alt="Tres pilas de monedas de altura creciente junto a un reloj, sobre papel cuadriculado." width="1536" height="1024" fetchpriority="high">
        <div class="hero-visual" aria-label="Ejemplo de interés simple y compuesto">
          <p class="eyebrow">UN MISMO CAPITAL, DOS RESULTADOS</p>
          <strong>${F.money(1000)}</strong><p>Al 10 % anual durante 3 años</p>
          <div class="visual-foot"><span>Interés simple<strong>${F.money(1000 * (1 + .1 * 3))}</strong></span><span>Interés compuesto<strong>${F.money(1000 * 1.1 ** 3)}</strong></span></div>
        </div>
      </div></section>
      <section class="team" aria-labelledby="team-title"><div>
        <p class="eyebrow">FACULTAD DE CIENCIAS AGRARIAS</p><h2 id="team-title">Datos del proyecto</h2>
        <div class="academic">Carrera de Ingeniería en Ciencias de la Computación<br>
        Asignatura: Ingeniería Económica<br>Periodo académico 2026–2027, ciclo II<br>
        Docente: Ing. María del Pilar Avilés Vera</div>
        <p id="team-status" class="status-note" role="status"></p></div>
        <div class="team-fields">${Array.from({ length: 5 }, (_, i) => `<label>Integrante ${i + 1}<input type="text" class="member" maxlength="100" value="${esc(names[i] || '')}" placeholder="Nombre completo"></label>`).join('')}</div>
      </section>
      <section id="temas"><div class="section-head"><div><h2>Contenidos del primer parcial</h2>
        <p>${modules.length} temas con conceptos, fórmulas y ejercicios.</p></div>
        <input id="module-search" type="search" aria-label="Buscar un tema" placeholder="Buscar un tema…"></div>
        <div class="module-grid" id="module-grid">${cards(modules)}</div></section>
      <a class="class-banner illustrated-banner" href="#ejercicios-clase"><img src="assets/illustrations/hojas-de-ejercicios.jpg" alt="" width="1536" height="1024" loading="lazy"><div><h2>Ejercicios de clase</h2>
        <p>${classExercises.length} ejercicios y variantes con hojas de cálculo que puedes editar en la página.</p></div>
        <span class="button">Ver ejercicios ↗</span></a>
      <div class="home-quick-links"><a class="button secondary" href="#ejercicios-grupo-9">Ejercicios de las Unidades 1 y 2 ↗</a>
        <a class="button secondary" href="#calculadora">Abrir calculadora multifuncional ↗</a></div>`;
    $('#module-search').addEventListener('input', ({ target }) => {
      const query = normalized(target.value.trim());
      const matches = modules.filter(topic => normalized(topic.title + ' ' + topic.desc).includes(query));
      $('#module-grid').innerHTML = matches.length ? cards(matches) : '<p>No se encontraron temas.</p>';
    });
    document.querySelectorAll('.member').forEach(input => input.addEventListener('input', () => {
      try {
        localStorage.setItem('ie-members', JSON.stringify(Array.from(document.querySelectorAll('.member'), field => field.value)));
        $('#team-status').textContent = 'Integrantes guardados.';
      } catch { $('#team-status').textContent = 'Este navegador no permite guardar los cambios.'; }
    }));
  }

  const tabs = [['conceptos', 'Conceptos'], ['formulas', 'Fórmulas'], ['ejercicios', 'Ejercicios']];
  function selectTab(id, focus = false) {
    for (const [key] of tabs) {
      const chosen = key === id;
      const tab = $('#tab-' + key);
      tab.classList.toggle('active', chosen);
      tab.setAttribute('aria-selected', String(chosen));
      tab.tabIndex = chosen ? 0 : -1;
      $('#panel-' + key).hidden = !chosen;
      if (chosen && focus) tab.focus();
    }
  }

  function topicPage(topic) {
    const choices = [{ text: topic.example, data: topic.defaults, flows: topic.flows },
      ...topic.exercises.map(ex => ({ text: ex.text, data: { ...topic.defaults, ...ex.data }, flows: ex.flows || topic.flows }))];
    const sample = F[topic.calc](topic.defaults, topic.flows);
    const related = classExercises.filter(entry => entry.base === topic.id);
    main.innerHTML = `<div class="breadcrumb"><a href="#inicio">Inicio</a> / ${esc(topic.group)}</div>
      <div class="module-header"><div><p class="eyebrow">PRIMER PARCIAL</p><h1>${esc(topic.title)}</h1><p>${esc(topic.desc)}</p></div></div>
      <div class="tabs" role="tablist" aria-label="Contenido del tema">${tabs.map(([key, label]) =>
        `<button role="tab" id="tab-${key}" data-tab="${key}" aria-controls="panel-${key}" aria-selected="false" tabindex="-1">${label}</button>`).join('')}</div>
      <section class="panel" id="panel-conceptos" role="tabpanel" aria-labelledby="tab-conceptos">
        <div class="concept-grid">${topic.theory.map(([heading, body], index) => `<article class="article concept-card">
          <h2>${heading}</h2><p>${body}</p>${window.ConceptVisuals.render(topic.id, index)}
        </article>`).join('')}</div>
      </section>
      <section class="panel" id="panel-formulas" role="tabpanel" aria-labelledby="tab-formulas" hidden>
        <div class="theory-grid"><div class="formula-panel"><h2>Fórmulas y variables</h2>
          ${topic.formulas.map(formula => `<div class="formula">${esc(formula)}</div>`).join('')}
          <p>${topic.variables}</p></div>
          <article class="article"><h2>Sustitución de valores</h2><p>${esc(topic.substitution || sample.steps.at(-1))}</p></article>
        </div></section>
      <section class="panel" id="panel-ejercicios" role="tabpanel" aria-labelledby="tab-ejercicios" hidden>
        <label for="exercise-picker" class="exercise-picker-label">Selecciona un ejercicio</label>
        <select id="exercise-picker" class="exercise-picker">${choices.map((ex, i) => `<option value="${i}">${i === 0 ? 'Ejemplo resuelto' : 'Ejercicio propuesto ' + i} · ${esc(ex.text.slice(0, 120))}${ex.text.length > 120 ? '…' : ''}</option>`).join('')}</select>
        <div id="exercise-area"></div>
        ${related.length ? `<details class="related"><summary>Ejercicios de clase de este tema (${related.length})</summary><ul>${related.map(entry => `<li><a href="#${entry.id}">${esc(entry.title)}</a></li>`).join('')}</ul></details>` : ''}
      </section>`;
    document.querySelectorAll('[data-tab]').forEach(button => {
      button.onclick = () => selectTab(button.dataset.tab);
      button.onkeydown = event => {
        const index = tabs.findIndex(([key]) => key === button.dataset.tab);
        const shift = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        if (shift || ['Home', 'End'].includes(event.key)) {
          event.preventDefault();
          const target = shift ? (index + shift + tabs.length) % tabs.length : event.key === 'Home' ? 0 : tabs.length - 1;
          selectTab(tabs[target][0], true);
        }
      };
    });
    const picker = $('#exercise-picker');
    const load = () => {
      const selected = choices[Number(picker.value)];
      renderCalculator(topic, { ...selected, id: topic.id + '-' + (Number(picker.value) + 1), title: topic.title });
    };
    picker.onchange = load;
    load();
    selectTab('conceptos');
  }

  function renderCalculator(topic, exercise) {
    const hasFlows = ['timeline', 'equivalent'].includes(topic.calc);
    currentCalculator = { topic, exercise, last: null };
    $('#exercise-area').innerHTML = `<article class="exercise statement"><h2>Enunciado</h2><p>${esc(exercise.text)}</p></article>
      <section class="workbook" aria-labelledby="sheet-title">
        <div class="workbook-header"><div><h2 id="sheet-title">Hoja de cálculo editable</h2><p>Modifica los datos directamente en la cuadrícula.</p></div>
          <button type="button" id="download-excel" class="button">↓ Descargar Excel</button></div>
        <div class="workbook-tools">
          <span class="sheet-legend">Entrada editable</span><span class="sheet-legend legend-result">Celda con fórmula</span>
          <div class="sheet-tool-actions">
            ${hasFlows ? '<button type="button" id="add-flow" class="button secondary small">+ Añadir movimiento</button>' : ''}
            <button type="button" id="restore" class="button secondary small">Restaurar datos</button>
          </div>
        </div>
        <div id="worksheet"></div>
        <div class="workbook-feedback"><p id="error" class="error" role="alert"></p><p id="export-status" class="status-note" role="status"></p></div>
      </section>
      <section id="result" class="result-panel worksheet-result"></section><div id="visuals"></div>`;
    $('#restore').onclick = () => {
      drafts.delete(exercise.id);
      loadWorksheet(exercise.data, exercise.flows || []);
    };
    if (hasFlows) $('#add-flow').onclick = () => {
      const active = currentCalculator.last;
      if (!active) return;
      if (active.flows.length >= 24) {
        $('#error').textContent = 'Puedes registrar hasta 24 movimientos.';
        return;
      }
      loadWorksheet(active.data, [...active.flows, { a: 1000, t: 1, side: 'debt' }]);
      $(`[data-flow-index="${active.flows.length}"][data-flow-key="a"]`)?.focus();
    };
    $('#download-excel').onclick = () => {
      const { last } = currentCalculator;
      if (!last) return;
      try {
        const procedureStart = rows => rows.findIndex(row => row[0]?.header && row[0].value === 'Procedimiento');
        const refreshed = ExcelModel.build(entryForModel(last.data, last.flows, last.result)).rows;
        const rows = [...last.rows.slice(0, procedureStart(last.rows)), ...refreshed.slice(procedureStart(refreshed))];
        const bytes = ExcelExport.makeFromRows(rows);
        download(bytes, exercise.id + '.xlsx');
        $('#export-status').textContent = 'Excel descargado con tus cambios y sus fórmulas.';
      } catch (error) {
        $('#export-status').textContent = 'No se pudo generar el Excel. ' + error.message;
      }
    };
    const saved = drafts.get(exercise.id);
    loadWorksheet(saved?.data || exercise.data, saved?.flows || exercise.flows || [], saved?.rows);
  }

  function entryForModel(data, flows, result) {
    const { topic, exercise } = currentCalculator;
    return { data, flows, result, title: exercise.title, example: exercise.text, calc: topic.calc,
      source: exercise.source, audit: exercise.audit };
  }

  function loadWorksheet(data, flows, savedRows) {
    const priorResult = F[currentCalculator.topic.calc](data, flows);
    const model = savedRows ? { rows: savedRows } : ExcelModel.build(entryForModel(data, flows, priorResult));
    Worksheet.render($('#worksheet'), model, {
      canRemove: flows.length > 1,
      onUpdate: rows => updateFromWorksheet(rows, data, flows),
      onRemove: index => {
        const active = currentCalculator.last;
        if (!active || active.flows.length <= 1) return;
        loadWorksheet(active.data, active.flows.filter((_, i) => i !== index));
        $('#add-flow')?.focus();
      }
    });
  }

  function formatMetric(metric) {
    if (metric.percent) return F.num(metric.value * 100) + ' %';
    if (metric.plain) return F.num(metric.value);
    return F.money(metric.value);
  }

  function updateFromWorksheet(rows, initialData, initialFlows) {
    const { exercise, topic } = currentCalculator;
    try {
      const incomplete = rows.flat().find(cell => cell?.input && cell.value === null);
      if (incomplete) throw Error('Completa la celda marcada. Escribe números sin separador de miles.');
      const { data, flows } = Worksheet.readBindings(rows, initialData, initialFlows);
      const result = F[topic.calc](data, flows);
      if (rows.flat().some(cell => cell?.error)) throw Error('Revisa las celdas con error antes de descargar.');
      currentCalculator.last = { result, data, flows, rows };
      drafts.set(exercise.id, currentCalculator.last);
      $('#error').textContent = '';
      $('#download-excel').disabled = false;
      if ($('#add-flow')) $('#add-flow').disabled = false;
      $('#result').innerHTML = `<h2>Resultados</h2><div class="result-grid">${result.metrics.map(metric =>
        `<div><span>${esc(metric.label)}</span><strong>${esc(formatMetric(metric))}</strong></div>`).join('')}</div>
        <h3>Procedimiento</h3><div class="formula">${esc(result.formula)}</div>
        <ol class="steps">${result.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
        <p class="interpretation">${esc(result.interpretation)}</p>`;
      $('#visuals').innerHTML = (result.flows ? Diagrams.timelineSVG(result) : '') +
        (result.chart ? Diagrams.chartSVG(result.chart) : '') + (result.rows ? Diagrams.tableHTML(result) : '');
    } catch (error) {
      currentCalculator.last = null;
      $('#error').textContent = error.message;
      $('#download-excel').disabled = true;
      if ($('#add-flow')) $('#add-flow').disabled = true;
      $('#result').innerHTML = '<h2>Revisa los datos</h2><p>Ingresa valores válidos para ver el procedimiento.</p>';
      $('#visuals').textContent = '';
    }
    $('#export-status').textContent = '';
  }

  function download(bytes, name) {
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function peerIndex() {
    const occurrences = peerGroups.reduce((count, group) => count + group.items.length, 0);
    main.innerHTML = `<div class="breadcrumb"><a href="#inicio">Inicio</a> / Ejercicios de las Unidades 1 y 2</div>
      <div class="exercise-intro peer-intro"><div><p class="eyebrow">MATERIAL DE CLASE</p>
        <h1>Ejercicios de las Unidades 1 y 2</h1>
        <p>${occurrences} apariciones ordenadas según las diapositivas, talleres y tareas. Si un caso se repite, se abre la misma hoja editable.</p></div>
        <img src="assets/illustrations/hojas-de-ejercicios.jpg" alt="Calculadora junto a una hoja cuadriculada" width="1536" height="1024"></div>
      <div class="peer-search-row"><label for="peer-search">Buscar ejercicio</label>
        <input type="search" id="peer-search" placeholder="Título, tema o enunciado" autocomplete="off">
        <a href="assets/Ejercicios-de-clase-revisados.xlsx" class="button secondary" download>↓ Libro editable completo</a></div>
      <div id="peer-list"></div>`;
    const show = () => {
      const query = normalized($('#peer-search').value.trim());
      const html = [1, 2].map(unit => {
        const groupHtml = peerGroups.filter(group => group.unit === unit).map(group => {
          const matches = group.items.map((item, index) => ({ item, index, entry: classExercises.find(entry => entry.id === item.id) }))
            .filter(({ item, entry }) => entry && normalized(group.title + ' ' + item.title + ' ' + entry.example).includes(query));
          if (!matches.length) return '';
          return `<section class="peer-group"><div class="peer-group-heading"><div><h3>${esc(group.title)}</h3>
            <p>${group.items.length} ${group.items.length === 1 ? 'caso' : 'casos'} en el material</p></div>
            <a href="${esc(group.url)}" target="_blank" rel="noopener noreferrer">Ver material ↗</a></div>
            <ol class="peer-exercise-list">${matches.map(({ item, index, entry }) => `<li>
              <a href="#${esc(item.id)}"><span class="peer-number">${String(index + 1).padStart(2, '0')}</span>
                <span><strong>${esc(item.title)}</strong><small>${esc(modules.find(topic => topic.id === entry.base)?.title || 'Ejercicio financiero')}</small>
                  ${item.note ? `<em>${esc(item.note)}</em>` : ''}</span><span class="peer-open">Abrir hoja ↗</span></a>
            </li>`).join('')}</ol></section>`;
        }).join('');
        return groupHtml ? `<section class="peer-unit"><div class="peer-unit-title"><span>0${unit}</span><h2>Unidad ${unit}</h2></div>${groupHtml}</section>` : '';
      }).join('');
      $('#peer-list').innerHTML = html || '<p>No se encontraron ejercicios con ese texto.</p>';
    };
    $('#peer-search').oninput = show;
    show();
  }

  function bank() {
    const ordered = [classFiles[2], classFiles[3], classFiles[0], classFiles[1], ...classFiles.slice(4)];
    main.innerHTML = `<div class="breadcrumb"><a href="#inicio">Inicio</a> / Ejercicios de clase</div>
      <div class="exercise-intro"><div><h1>Ejercicios de clase</h1>
        <p>Selecciona un ejercicio para editar sus datos directamente en la hoja de cálculo.</p></div>
        <img src="assets/illustrations/hojas-de-ejercicios.jpg" alt="Calculadora azul junto a una hoja cuadriculada en azul y lila." width="1536" height="1024">
      </div>
      <div class="sheet-class-toolbar">
        <label for="class-source">Material <select id="class-source"><option value="">Todos</option>
          ${ordered.map((file, i) => `<option value="${i}">${esc(file.group)}</option>`).join('')}</select></label>
        <input type="search" id="class-search" aria-label="Buscar ejercicios" placeholder="Buscar por tema, título o enunciado">
        <a class="button secondary" href="#ejercicios-grupo-9">Ver ejercicios por unidad ↗</a>
        <a class="button" href="assets/Ejercicios-de-clase-revisados.xlsx" download>↓ Libro conjunto</a>
      </div><div id="class-list"></div>`;
    const show = () => {
      const query = normalized($('#class-search').value.trim());
      const source = $('#class-source').value;
      const groups = ordered
        .filter((_, index) => source === '' || Number(source) === index)
        .map(file => ({ file, entries: classExercises.filter(entry => {
          const topic = modules.find(item => item.id === entry.base)?.title || '';
          return entry.source.name === file.name && normalized(topic + ' ' + entry.title + ' ' + entry.example).includes(query);
        }) }))
        .filter(group => group.entries.length);
      $('#class-list').innerHTML = groups.map(({ file, entries }) =>
        `<section><div class="section-head"><div><h2>${esc(file.group)}</h2><p>${entries.length} ejercicios y variantes</p></div></div>
          <div class="class-grid">${entries.map(entry => `<a class="class-card" href="#${entry.id}">
            <h3>${esc(entry.title)}</h3><p>${esc(entry.example)}</p><span class="card-action">Abrir hoja de cálculo ↗</span>
          </a>`).join('')}</div></section>`
      ).join('') || '<p>No hay ejercicios que coincidan con los filtros.</p>';
    };
    $('#class-source').onchange = show;
    $('#class-search').oninput = show;
    show();
  }

  function classroomExercise(entry) {
    const topic = modules.find(module => module.id === entry.base);
    const inPeerIndex = peerGroups.some(group => group.items.some(item => item.id === entry.id));
    main.innerHTML = `<div class="breadcrumb"><a href="#inicio">Inicio</a> / <a href="${inPeerIndex ? '#ejercicios-grupo-9' : '#ejercicios-clase'}">${inPeerIndex ? 'Ejercicios por unidad' : 'Ejercicios de clase'}</a></div>
      <h1>${esc(entry.title)}</h1>
      ${topic ? `<p class="example-context"><a href="#${topic.id}">Consultar ${esc(topic.title.toLowerCase())} ↗</a></p>` : ''}
      ${entry.audit ? `<div class="notice"><strong>Observación de revisión.</strong> ${esc(entry.audit)}</div>` : ''}
      <div id="exercise-area"></div>`;
    renderCalculator(entry, {
      id: entry.id, title: entry.title, text: entry.example, data: entry.defaults, flows: entry.flows,
      audit: entry.audit
    });
  }

  function sources() {
    main.innerHTML = `<div class="breadcrumb"><a href="#inicio">Inicio</a> / Bibliografía</div>
      <h1>Bibliografía y convenciones</h1>
      <article class="source"><h2>Guía oficial del proyecto</h2>
        <p>Avilés Vera, María del Pilar. <em>Proyecto de parciales</em>. Ingeniería Económica, Universidad Agraria del Ecuador, ciclo II 2026–2027. La guía solicita tres apartados por tema, ejercicios con datos modificables y un máximo de cinco integrantes. El alcance de esta entrega sigue los doce temas indicados para el primer parcial.</p></article>
      <article class="source"><h2>Libros de clase y talleres</h2><p>Los enunciados de estos materiales identifican el libro y la hoja correspondiente. Las observaciones quedan junto a cada ejercicio. Los libros originales se ofrecen para consulta.</p>
        <ul>${classFiles.filter(file => file.url).map(file => `<li><a href="${file.url}" download="${esc(file.name)}">${esc(file.name)}</a></li>`).join('')}</ul></article>
      <article class="source"><h2>Material de las Unidades 1 y 2</h2><p>Se verificaron las diapositivas, talleres y tareas disponibles en el sitio del Grupo 9. El índice agrupa sus ejercicios y conserva las variantes de fecha focal y plazo.</p>
        <a href="https://sites.google.com/view/ingenieroeconmicoscomp?usp=sharing" target="_blank" rel="noopener noreferrer" class="source-link">Consultar material ↗</a></article>
      <article class="source"><h2>Alcance de los materiales</h2><p>Se consultaron la guía oficial, los libros disponibles y los datos de ejercicios facilitados en la conversación. Falta la colección íntegra de materiales de las semanas 1 a 8. La teoría y los ejercicios propuestos incorporan explicaciones complementarias.</p></article>
      ${Course.sources.filter(source => /^https?:/.test(source.url)).map(source => `<article class="source">
        <h2>${esc(source.name)}</h2><p>${esc(source.desc)}</p>
        <a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer" class="source-link">Consultar publicación ↗</a></article>`).join('')}
      <article class="source"><h2>Convenciones de cálculo</h2><p>Los importes se expresan en USD. Se usan 12 meses, 24 quincenas o 52 semanas financieras por año cuando corresponde. Para días, la base 360 o 365 se elige según el ejercicio. El cálculo conserva la precisión hasta el resultado, salvo los ejemplos que indican un redondeo intermedio. En los diagramas se agrupan los flujos del mismo signo y fecha para facilitar la lectura.</p></article>`;
  }

  function closeMenu() {
    $('#sidebar').classList.remove('open');
    $('#menu-toggle').setAttribute('aria-expanded', 'false');
  }
  function route() {
    const hash = location.hash.slice(1);
    if (hash === 'main') return;
    const id = hash || 'inicio';
    const topic = modules.find(module => module.id === id);
    const entry = classExercises.find(exercise => exercise.id === id);
    navigation(topic?.id || (entry ? (peerGroups.some(group => group.items.some(item => item.id === entry.id)) ? 'ejercicios-grupo-9' : 'ejercicios-clase') : id));
    if (topic) topicPage(topic);
    else if (entry) classroomExercise(entry);
    else if (id === 'ejercicios-grupo-9') peerIndex();
    else if (id === 'calculadora') window.MultiCalculator.mount(main);
    else if (id === 'ejercicios-clase') bank();
    else if (id === 'fuentes') sources();
    else home();
    closeMenu();
    if (id === 'temas') $('#temas').scrollIntoView();
    else window.scrollTo(0, 0);
    const pageTitle = id === 'calculadora' ? 'Calculadora multifuncional'
      : id === 'ejercicios-grupo-9' ? 'Ejercicios de las Unidades 1 y 2'
      : id === 'ejercicios-clase' ? 'Ejercicios de clase'
      : id === 'fuentes' ? 'Bibliografía y convenciones'
      : topic?.title || entry?.title || projectTitle;
    document.title = pageTitle + ' · Ingeniería Económica';
  }
  $('#menu-toggle').onclick = () => {
    const opened = $('#sidebar').classList.toggle('open');
    $('#menu-toggle').setAttribute('aria-expanded', String(opened));
  };
  $('#print').onclick = () => window.print();
  $('.skip').onclick = event => { event.preventDefault(); main.focus(); };
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
  window.addEventListener('hashchange', route);
  route();
})();
