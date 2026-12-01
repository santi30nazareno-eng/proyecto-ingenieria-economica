(function (root) {
  'use strict';

  const url = 'https://sites.google.com/view/ingenieroeconmicoscomp/unidad-1/4-ejercicios-unidad-1/ejercicios-diapositivas';
  const source = {
    name: 'Grupo 9 · Ejercicios de las diapositivas de la Unidad 1',
    link: url,
    group: 'Unidad 1 · Diapositivas'
  };
  const simpleDefaults = { regime: 'simple', freq: 1, base: 360, unit: 'months' };
  const exercise = (key, title, example, calc, data, extra = {}) => ({
    id: 'clase-peer-slide-' + key,
    title,
    example,
    calc,
    defaults: { ...simpleDefaults, ...data },
    base: 'interes-simple',
    source,
    reference: 'Unidad 1 · Diapositivas',
    ...extra
  });

  const exercises = [
    exercise('prestamo-8-meses', 'Préstamo de ocho meses',
      'Recibes un préstamo de $1.000 al 12 % anual simple en el mes 0. Calcula el interés y el pago total en el mes 8.',
      'simple', { capital: 1000, rate: 12, time: 8 }),
    exercise('inversion-5-meses', 'Inversión de cinco meses',
      'Una inversión de $2.400 devenga el 9 % anual simple durante cinco meses. Calcula el interés y el monto al vencimiento.',
      'simple', { capital: 2400, rate: 9, time: 5 }),
    exercise('interes-591-dias', 'Interés de una inversión durante 591 días',
      'Invierte $40.000 al 24 % anual simple durante un año, siete meses y veintiún días. Calcula el interés y el monto usando 360 días por año y 30 días por mes.',
      'simple', { capital: 40000, rate: 24, time: 591, unit: 'days' },
      { audit: 'El plazo comercial es 360 + 7 × 30 + 21 = 591 días.' }),
    exercise('capital-interes-15000', 'Capital para generar $15.000 de interés',
      'Determina qué capital produce $15.000 de interés en diez meses al 12 % anual simple. Calcula también el monto final.',
      'simpleCapital', { interest: 15000, rate: 12, time: 10 }),
    exercise('depositos-precision', 'Depósitos y retiro con precisión hasta el final',
      'Al 12,48 % anual simple, calcula el saldo al 9 de mayo de 2026 después de depositar $15.000 el 15 de diciembre de 2025, retirar $9.500 el 28 de enero de 2026 y depositar $10.000 el 11 de marzo de 2026. Usa base 360.',
      'equivalent', { rate: 12.48, unit: 'days', focal: 145, unknown: 145, roundEach: 'no' }, {
        base: 'ecuaciones-valor',
        flows: [{ a: 15000, t: 0, side: 'debt' }, { a: 9500, t: 44, side: 'payment' }, { a: 10000, t: 86, side: 'debt' }],
        audit: 'El simulador de diapositivas conserva la precisión hasta sumar y obtiene $16.125,91. El Taller 3 conserva una variante que redondea cada movimiento y obtiene $16.125,90.'
      }),
    exercise('pago-mes-12', 'Pago restante en el mes 12',
      'Hay dos obligaciones: $1.000 al mes 6 y $2.500 al mes 9. Con interés simple anual del 4 %, se paga un abono de $2.000 al mes 12 y se liquida el resto X el mismo día. Usa el mes 12 como fecha focal.',
      'equivalent', { rate: 4, focal: 12, unknown: 12 }, {
        base: 'ecuaciones-valor',
        flows: [{ a: 1000, t: 6, side: 'debt' }, { a: 2500, t: 9, side: 'debt' }, { a: 2000, t: 12, side: 'payment' }],
        audit: 'Con la tasa uniforme del 4 % mostrada en el simulador, las obligaciones valen $1.020 y $2.525 en el mes 12. El pago restante es $1.545. La salida publicada de $1.595 aplica a la segunda deuda un factor que no coincide con los datos mostrados.'
      }),
  ];

  const item = (id, title, note) => ({ id, title, ...(note ? { note } : {}) });
  const groups = [{
    unit: 1,
    title: 'Diapositivas',
    url,
    items: [
      item(exercises[0].id, 'Préstamo de ocho meses'),
      item(exercises[1].id, 'Práctica 09 · Inversión de cinco meses'),
      item(exercises[2].id, 'Ejercicios en clase · Cálculo del interés'),
      item(exercises[3].id, 'Ejercicios en clase · Cálculo del capital'),
      item('clase-s3-1', 'Ejercicio 1 en clase · Tasa simple'),
      item('clase-s3-2', 'Ejercicio 2 en clase · Tiempo a interés simple'),
      item('clase-s3-1', 'Ejercicio 3 en clase · Cálculo de la tasa', 'Repite los datos del ejercicio 1 en esta página.'),
      item('clase-s3-2', 'Ejercicio 4 en clase · Tiempo de inversión', 'Repite los datos del ejercicio 2 en esta página.'),
      item('clase-s3-3', 'Valor presente con interés simple'),
      item('clase-s3-5', 'Inversión para financiar tres montos futuros'),
      item(exercises[4].id, 'Depósitos y retiro en una fecha común', 'Esta variante redondea al final de la suma.'),
      item(exercises[5].id, 'Ecuación de valor simple en el mes 12', 'Cálculo revisado al 4 % simple anual que indica el simulador.'),
      item('clase-s5t-1', 'Valor futuro a interés compuesto'),
      item('clase-s5t-2', 'Valor presente a interés compuesto'),
      item('clase-s5t-3', 'Ecuación de valor con pago en el mes 3'),
      item('clase-s5t-4a', 'Préstamo de $78.000 · Fecha focal al mes 8'),
      item('clase-s5t-4b', 'Préstamo de $78.000 · Fecha focal al mes 4'),
      item('clase-s5t-5', 'Deudas de junio y diciembre · Liquidación en noviembre', 'La deuda posterior a la fecha focal se descuenta 35 días.'),
    ]
  }];

  const catalog = { exercises, groups };
  root.PeerSlides = catalog;
  if (typeof module !== 'undefined') module.exports = catalog;
})(typeof window !== 'undefined' ? window : globalThis);
