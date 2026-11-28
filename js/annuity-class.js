(function (root) {
  'use strict';
  const file = {
    name: 'Tipos de anualidades.xlsx',
    url: 'assets/workbooks/archivo-5.xlsx',
    group: 'Material de clase · Anualidades',
  };
  const freqOptions = [
    [1, 'Anual (1)'], [2, 'Semestral (2)'], [4, 'Trimestral (4)'],
    [6, 'Bimestral (6)'], [12, 'Mensual (12)'], [24, 'Quincenal (24)'],
    [52, 'Semanal (52)'],
  ];
  const number = (key, label) => ({ key, label });
  const frequency = (key, label) => ({ key, label, options: freqOptions });
  const payment = number('payment', 'Renta R (USD)');
  const n = number('n', 'Número de pagos');
  const annualRate = number('rate', 'Tasa anual (%)');
  const rateType = { key: 'kind', label: 'Tipo de tasa', options: [
    ['nominal', 'Nominal anual'], ['effective', 'Efectiva anual'],
    ['periodic', 'Efectiva por periodo de pago'],
  ] };
  const capitalizations = frequency('freq', 'Capitalizaciones al año (si es nominal)');
  const payments = frequency('payFreq', 'Pagos al año');
  const down = number('down', 'Enganche (%)');
  const scheme = [number('rate', 'Tasa de entrada (%)'), rateType, capitalizations, payments];
  const monthly = { kind: 'nominal', freq: 12, payFreq: 12, mode: 'ordinary', delay: 0 };
  const entry = (id, title, base, calc, example, defaults, customFields, reference, audit = '') => ({
    id: 'clase-an-' + id, title, base, calc, example, defaults, customFields,
    source: file, reference, audit, desc: file.group, group: 'Ejercicios de clase',
    icon: 'AN-' + id, exercises: [],
  });
  const exercises = [
    entry('01', 'Ahorro para una laptop', 'anualidades', 'annuityDetails',
      'Se depositan USD 300 al final de cada mes durante 24 meses a una tasa nominal anual de 9 % capitalizable mensualmente. Calcula el monto y el interés ganado.',
      { ...monthly, payment: 300, rate: 9, n: 24, focus: 'future' },
      [payment, n, ...scheme], 'Anualidad cierta · B5, C25:C30, H30:H33',
      'Es cierta porque las fechas se conocen desde el principio y vencida porque cada depósito ocurre al final del mes.'),
    entry('02', 'Precio de contado de un departamento', 'tipos-anualidades', 'annuityPrice',
      'Se paga de contado el 35 % del precio de un departamento. El resto se cubre con 72 mensualidades vencidas de USD 6.400 a una tasa nominal de 14,4 % capitalizable mensualmente. Determina el precio de contado.',
      { ...monthly, payment: 6400, rate: 14.4, n: 72, down: 35 },
      [payment, n, down, ...scheme], 'Anualidad anticipada · A5:B20. También Resumen de Anualidad · A6:B21',
      'El enunciado y la fórmula indican pagos vencidos aunque el nombre de la primera hoja diga «anticipada». El enganche se paga en t = 0 y la primera mensualidad en t = 1.'),
    entry('03', 'Capital para retiros semestrales', 'tipos-anualidades', 'annuityDetails',
      '¿Qué capital se debe invertir hoy para retirar USD 15.000 al final de cada semestre durante cuatro años? La tasa nominal anual es 16 % capitalizable semestralmente.',
      { ...monthly, payment: 15000, rate: 16, n: 8, freq: 2, payFreq: 2, focus: 'present' },
      [payment, n, ...scheme], 'Anualidad vencida · B5, D8:D20',
      'El valor equivalente en t = 0 usa ocho retiros vencidos y una tasa del 8 % por semestre.'),
    entry('04', 'Depósitos mensuales inmediatos', 'tipos-anualidades', 'annuityDetails',
      'Se depositan USD 500 al final de cada mes durante tres años al 12 % nominal anual capitalizable mensualmente. Calcula el valor presente, el futuro y el interés ganado.',
      { ...monthly, payment: 500, rate: 12, n: 36, focus: 'future' },
      [payment, n, ...scheme], 'Anualidad inmediata · A5:B30',
      'La cuenta se valora desde t = 0 y empieza con un depósito al final del primer periodo, sin diferimiento.'),
    entry('05', 'Cuatro formas de ahorrar a una fecha común', 'tipos-anualidades', 'annuityCompare',
      'Compara el monto a 18 meses de cuatro alternativas. (a) Depósito único de USD 22.500 al 10 % simple anual. (b) Dieciocho aportes mensuales anticipados de USD 1.380 al 9,06 % nominal anual. (c) Seis aportes trimestrales vencidos de USD 4.050 al 11 % nominal anual. (d) Tres aportes semestrales anticipados de USD 7.800 al 12,36 % efectivo anual.',
      { time: 1.5, capital: 22500, aRate: 10, bPayment: 1380, bRate: 9.06, bFreq: 12,
        cPayment: 4050, cRate: 11, cFreq: 4, dPayment: 7800, dRate: 12.36, dFreq: 2 },
      [number('time', 'Horizonte común (años)'), number('capital', 'a) Depósito (USD)'), number('aRate', 'a) Tasa simple anual (%)'),
        number('bPayment', 'b) Renta anticipada (USD)'), number('bRate', 'b) Tasa nominal anual (%)'), frequency('bFreq', 'b) Pagos y capitalizaciones al año'),
        number('cPayment', 'c) Renta vencida (USD)'), number('cRate', 'c) Tasa nominal anual (%)'), frequency('cFreq', 'c) Pagos y capitalizaciones al año'),
        number('dPayment', 'd) Renta anticipada (USD)'), number('dRate', 'd) Tasa efectiva anual (%)'), frequency('dFreq', 'd) Pagos al año')],
      'Anualidad diferida · B10:C62. Alternativas b y c repetidas en Anualidad simple · B6:H44',
      'La hoja «Anualidad diferida» compara opciones al mismo horizonte. Las rentas del ejemplo empiezan de inmediato, sea al inicio o al final del primer periodo. Se conserva el supuesto de pagos vencidos en c.'),
    entry('06', 'Capital de una renta perpetua anual', 'tipos-anualidades', 'perpetuity',
      'Un fondo paga 9 % anual capitalizable anualmente. ¿Qué capital se necesita hoy para retirar USD 4.500 por año de forma indefinida, con el primer retiro al final del primer año?',
      { payment: 4500, rate: 9, kind: 'nominal', freq: 1, payFreq: 1, delay: 0 },
      [payment, number('delay', 'Periodos completos antes del periodo del primer retiro'), ...scheme],
      'Anualidad perpetua · A8:B18'),
    entry('07', 'Renta semanal equivalente', 'anualidades', 'rentEquivalent',
      'Se deben cinco pagos trimestrales vencidos de USD 24.500, con tasa efectiva anual del 14 %. Calcula la renta semanal vencida equivalente y el ahorro nominal si cada cuota semanal se paga a centavos. Usa 52 semanas por año.',
      { payment: 24500, n: 5, rate: 14, freq: 4, payFreq: 52 },
      [number('payment', 'Renta original (USD)'), number('n', 'Número de pagos originales'), number('rate', 'Tasa efectiva anual (%)'),
        frequency('freq', 'Pagos originales por año'), frequency('payFreq', 'Pagos nuevos por año')],
      'Rentas equivalentes con anualid · A6:B27',
      'La equivalencia usa i semanal = (1 + EA)^(1/52) − 1. La renta de USD 1.856,25 se redondea antes de multiplicar por 65 para obtener el ahorro de USD 1.843,75, como en el libro.'),
    entry('08', 'Mensualidad para un celular', 'anualidades', 'annuityPayment',
      'Un celular cuesta USD 900. Se paga 20 % de enganche y se financia el saldo con 12 mensualidades vencidas al 12 % nominal anual capitalizable mensualmente. Calcula la mensualidad.',
      { ...monthly, capital: 900, down: 20, n: 12, rate: 12 },
      [number('capital', 'Precio de contado (USD)'), down, n, ...scheme],
      'Apilcaciones de la anualidades · A5:F16',
      'El total y el interés del libro se obtienen con la cuota antes de redondearla a centavos.'),
    entry('09', 'Fondo colectivo con renta perpetua diferida', 'tipos-anualidades', 'retirementFund',
      '550 aportantes depositan USD 4.800 cada uno hoy en un fondo al 12,96 % nominal anual capitalizable trimestralmente. En el trimestre 12 empieza el retiro perpetuo del interés. Calcula la renta trimestral.',
      { members: 550, capital: 4800, rate: 12.96, freq: 4, first: 12 },
      [number('members', 'Número de aportantes'), number('capital', 'Aporte individual (USD)'), annualRate,
        frequency('freq', 'Capitalizaciones al año'), number('first', 'Periodo del primer retiro')],
      'Aplicaciones multiples · A5:B18',
      'Se sigue la fecha de primer retiro dada en B13. El interés que se retira en t = 12 se gana sobre el capital acumulado a t = 11. Si se deja capitalizar íntegramente el trimestre 12 y se retira después, cambia el resultado.'),
  ];
  root.AnnuityClass = { file, exercises };
  if (typeof module !== 'undefined') module.exports = root.AnnuityClass;
})(typeof window !== 'undefined' ? window : globalThis);
