/* Worksheet recipes used by both the browser download and the static workbook. */
(function (root) {
  'use strict';

  const cellRef = (column, row) => '$' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[column] + '$' + row;
  const units = { years: 'Años', months: 'Meses', days: 'Días' };
  const types = { nominal: 'Nominal anual', effective: 'Efectiva anual', periodic: 'Efectiva periódica' };
  const regimes = { simple: 'Simple', compound: 'Compuesto' };
  const annuities = { ordinary: 'Vencida', due: 'Anticipada', deferred: 'Diferida vencida' };
  const gradients = { arithmetic: 'Aritmético', geometric: 'Geométrico' };
  const discounts = { commercial: 'Comercial', rational: 'Racional' };
  const roundModes = { yes: 'Sí', no: 'No' };

  function editable(value, binding, format = 'number', options) {
    return { input: true, value, format, options, binding: typeof binding === 'string' ? { key: binding } : binding };
  }

  class SheetModel {
    constructor(title, example, result) {
      this.result = result;
      this.rows = [[{ value: title, header: true }], ['Enunciado', example],
        ['Edición', 'Cambia las celdas azules. Las celdas lilas contienen fórmulas.'],
        ['Tasas', 'Escribe las tasas como porcentajes. Por ejemplo, ingresa 10 % para una tasa de diez por ciento.']];
      this.metrics = [];
      this.section('Entradas editables');
    }

    section(label) {
      this.rows.push([], [{ value: label, header: true }]);
    }

    add(row) {
      this.rows.push(row);
      return this.rows.length;
    }

    input(label, value, binding, format = 'number', options) {
      return cellRef(1, this.add([label, editable(value, binding, format, options)]));
    }

    formula(label, expression, value, format = 'number') {
      return cellRef(1, this.add([label, { f: expression, v: value, format }]));
    }

    compute() { this.section('Cálculos intermedios'); }
    results() { this.section('Resultados'); }

    metric(index, expression, label) {
      const metric = this.result.metrics[index];
      const ref = this.formula(label ?? metric.label, expression, metric.value,
        metric.percent ? 'percent' : metric.plain ? 'number' : 'money');
      this.metrics.push({ index, ref });
      return ref;
    }

    text(label, value) { return this.add([label, value]); }
  }

  function selectBinding(key, map, flow) {
    const values = Object.fromEntries(Object.entries(map).map(([value, label]) => [label, value]));
    return flow === undefined ? { key, values } : { key, flow, values };
  }

  function choose(sheet, label, map, selected, key) {
    return sheet.input(label, map[selected], selectBinding(key, map), 'text', Object.values(map));
  }

  function money(sheet, label, amount, binding) { return sheet.input(label, Number(amount), binding, 'money'); }
  function percent(sheet, label, amount, binding) { return sheet.input(label, Number(amount) / 100, binding, 'percent'); }

  function timeInputs(sheet, data, duration = true) {
    const time = duration ? sheet.input('Duración', Number(data.time), 'time') : null;
    const unit = choose(sheet, 'Unidad de tiempo', units, data.unit || 'years', 'unit');
    const base = sheet.input('Base anual para días', Number(data.base || 360), 'base');
    return { time, unit, base };
  }

  function yearsExpression(time, unit, base) {
    return `IF(${unit}="Años",${time},IF(${unit}="Meses",${time}/12,${time}/${base}))`;
  }

  function yearsValue(time, data) {
    if (data.unit === 'months') return Number(time) / 12;
    if (data.unit === 'days') return Number(time) / Number(data.base || 360);
    return Number(time);
  }

  function effectiveAnnual(rate, kind, freq) {
    return `IF(${kind}="Nominal anual",(1+${rate}/${freq})^${freq}-1,IF(${kind}="Efectiva periódica",(1+${rate})^${freq}-1,${rate}))`;
  }

  function effectiveAnnualValue(data) {
    const rate = Number(data.rate) / 100;
    if (data.kind === 'nominal') return (1 + rate / data.freq) ** data.freq - 1;
    if (data.kind === 'periodic') return (1 + rate) ** data.freq - 1;
    return rate;
  }

  function periodRate(rate, kind, freq) {
    return `IF(${kind}="Nominal anual",${rate}/${freq},${rate})`;
  }

  function discountCalc(sheet, data, solveRate) {
    const face = money(sheet, 'Valor nominal F', data.nominal, 'nominal');
    const rate = percent(sheet, 'Tasa por periodo', data.rate, 'rate');
    const freq = sheet.input('Periodos de tasa por año', Number(data.freq), 'freq');
    const { time, unit, base } = timeInputs(sheet, data);
    const mode = solveRate ? null : choose(sheet, 'Tipo de descuento', discounts, data.mode, 'mode');
    sheet.compute();
    const periods = sheet.formula('Periodos compatibles n', `${yearsExpression(time, unit, base)}*${freq}`, yearsValue(data.time, data) * data.freq);
    sheet.results();
    if (solveRate) sheet.metric(0, `${rate}/(1-${rate}*${periods})`);
    const rational = `${face}/(1+${rate}*${periods})`;
    const commercial = `${face}*(1-${rate}*${periods})`;
    const current = sheet.metric(solveRate ? 1 : 0, solveRate ? commercial : `IF(${mode}="Comercial",${commercial},${rational})`);
    sheet.metric(solveRate ? 2 : 1, `${face}-${current}`);
  }

  function simple(sheet, data) {
    const capital = money(sheet, 'Capital C', data.capital, 'capital');
    const rate = percent(sheet, 'Tasa por periodo i', data.rate, 'rate');
    const freq = sheet.input('Periodos de tasa por año', Number(data.freq), 'freq');
    const { time, unit, base } = timeInputs(sheet, data);
    sheet.compute();
    const periods = sheet.formula('Periodos compatibles n', `${yearsExpression(time, unit, base)}*${freq}`, yearsValue(data.time, data) * data.freq);
    sheet.results();
    const interest = sheet.metric(0, `${capital}*${rate}*${periods}`);
    sheet.metric(1, `${capital}+${interest}`);
  }

  function simpleRateComparison(sheet, data) {
    const capital = money(sheet, 'Capital C', data.capital, 'capital');
    const annual = percent(sheet, 'Tasa simple anual (%)', data.rate, 'rate');
    const periodic = percent(sheet, 'Tasa simple periódica (%)', data.rate2, 'rate2');
    const freq = sheet.input('Periodos por año', Number(data.freq), 'freq');
    const { time, unit, base } = timeInputs(sheet, data);
    sheet.compute();
    const years = sheet.formula('Plazo en años', yearsExpression(time, unit, base), yearsValue(data.time, data));
    sheet.results();
    const yearly = sheet.metric(0, `${capital}*(1+${annual}*${years})`);
    const other = sheet.metric(1, `${capital}*(1+${periodic}*${freq}*${years})`);
    sheet.metric(2, `${other}-${yearly}`);
  }

  function compound(sheet, data, useKind) {
    const capital = money(sheet, 'Capital C', data.capital, 'capital');
    const rate = percent(sheet, useKind ? 'Tasa de interés' : 'Tasa nominal anual j', data.rate, 'rate');
    const kind = useKind ? choose(sheet, 'Tipo de tasa', { nominal: types.nominal, periodic: types.periodic }, data.kind, 'kind') : null;
    const freq = sheet.input('Capitalizaciones por año m', Number(data.freq), 'freq');
    const { time, unit, base } = timeInputs(sheet, data);
    sheet.compute();
    const rawRate = Number(data.rate) / 100;
    const i = sheet.formula('Tasa por capitalización i', useKind ? periodRate(rate, kind, freq) : `${rate}/${freq}`,
      useKind && data.kind === 'periodic' ? rawRate : rawRate / data.freq, 'percent');
    const periods = sheet.formula('Capitalizaciones n', `${yearsExpression(time, unit, base)}*${freq}`, yearsValue(data.time, data) * data.freq);
    sheet.results();
    const amount = sheet.metric(0, `${capital}*(1+${i})^${periods}`);
    sheet.metric(1, `${amount}-${capital}`);
    sheet.metric(2, `${amount}-${capital}*(1+${i}*${periods})`);
  }

  function rates(sheet, data) {
    const rate = percent(sheet, 'Tasa de entrada', data.rate, 'rate');
    const kind = choose(sheet, 'Tipo de tasa de entrada', types, data.kind, 'kind');
    const freq = sheet.input('Periodos de entrada por año', Number(data.freq), 'freq');
    const targetKind = choose(sheet, 'Tipo de tasa de salida', types, data.targetKind, 'targetKind');
    const targetFreq = sheet.input('Periodos de salida por año', Number(data.targetFreq), 'targetFreq');
    sheet.results();
    const annual = sheet.metric(1, effectiveAnnual(rate, kind, freq));
    const periodic = sheet.metric(2, `(1+${annual})^(1/${targetFreq})-1`);
    sheet.metric(0, `IF(${targetKind}="Nominal anual",${periodic}*${targetFreq},IF(${targetKind}="Efectiva periódica",${periodic},${annual}))`);
  }

  function factorExpression(rate, delta, regime) {
    const simple = `IF(${delta}>=0,1+${rate}*${delta},1/(1-${rate}*${delta}))`;
    return `IF(${regime}="Compuesto",(1+${rate})^${delta},${simple})`;
  }

  function equivalent(sheet, data, flows, result) {
    const rate = percent(sheet, 'Tasa por periodo i', data.rate, 'rate');
    const freq = sheet.input('Periodos de tasa por año', Number(data.freq), 'freq');
    const { unit, base } = timeInputs(sheet, data, false);
    const focal = sheet.input('Fecha focal', Number(data.focal), 'focal');
    const unknown = sheet.input('Fecha del pago X', Number(data.unknown), 'unknown');
    const regime = choose(sheet, 'Régimen', regimes, data.regime, 'regime');
    const roundEach = choose(sheet, 'Redondear cada movimiento', roundModes, data.roundEach === 'yes' ? 'yes' : 'no', 'roundEach');
    sheet.section('Movimientos editables y valores en fecha focal');
    sheet.add(['Movimiento', 'Importe (USD)', 'Fecha', 'Clase', 'Factor a FF', 'Valor en FF (USD)']);
    const first = sheet.rows.length + 1;
    for (const [index, flow] of flows.entries()) {
      const row = sheet.rows.length + 1;
      const date = cellRef(2, row);
      const delta = `((${yearsExpression(focal, unit, base)}-${yearsExpression(date, unit, base)})*${freq})`;
      const fileValue = `${cellRef(1, row)}*${cellRef(4, row)}`;
      const sides = { debt: 'Obligación', payment: 'Pago' };
      sheet.add([`Movimiento ${index + 1}`, editable(Number(flow.a), { key: 'a', flow: index }, 'money'),
        editable(Number(flow.t), { key: 't', flow: index }),
        editable(flow.side === 'payment' ? sides.payment : sides.debt, selectBinding('side', sides, index), 'text', Object.values(sides)),
        { f: factorExpression(rate, delta, regime), v: result.rows[index][4], format: 'number' },
        { f: `IF(${roundEach}="Sí",ROUND(${fileValue},2),${fileValue})`, v: result.rows[index][5], format: 'money' }]);
    }
    const last = sheet.rows.length;
    const dateX = `((${yearsExpression(focal, unit, base)}-${yearsExpression(unknown, unit, base)})*${freq})`;
    const deltaValue = (yearsValue(data.focal, data) - yearsValue(data.unknown, data)) * data.freq;
    const xFactor = data.regime === 'compound' ? (1 + data.rate / 100) ** deltaValue
      : deltaValue >= 0 ? 1 + data.rate / 100 * deltaValue : 1 / (1 - data.rate / 100 * deltaValue);
    const factor = sheet.formula('Factor del pago X a fecha focal', factorExpression(rate, dateX, regime), xFactor);
    sheet.results();
    const debt = sheet.metric(0, `SUMIF(D${first}:D${last},"Obligación",F${first}:F${last})`);
    const pay = sheet.metric(1, `SUMIF(D${first}:D${last},"Pago",F${first}:F${last})`);
    const x = sheet.metric(2, `(${debt}-${pay})/${factor}`, 'Pago equivalente X');
    if (data.reportInterest) {
      const nominalPayments = `SUMIF(D${first}:D${last},"Pago",B${first}:B${last})`;
      const principal = `SUMIF(D${first}:D${last},"Obligación",B${first}:B${last})`;
      sheet.metric(3, `${x}+${nominalPayments}-${principal}`);
    }
  }

  function timeline(sheet, data, flows) {
    sheet.input('Fecha focal', Number(data.focal), 'focal');
    sheet.add(['Movimiento', 'Importe firmado (USD)', 'Fecha']);
    const first = sheet.rows.length + 1;
    flows.forEach((flow, index) => sheet.add([`Movimiento ${index + 1}`, editable(Number(flow.a), { key: 'a', flow: index }, 'money'),
      editable(Number(flow.t), { key: 't', flow: index })]));
    const last = sheet.rows.length;
    sheet.results();
    sheet.metric(0, `COUNT(B${first}:B${last})`);
    sheet.metric(1, `SUM(B${first}:B${last})`);
    sheet.text('Lectura', 'La suma nominal es informativa. Las fechas ubican los flujos en el diagrama de la página web.');
  }

  function annuity(sheet, data, flows, result) {
    const rent = money(sheet, 'Renta por pago R', data.payment, 'payment');
    const rate = percent(sheet, 'Tasa de interés', data.rate, 'rate');
    const kind = choose(sheet, 'Tipo de tasa', types, data.kind, 'kind');
    const freq = sheet.input('Capitalizaciones por año m', Number(data.freq), 'freq');
    const payFreq = sheet.input('Pagos por año p', Number(data.payFreq), 'payFreq');
    const count = sheet.input('Número de pagos n', Number(data.n), 'n');
    const mode = choose(sheet, 'Momento del pago', annuities, data.mode, 'mode');
    const delay = sheet.input('Periodos de diferimiento', Number(data.delay ?? 0), 'delay');
    sheet.compute();
    const defer = sheet.formula('Periodos diferidos aplicados', `IF(${mode}="Diferida vencida",${delay},0)`,
      data.mode === 'deferred' ? Number(data.delay) : 0);
    const advance = sheet.formula('Anticipación en periodos', `IF(${mode}="Anticipada",1,0)`, data.mode === 'due' ? 1 : 0);
    const horizon = sheet.formula('Horizonte del valor futuro', `${count}+${defer}`, Number(data.n) + (data.mode === 'deferred' ? Number(data.delay) : 0));
    sheet.results();
    const periodic = sheet.metric(2, `IF(${kind}="Efectiva periódica",${rate},(1+${effectiveAnnual(rate, kind, freq)})^(1/${payFreq})-1)`);
    const present = sheet.metric(0, `IF(${periodic}=0,${rent}*${count},${rent}*(1-(1+${periodic})^(-${count}))/${periodic})*(1+${periodic})^(${advance}-${defer})`, 'Valor presente en t = 0');
    sheet.metric(1, `${present}*(1+${periodic})^${horizon}`, 'Valor futuro en el horizonte indicado');
  }

  function gradient(sheet, data, flows, result) {
    const payment = money(sheet, 'Primer pago A₁', data.payment, 'payment');
    const rate = percent(sheet, 'Tasa por periodo i', data.rate, 'rate');
    const count = sheet.input('Número de pagos (1 a 120)', Number(data.n), 'n');
    const mode = choose(sheet, 'Tipo de gradiente', gradients, data.mode, 'mode');
    const quantity = money(sheet, 'Cambio aritmético G', data.mode === 'arithmetic' ? data.growth : 0,
      { key: 'growth', when: { key: 'mode', value: 'arithmetic' } });
    const growth = percent(sheet, 'Cambio geométrico g', data.mode === 'geometric' ? data.growth : 0,
      { key: 'growth', when: { key: 'mode', value: 'geometric' } });
    const paymentExpression = step => `IF(${mode}="Geométrico",${payment}*(1+${growth})^(${step}-1),${payment}+(${step}-1)*${quantity})`;
    sheet.results();
    // Three result rows followed by the calculation section and its column headers.
    const first = sheet.rows.length + 7;
    const present = sheet.metric(0, `SUM(C${first}:C${first + 119})`);
    sheet.metric(1, `${present}*(1+${rate})^${count}`, 'Valor futuro en el último periodo');
    sheet.metric(2, paymentExpression(count));
    sheet.compute();
    sheet.add(['Pago k', 'Importe del pago (USD)', 'Valor presente del pago (USD)']);
    for (let index = 0; index < 120; index++) {
      const row = first + index;
      sheet.add([index + 1,
        { f: `IF(A${row}<=${count},${paymentExpression(`A${row}`)},0)`, v: result.rows[index]?.[1] ?? 0, format: 'money' },
        { f: `B${row}/(1+${rate})^A${row}`, v: result.rows[index]?.[2] ?? 0, format: 'money' }]);
    }
  }

  function simpleCapital(sheet, data) {
    const interest = money(sheet, 'Interés generado I', data.interest, 'interest');
    const rate = percent(sheet, 'Tasa por periodo i', data.rate, 'rate');
    const freq = sheet.input('Periodos de tasa por año', Number(data.freq), 'freq');
    const {time, unit, base} = timeInputs(sheet, data);
    sheet.compute();
    const periods = sheet.formula('Periodos compatibles n', `${yearsExpression(time, unit, base)}*${freq}`, yearsValue(data.time, data) * data.freq);
    sheet.results();
    const capital = sheet.metric(0, `${interest}/(${rate}*${periods})`);
    sheet.metric(1, `${capital}+${interest}`);
  }

  function inverse(sheet, data, flows, result, compare = false) {
    const simpleRegime = data.regime === 'simple' && !compare;
    const solve = compare ? 'present' : data.solve;
    const capital = solve !== 'present' || compare
      ? money(sheet, compare ? 'Opción A al contado' : 'Capital C', data.capital, 'capital') : null;
    const multiple = simpleRegime && solve === 'time' && data.multiple !== undefined
      ? sheet.input('Monto objetivo como múltiplo de C', Number(data.multiple), 'multiple') : null;
    const simpleWithInterest = simpleRegime && solve !== 'present';
    const interest = simpleWithInterest && !multiple ? money(sheet, 'Interés generado I', data.interest, 'interest') : null;
    const future = simpleWithInterest ? null : money(sheet, compare ? 'Opción B al vencimiento' : 'Monto futuro M', data.amount, 'amount');
    const freq = sheet.input('Periodos de tasa por año', Number(data.freq), 'freq');
    const rate = solve !== 'rate' ? percent(sheet, 'Tasa de interés', data.rate, 'rate') : null;
    const kind = !simpleRegime && solve !== 'rate'
      ? choose(sheet, 'Tipo de tasa', { nominal: types.nominal, periodic: types.periodic }, data.kind, 'kind') : null;
    const { time, unit, base } = timeInputs(sheet, data, solve !== 'time');
    const startDate = data.startDate && solve === 'time'
      ? sheet.input('Fecha de inicio', Date.parse(data.startDate + 'T00:00:00Z') / 86400000 + 25569, 'startDate', 'date') : null;
    sheet.compute();
    let i, periods;
    if (rate) {
      i = sheet.formula('Tasa por periodo i', kind ? periodRate(rate, kind, freq) : rate,
        Number(data.rate) / 100 / (simpleRegime || data.kind === 'periodic' ? 1 : data.freq), 'percent');
    }
    if (time) periods = sheet.formula('Periodos compatibles n', `${yearsExpression(time, unit, base)}*${freq}`, yearsValue(data.time, data) * data.freq);
    sheet.results();
    if (solve === 'present') {
      const factor = simpleRegime ? `(1+${i}*${periods})` : `(1+${i})^${periods}`;
      if (compare) sheet.metric(0, capital);
      const present = sheet.metric(compare ? 1 : 0, `${future}/${factor}`);
      sheet.metric(compare ? 2 : 1, compare ? `${present}-${capital}` : `${future}-${present}`);
    } else if (solve === 'rate') {
      const periodic = sheet.metric(0, simpleRegime ? `${interest}/(${capital}*${periods})` : `(${future}/${capital})^(1/${periods})-1`);
      sheet.metric(1, `${periodic}*${freq}`);
    } else {
      const length = sheet.metric(0, multiple ? `(${multiple}-1)/${i}` :
        simpleRegime ? `${interest}/(${capital}*${i})` : `LN(${future}/${capital})/LN(1+${i})`);
      const years = sheet.metric(1, `${length}/${freq}`);
      if (data.reportDays) sheet.metric(2, `ROUND(${years}*${base},0)`);
      if (startDate) {
        const days = result.metrics[1].value * Number(data.base);
        const date = Date.parse(data.startDate + 'T00:00:00Z') / 86400000 + 25569;
        sheet.formula('Fecha según el redondeo del libro', `${startDate}+ROUND(${years}*${base},0)`, date + Math.round(days), 'date');
        sheet.formula('Primer día completo que alcanza el monto', `${startDate}+ROUNDUP(${years}*${base}-0.0000000001,0)`, date + Math.ceil(days - 1e-10), 'date');
      }
    }
  }

  function weighted(sheet, data, flows, result) {
    const rate = percent(sheet, 'Tasa de interés', data.rate, 'rate');
    const kind = choose(sheet, 'Tipo de tasa', { nominal: types.nominal, periodic: types.periodic }, data.kind, 'kind');
    const freq = sheet.input('Periodos por año', Number(data.freq), 'freq');
    const { unit, base } = timeInputs(sheet, data, false);
    const focal = sheet.input('Fecha focal', Number(data.focal), 'focal');
    const i = sheet.formula('Tasa por periodo i', periodRate(rate, kind, freq),
      Number(data.rate) / 100 / (data.kind === 'nominal' ? data.freq : 1), 'percent');
    const focalFactor = date => `(1+${i})^((${yearsExpression(focal, unit, base)}-${yearsExpression(date, unit, base)})*${freq})`;
    sheet.section('Flujos conocidos');
    sheet.add(['Movimiento', 'Importe firmado (USD)', 'Fecha', 'Valor en FF (USD)']);
    const knownFirst = sheet.rows.length + 1;
    for (let k = 1; k <= data.knownCount; k++) {
      const row = sheet.rows.length + 1;
      sheet.add([`Flujo ${k}`, editable(Number(data['a' + k]), 'a' + k, 'money'),
        editable(Number(data['t' + k]), 't' + k),
        { f: `B${row}*${focalFactor(`C${row}`)}`, v: result.rows[k - 1][4], format: 'money' }]);
    }
    const knownLast = sheet.rows.length;
    sheet.section('Pagos proporcionales por determinar');
    sheet.add(['Pago', 'Peso de X', 'Fecha', 'Coeficiente en FF']);
    const unknownFirst = sheet.rows.length + 1;
    for (let k = 1; k <= data.xCount; k++) {
      const row = sheet.rows.length + 1;
      sheet.add([`Pago ${k}`, editable(Number(data['w' + k]), 'w' + k),
        editable(Number(data['u' + k]), 'u' + k),
        { f: `B${row}*${focalFactor(`C${row}`)}`, v: result.rows[data.knownCount + k - 1][4], format: 'number' }]);
    }
    const unknownLast = sheet.rows.length;
    sheet.results();
    const x = sheet.metric(0, `SUM(D${knownFirst}:D${knownLast})/SUM(D${unknownFirst}:D${unknownLast})`);
    for (let index = 0; index < data.xCount; index++) {
      sheet.metric(index + 1, `${x}*B${unknownFirst + index}`, `Importe del pago ${index + 1}`);
    }
  }

  function price(sheet, data, flows, result) {
    const rate = percent(sheet, 'Tasa nominal anual j', data.rate, 'rate');
    const freq = sheet.input('Capitalizaciones por año', Number(data.freq), 'freq');
    const { unit, base } = timeInputs(sheet, data, false);
    const down = percent(sheet, 'Entrada sobre el precio de contado', data.down, 'down');
    const units = sheet.input('Cantidad de equipos', Number(data.units), 'units');
    const first = money(sheet, 'Primer pago', data.a1, 'a1');
    const firstDate = sheet.input('Fecha del primer pago', Number(data.t1), 't1');
    const second = money(sheet, 'Segundo pago', data.a2, 'a2');
    const secondDate = sheet.input('Fecha del segundo pago', Number(data.t2), 't2');
    sheet.compute();
    const i = sheet.formula('Tasa por periodo i', `${rate}/${freq}`, Number(data.rate) / 100 / data.freq, 'percent');
    const present = sheet.formula('Valor presente de las cuotas',
      `${first}/(1+${i})^(${yearsExpression(firstDate, unit, base)}*${freq})+${second}/(1+${i})^(${yearsExpression(secondDate, unit, base)}*${freq})`,
      result.metrics[0].value * (1 - Number(data.down) / 100), 'money');
    sheet.results();
    const total = sheet.metric(0, `${present}/(1-${down})`);
    sheet.metric(1, `${total}*${down}`);
    sheet.metric(2, `${total}/${units}`);
  }

  const recipes = {
    simple, simpleRateComparison, discount: (s, d) => discountCalc(s, d, false), discountRate: (s, d) => discountCalc(s, d, true),
    compound: (s, d) => compound(s, d, false), study: (s, d) => compound(s, d, true),
    rates, equivalent, timeline, annuity, gradient, inverse, simpleCapital, weighted, price,
    compare: (s, d, f, r) => inverse(s, d, f, r, true)
  };

  function build(entry) {
    const { calc, data, flows, result, title, example, source, audit } = entry;
    const extras = root.AnnuityExcel || (typeof module !== 'undefined' && (() => {
      try { return require('./annuity-excel.js'); }
      catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; return {}; }
    })());
    const sheet = new SheetModel(title, example, result);
    const recipe = recipes[calc];
    if (recipe) recipe(sheet, data, flows, result);
    else if (extras?.[calc]) extras[calc](sheet, data, result);
    else throw Error(`Faltan las fórmulas de Excel para ${calc}.`);

    sheet.section('Procedimiento');
    sheet.text('Fórmula financiera', result.formula);
    sheet.text('Datos de ejemplo', 'Los pasos de abajo muestran una sustitución con los valores que tenía el ejercicio al descargarlo.');
    result.steps.forEach((step, index) => sheet.text(`Paso ${index + 1}`, step));
    sheet.text('Interpretación del ejemplo', result.interpretation);
    if (audit) sheet.text('Observación', audit);
    return { rows: sheet.rows, metrics: sheet.metrics };
  }

  root.ExcelModel = { build };
  if (typeof module !== 'undefined') module.exports = root.ExcelModel;
})(typeof window !== 'undefined' ? window : globalThis);
