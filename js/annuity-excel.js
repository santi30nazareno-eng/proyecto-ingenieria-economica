(function (root) {
  'use strict';
  const F = root.Finance || require('./annuity-finance.js');
  const moneyInput = (sheet, label, value, key) => sheet.input(label, Number(value), key, 'money');
  const percentInput = (sheet, label, value, key) => sheet.input(label, Number(value) / 100, key, 'percent');
  const rateKinds = { nominal: 'Nominal anual', effective: 'Efectiva anual', periodic: 'Efectiva periódica' };
  const rateKindValues = Object.fromEntries(Object.entries(rateKinds).map(([key, label]) => [label, key]));

  function rateInputs(sheet, data) {
    return {
      rate: percentInput(sheet, 'Tasa de entrada', data.rate, 'rate'),
      kind: sheet.input('Tipo de tasa', rateKinds[data.kind], { key: 'kind', values: rateKindValues }, 'text', Object.values(rateKinds)),
      frequency: sheet.input('Capitalizaciones al año si la tasa es nominal', Number(data.freq), 'freq'),
      payFrequency: sheet.input('Pagos al año', Number(data.payFreq), 'payFreq'),
    };
  }
  function rateFormula(sheet, data, inputs) {
    const { rate, kind, frequency, payFrequency } = inputs;
    return sheet.formula('Tasa efectiva por pago',
      `IF(${kind}="${rateKinds.periodic}",${rate},IF(${kind}="${rateKinds.effective}",(1+${rate})^(1/${payFrequency})-1,(1+${rate}/${frequency})^(${frequency}/${payFrequency})-1))`,
      F.paymentRate(data), 'percent');
  }
  const pvFactorFormula = (rate, n) => `IF(${rate}=0,${n},(1-(1+${rate})^(-${n}))/${rate})`;
  const fvFactorFormula = (rate, n) => `IF(${rate}=0,${n},((1+${rate})^${n}-1)/${rate})`;
  function vanishingFactor(rate, n) {
    return rate === 0 ? n : -Math.expm1(-n * Math.log1p(rate)) / rate;
  }
  function growingFactor(rate, n) {
    return rate === 0 ? n : Math.expm1(n * Math.log1p(rate)) / rate;
  }
  function annuityDetails(sheet, d, result) {
    const payment = moneyInput(sheet, 'Renta por periodo', d.payment, 'payment');
    const n = sheet.input('Número de pagos', Number(d.n), 'n');
    const inputs = rateInputs(sheet, d);
    sheet.compute();
    const rate = rateFormula(sheet, d, inputs);
    const pv = sheet.formula('Valor presente de rentas vencidas',
      `${payment}*${pvFactorFormula(rate, n)}`, result.metrics[0].value, 'money');
    const fv = sheet.formula('Valor futuro de rentas vencidas',
      `${payment}*${fvFactorFormula(rate, n)}`, result.metrics[1].value, 'money');
    const total = sheet.formula('Total nominal', `${payment}*${n}`, result.metrics[3].value, 'money');
    sheet.results();
    sheet.metric(0, pv);
    sheet.metric(1, fv, 'Valor futuro al final de los pagos');
    sheet.metric(2, rate);
    sheet.metric(3, total);
    sheet.metric(4, d.focus === 'present' ? `${total}-${pv}` : `${fv}-${total}`);
  }
  function annuityPrice(sheet, d, result) {
    const payment = moneyInput(sheet, 'Cuota vencida', d.payment, 'payment');
    const n = sheet.input('Número de cuotas', Number(d.n), 'n');
    const down = percentInput(sheet, 'Enganche', d.down, 'down');
    const inputs = rateInputs(sheet, d);
    sheet.compute();
    const rate = rateFormula(sheet, d, inputs);
    const pv = sheet.formula('Valor equivalente de cuotas en t = 0',
      `${payment}*${pvFactorFormula(rate, n)}`, result.metrics[0].value, 'money');
    const price = sheet.formula('Precio total',
      `${pv}/(1-${down})`, result.metrics[1].value, 'money');
    const total = sheet.formula('Suma nominal de cuotas', `${payment}*${n}`, result.metrics[3].value, 'money');
    sheet.results();
    sheet.metric(0, pv);
    sheet.metric(1, price);
    sheet.metric(2, `${price}*${down}`);
    sheet.metric(3, total);
    sheet.metric(4, `${total}-${pv}`);
  }
  function annuityPayment(sheet, d, result) {
    const price = moneyInput(sheet, 'Precio de contado', d.capital, 'capital');
    const n = sheet.input('Número de cuotas', Number(d.n), 'n');
    const down = percentInput(sheet, 'Enganche', d.down, 'down');
    const inputs = rateInputs(sheet, d);
    sheet.compute();
    const rate = rateFormula(sheet, d, inputs);
    const credit = sheet.formula('Saldo después del enganche',
      `${price}*(1-${down})`, result.metrics[0].value, 'money');
    const factor = sheet.formula('Factor de valor presente',
      pvFactorFormula(rate, n), vanishingFactor(F.paymentRate(d), Number(d.n)));
    const payment = sheet.formula('Cuota antes de redondear',
      `${credit}/${factor}`, result.metrics[1].value, 'money');
    sheet.results();
    sheet.metric(0, credit);
    sheet.metric(1, payment);
    sheet.metric(2, `${payment}*${n}`);
    sheet.metric(3, `${payment}*${n}-${credit}`);
  }
  function perpetuity(sheet, d, result) {
    const payment = moneyInput(sheet, 'Renta por periodo', d.payment, 'payment');
    const delay = sheet.input('Periodos completos antes del periodo de primer retiro', Number(d.delay), 'delay');
    const inputs = rateInputs(sheet, d);
    sheet.compute();
    const rate = rateFormula(sheet, d, inputs);
    const base = sheet.formula('Capital que sostiene la renta (i > 0)',
      `${payment}/${rate}`, result.metrics[1].value, 'money');
    sheet.results();
    sheet.metric(0, rate);
    sheet.metric(1, base);
    sheet.metric(2, `${base}/(1+${rate})^${delay}`);
  }
  function rentEquivalent(sheet, d, result) {
    const payment = moneyInput(sheet, 'Renta vencida original', d.payment, 'payment');
    const n = sheet.input('Pagos originales', Number(d.n), 'n');
    const annual = percentInput(sheet, 'Tasa efectiva anual', d.rate, 'rate');
    const original = sheet.input('Pagos por año originales', Number(d.freq), 'freq');
    const equivalent = sheet.input('Pagos por año nuevos (múltiplo de los originales)', Number(d.payFreq), 'payFreq');
    sheet.compute();
    const groupSize = Number(d.payFreq) / Number(d.freq);
    const rateValue = result.metrics[0].value;
    const ratio = sheet.formula('Pagos nuevos en cada periodo original',
      `${equivalent}/${original}`, groupSize);
    const rate = sheet.formula('Tasa efectiva por pago nuevo',
      `(1+${annual})^(1/${equivalent})-1`, rateValue, 'percent');
    const factor = sheet.formula('Factor de acumulación por periodo original',
      fvFactorFormula(rate, ratio), growingFactor(rateValue, groupSize));
    const exact = sheet.formula('Renta nueva exacta', `${payment}/${factor}`, result.metrics[1].value);
    const rounded = sheet.formula('Cuota nueva liquidada a centavos',
      `ROUND(${exact},2)`, result.metrics[2].value, 'money');
    sheet.results();
    sheet.metric(0, rate);
    sheet.metric(1, exact);
    sheet.metric(2, rounded);
    sheet.metric(3, `${payment}*${n}`);
    sheet.metric(4, `${rounded}*${n}*${ratio}`);
    sheet.metric(5, `${payment}*${n}-${rounded}*${n}*${ratio}`);
  }
  function retirementFund(sheet, d, result) {
    const members = sheet.input('Aportantes', Number(d.members), 'members');
    const contribution = moneyInput(sheet, 'Aporte individual', d.capital, 'capital');
    const annual = percentInput(sheet, 'Tasa nominal anual', d.rate, 'rate');
    const frequency = sheet.input('Capitalizaciones al año', Number(d.freq), 'freq');
    const first = sheet.input('Periodo del primer retiro', Number(d.first), 'first');
    sheet.compute();
    const initial = sheet.formula('Capital inicial colectivo',
      `${members}*${contribution}`, result.metrics[0].value, 'money');
    const rate = sheet.formula('Tasa por capitalización',
      `${annual}/${frequency}`, result.metrics[1].value, 'percent');
    const fund = sheet.formula('Capital un periodo antes del primer retiro',
      `${initial}*(1+${rate})^(${first}-1)`, result.metrics[2].value, 'money');
    sheet.results();
    sheet.metric(0, initial);
    sheet.metric(1, rate);
    sheet.metric(2, fund);
    sheet.metric(3, `${fund}*${rate}`);
  }
  function annuityCompare(sheet, d, result) {
    const time = sheet.input('Horizonte común (años, con periodos completos)', Number(d.time), 'time');
    const capital = moneyInput(sheet, 'a) Depósito inicial', d.capital, 'capital');
    const simpleRate = percentInput(sheet, 'a) Tasa simple anual', d.aRate, 'aRate');
    const alternatives = ['b', 'c', 'd'].map(key => ({
      key,
      payment: moneyInput(sheet, `${key}) Renta`, d[key + 'Payment'], key + 'Payment'),
      rate: percentInput(sheet, `${key}) Tasa anual ${key === 'd' ? 'efectiva' : 'nominal'}`, d[key + 'Rate'], key + 'Rate'),
      frequency: sheet.input(`${key}) Pagos al año`, Number(d[key + 'Freq']), key + 'Freq'),
    }));
    sheet.compute();
    const amounts = [sheet.formula('a) Monto de depósito simple',
      `${capital}*(1+${simpleRate}*${time})`, result.metrics[0].value, 'money')];
    for (const [index, { key, payment, rate, frequency }] of alternatives.entries()) {
      const freqValue = Number(d[key + 'Freq']);
      const annualValue = Number(d[key + 'Rate']) / 100;
      const nValue = Math.round(Number(d.time) * freqValue);
      const periodicValue = key === 'd' ? Math.expm1(Math.log1p(annualValue) / freqValue) : annualValue / freqValue;
      const rawN = `(${time}*${frequency})`;
      const n = sheet.formula(`${key}) Número de pagos completos`,
        `IF(ABS(${rawN}-ROUND(${rawN},0))<0.000000001,ROUND(${rawN},0),NA())`, nValue);
      const periodic = sheet.formula(`${key}) Tasa efectiva por pago`,
        key === 'd' ? `(1+${rate})^(1/${frequency})-1` : `${rate}/${frequency}`, periodicValue, 'percent');
      const due = key === 'c' ? '' : `*(1+${periodic})`;
      amounts.push(sheet.formula(`${key}) Monto de rentas`,
        `${payment}*${fvFactorFormula(periodic, n)}${due}`, result.metrics[index + 1].value, 'money'));
    }
    sheet.results();
    amounts.forEach((amount, index) => sheet.metric(index, amount));
    sheet.metric(4, `MAX(${amounts.join(',')})`);
  }
  const recipes = { annuityDetails, annuityPrice, annuityPayment, perpetuity, rentEquivalent, retirementFund, annuityCompare };
  root.AnnuityExcel = recipes;
  if (typeof module !== 'undefined') module.exports = recipes;
})(typeof window !== 'undefined' ? window : globalThis);
