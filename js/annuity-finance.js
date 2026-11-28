(function (root) {
  'use strict';
  const F = root.Finance || require('./finance.js');
  const { value, num, money, paymentRate } = F;
  const rate = (d, key = 'rate') => value(d[key], 'tasa', 0, 10000) / 100;
  const usd = (label, value) => ({ label, value });
  const pct = (label, value) => ({ label, value, percent: true });
  const count = (x, label, min = 1, max = 120) => {
    const n = value(x, label, min, max);
    if (!Number.isInteger(n)) throw Error(`${label} debe ser entero.`);
    return n;
  };
  const presentFactor = (i, n) => i === 0 ? n : -Math.expm1(-n * Math.log1p(i)) / i;
  const futureFactor = (i, n) => i === 0 ? n : Math.expm1(n * Math.log1p(i)) / i;
  const series = (n, payment, start = 1) => Array.from({ length: n }, (_, k) => ({ t: start + k, a: payment }));
  function checked(result) {
    if (result.metrics.some(metric => !Number.isFinite(metric.value) || Math.abs(metric.value) > 1e15)) {
      throw Error('El resultado excede el rango de cálculo. Reduce tasa, plazo o capital.');
    }
    return result;
  }
  function annuityDetails(d) {
    const result = F.annuity(d);
    const [present, future] = result.metrics;
    const payments = Number(d.payment) * Number(d.n);
    const interest = d.focus === 'present' ? payments - present.value : future.value - payments;
    const label = d.focus === 'present' ? 'Diferencia entre retiros y valor presente' : 'Interés ganado a la fecha final';
    return checked({
      ...result,
      metrics: [...result.metrics, usd('Total nominal de rentas', payments), usd(label, interest)],
      steps: [
        ...result.steps,
        `Total nominal: ${money(d.payment)} × ${num(d.n)} = ${money(payments)}.`,
        d.focus === 'present'
          ? `Total nominal − VP = ${money(payments)} − ${money(present.value)} = ${money(interest)}.`
          : `VF − total nominal = ${money(future.value)} − ${money(payments)} = ${money(interest)}.`,
      ],
      interpretation: d.focus === 'present'
        ? 'El valor presente es el capital que permite financiar los retiros previstos con los intereses que genera el fondo.'
        : 'La diferencia entre el monto acumulado y los aportes nominales es el rendimiento ganado hasta la fecha final indicada.',
      flows: d.focus === 'present'
        ? [{ t: 0, a: -present.value }, ...result.flows]
        : [...result.flows.map(f => ({ ...f, a: -f.a })), { t: Number(d.n) + (d.mode === 'deferred' ? Number(d.delay) : 0), a: future.value }],
      focal: d.focus === 'present' ? 0 : Number(d.n) + (d.mode === 'deferred' ? Number(d.delay) : 0),
    });
  }
  function annuityPrice(d) {
    const payment = value(d.payment, 'renta');
    const downRate = value(d.down, 'enganche (%)', 0, 99.999) / 100;
    const n = count(d.n, 'Número de pagos');
    const i = paymentRate(d);
    const present = payment * presentFactor(i, n);
    const price = present / (1 - downRate);
    const down = price * downRate;
    const paid = payment * n;
    return checked({
      metrics: [usd('Valor presente de cuotas', present), usd('Precio de contado', price), usd('Enganche', down), usd('Total nominal de cuotas', paid), usd('Interés en cuotas', paid - present)],
      formula: 'VP cuotas = R[1 − (1+i)^−n]/i. Precio = VP cuotas/(1−e).',
      steps: [
        `Tasa efectiva por pago i = ${num(i * 100)} %. Hay ${n} cuotas vencidas.`,
        `VP cuotas = ${money(payment)} × ${num(presentFactor(i, n))} = ${money(present)}.`,
        `La parte financiada es ${num((1 - downRate) * 100)} % del precio. Precio = ${money(present)} / ${num(1 - downRate)} = ${money(price)}.`,
        `Enganche = precio × ${num(downRate * 100)} % = ${money(down)}.`,
        `Interés = ${money(paid)} de cuotas nominales − ${money(present)} de capital = ${money(paid - present)}.`,
      ],
      interpretation: 'El precio de contado reúne el enganche pagado hoy y el valor actual de las mensualidades vencidas.',
      flows: [{ t: 0, a: -down }, ...series(n, -payment)], unit: 'periodos de pago', focal: 0,
    });
  }
  function annuityPayment(d) {
    const price = value(d.capital, 'precio');
    const downRate = value(d.down, 'enganche (%)', 0, 100) / 100;
    const n = count(d.n, 'Número de pagos');
    const i = paymentRate(d);
    const credit = price * (1 - downRate);
    const payment = credit / presentFactor(i, n);
    const paid = payment * n;
    return checked({
      metrics: [usd('Capital financiado', credit), usd('Cuota vencida', payment), usd('Total nominal de cuotas', paid), usd('Interés en cuotas', paid - credit)],
      formula: 'C = Precio(1−e). R = C / {[1 − (1+i)^−n]/i}.',
      steps: [
        `Saldo financiado = ${money(price)} × ${num(1 - downRate)} = ${money(credit)}.`,
        `Tasa efectiva por pago i = ${num(i * 100)} %. Hay ${n} cuotas vencidas.`,
        `R = ${money(credit)} / ${num(presentFactor(i, n))} = ${money(payment)} por periodo.`,
        `Total de cuotas e interés con precisión interna: ${money(paid)} y ${money(paid - credit)}.`,
      ],
      interpretation: 'El diagrama muestra el crédito recibido y sus cuotas vencidas desde la perspectiva de quien compra. Si cada cuota real debe liquidarse a centavos, el último pago puede ajustarse.',
      flows: [{ t: 0, a: credit }, ...series(n, -payment)], unit: 'periodos de pago', focal: 0,
    });
  }
  function perpetuity(d) {
    const payment = value(d.payment, 'renta');
    const i = paymentRate(d);
    if (i <= 0) throw Error('Una renta perpetua positiva requiere una tasa por pago mayor que cero.');
    const delay = count(d.delay, 'Periodos de espera', 0);
    const base = payment / i;
    const present = base / (1 + i) ** delay;
    return checked({
      metrics: [pct('Tasa efectiva por pago', i), usd('Capital un periodo antes del primer retiro', base), usd('Capital necesario hoy', present)],
      formula: 'VP en t=d = R/i. VP hoy = (R/i)/(1+i)^d.',
      steps: [
        `Tasa por pago i = ${num(i * 100)} %. El primer retiro ocurre en t = ${delay + 1}.`,
        `En t = ${delay}: ${money(payment)} / ${num(i)} = ${money(base)}.`,
        `Traslada a t = 0: ${money(base)} / (1 + ${num(i)})^${delay} = ${money(present)}.`,
        `Comprobación: ${money(base)} × ${num(i)} = ${money(payment)} en cada periodo de retiro.`,
      ],
      interpretation: 'Si la tasa y la renta se mantienen, el interés genera la renta y conserva el capital. El diagrama muestra solo los primeros ocho retiros de la serie infinita.',
      flows: [{ t: 0, a: -present }, ...series(8, payment, delay + 1)], unit: 'periodos de pago', focal: 0,
    });
  }
  function rentEquivalent(d) {
    const payment = value(d.payment, 'renta original');
    const n = count(d.n, 'Cantidad de pagos originales');
    const previous = count(d.freq, 'Pagos originales por año', 1, 366);
    const next = count(d.payFreq, 'Pagos nuevos por año', 1, 366);
    const perGroup = next / previous;
    if (!Number.isInteger(perGroup)) throw Error('La frecuencia nueva debe ser un múltiplo entero de la frecuencia original.');
    const newCount = perGroup * n;
    const i = Math.expm1(Math.log1p(rate(d)) / next);
    const factor = futureFactor(i, perGroup);
    const exact = payment / factor;
    const rounded = Math.round((exact + Number.EPSILON) * 100) / 100;
    const previousTotal = payment * n;
    const newTotal = rounded * newCount;
    return checked({
      metrics: [pct('Tasa por periodo nuevo', i), { label: 'Renta equivalente exacta (USD)', value: exact, plain: true }, usd('Cuota liquidada a centavos', rounded), usd('Total nominal original', previousTotal), usd('Total nominal nuevo', newTotal), usd('Ahorro nominal con cuotas a centavos', previousTotal - newTotal)],
      formula: 'iₙ = (1+EA)^(1/pₙ)−1. Rₙ = Rₒ / {[(1+iₙ)^q−1]/iₙ}, con q=pₙ/pₒ.',
      steps: [
        `Cada periodo original contiene ${perGroup} pagos nuevos. Tasa compatible = ${num(i * 100)} % por periodo nuevo.`,
        `Factor de acumulación al fin del periodo original = ${num(factor)}.`,
        `Renta exacta = ${money(payment)} / ${num(factor)} = ${num(exact)} USD. Cuota a centavos = ${money(rounded)}.`,
        `Ahorro nominal = ${money(previousTotal)} − ${newCount} × ${money(rounded)} = ${money(previousTotal - newTotal)}.`,
      ],
      interpretation: 'El ahorro compara sumas nominales. Con la cuota exacta, ambas alternativas son equivalentes financieramente. Al redondear cada cuota aparece una pequeña diferencia. El diagrama muestra las primeras semanas de un solo periodo original.',
      flows: [...series(Math.min(24, perGroup), -rounded), { t: perGroup, a: payment }], unit: 'periodos de pago nuevo', focal: perGroup,
    });
  }
  function retirementFund(d) {
    const members = count(d.members, 'Cantidad de aportantes', 1, 1e8);
    const contribution = value(d.capital, 'aporte individual');
    const freq = count(d.freq, 'Capitalizaciones por año', 1, 366);
    const first = count(d.first, 'Periodo del primer retiro', 1, 10000);
    const i = rate(d) / freq;
    const initial = members * contribution;
    const before = initial * (1 + i) ** (first - 1);
    const payment = before * i;
    return checked({
      metrics: [usd('Capital colectivo inicial', initial), pct('Tasa por capitalización', i), usd('Capital de referencia antes del primer periodo de pago', before), usd('Renta perpetua por periodo', payment)],
      formula: 'C₀ = aportantes · aporte. Cₖ₋₁ = C₀(1+i)^(k−1). R = Cₖ₋₁ · i.',
      steps: [
        `${num(members)} × ${money(contribution)} = ${money(initial)} de aportes al inicio.`,
        `i = ${num(d.rate)} % / ${freq} = ${num(i * 100)} % por periodo.`,
        `Primer retiro en t = ${first}, equivalente a ${num(first / freq)} años. El capital que lo sostiene se mide un periodo antes, en t = ${first - 1}.`,
        `C en t = ${first - 1}: ${money(initial)} × (1 + ${num(i)})^${first - 1} = ${money(before)}.`,
        `El interés del periodo siguiente equivale a ${money(before)} × ${num(i)} = ${money(payment)} de renta.`,
      ],
      interpretation: 'El libro ubica el primer retiro en t=12 y toma el capital en t=11 como base. El diagrama abrevia la serie infinita y muestra los primeros ocho retiros.',
      flows: [{ t: 0, a: -initial }, ...series(8, payment, first)], unit: 'periodos de capitalización', focal: first - 1,
    });
  }
  const alternatives = [
    { key: 'b', label: 'b) Rentas anticipadas a tasa nominal', due: 1, effective: false },
    { key: 'c', label: 'c) Rentas vencidas a tasa nominal', due: 0, effective: false },
    { key: 'd', label: 'd) Rentas anticipadas a tasa efectiva anual', due: 1, effective: true },
  ];
  function annuityCompare(d) {
    const years = value(d.time, 'años hasta la fecha común', 0.01, 100);
    const capital = value(d.capital, 'capital inicial');
    const simpleRate = rate(d, 'aRate');
    const options = [{
      label: 'a) Depósito único con interés simple',
      n: 1,
      i: simpleRate,
      flow: [{ t: 0, a: -capital }],
      amount: capital * (1 + simpleRate * years),
    }];
    const steps = [`Fecha común: ${num(years)} años. M(a) = ${money(capital)} × (1 + ${num(simpleRate)} × ${num(years)}) = ${money(options[0].amount)}.`];
    for (const { key, label, due, effective } of alternatives) {
      const payment = value(d[key + 'Payment'], `renta ${key}`);
      const annualRate = rate(d, key + 'Rate');
      const freq = count(d[key + 'Freq'], `Pagos por año de ${key}`, 1, 366);
      const rawPeriods = freq * years;
      const n = Math.round(rawPeriods);
      if (Math.abs(rawPeriods - n) > 1e-9 || n < 1 || n > 120) {
        throw Error(`La alternativa ${key} requiere entre 1 y 120 pagos completos. Ajusta el plazo común o la frecuencia.`);
      }
      const i = effective ? Math.expm1(Math.log1p(annualRate) / freq) : annualRate / freq;
      const amount = payment * futureFactor(i, n) * (1 + i) ** due;
      const flow = series(n, -payment, due ? 0 : 1).map(f => ({ t: f.t / freq, a: f.a }));
      options.push({ label, n, i, flow, amount });
      steps.push(`M(${key}): i = ${num(i * 100)} %, n = ${n}, R = ${money(payment)}. R·sₙ${due ? '·(1+i)' : ''} = ${money(amount)}.`);
    }
    const best = options.reduce((a, b) => a.amount >= b.amount ? a : b);
    const winner = options.filter(option => Math.abs(option.amount - best.amount) < 0.005).map(option => option.label).join(' y ');
    steps.push(`Mayor monto al horizonte común: ${winner}, ${money(best.amount)}.`);
    return checked({
      metrics: [...options.map(option => usd(option.label, option.amount)), usd('Mayor monto', best.amount)],
      formula: 'M(a)=C(1+j·t). M(vencida)=R·sₙ. M(anticipada)=R·sₙ(1+i). sₙ=[(1+i)^n−1]/i.',
      steps,
      interpretation: 'Las cuatro alternativas se valoran al mismo horizonte. El diagrama representa la primera alternativa con el importe máximo. La comparación responde a cuál produce el mayor monto, dadas las aportaciones de cada alternativa.',
      flows: [...best.flow, { t: years, a: best.amount }], unit: 'años', focal: years,
      headers: ['Alternativa', 'Número de aportes', 'Monto a la fecha común'],
      rows: options.map(option => [option.label, option.n, money(option.amount)]),
    });
  }
  Object.assign(F, { annuityDetails, annuityPrice, annuityPayment, perpetuity, rentEquivalent, retirementFund, annuityCompare });
  if (typeof module !== 'undefined') module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);
