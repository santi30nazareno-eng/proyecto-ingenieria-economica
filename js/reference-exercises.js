(function (root) {
  'use strict';
  const file = {
    name: 'Grupo 9 · Ejercicios de tareas de la Unidad 1',
    link: 'https://sites.google.com/view/ingenieroeconmicoscomp/unidad-1/4-ejercicios-unidad-1/ejercicios-tareas',
    group: 'Referencia de clase · Interés simple'
  };
  const base = { freq: 1, unit: 'years', base: 360, regime: 'simple', kind: 'periodic' };
  function entry(key, title, example, calc, data, audit = '') {
    return {
      id: 'clase-ref-' + key, title, example, calc, defaults: { ...base, ...data }, audit,
      source: file, base: 'interes-simple', reference: 'Unidad 1 · Ejercicios tareas'
    };
  }
  const exercises = [
    entry('capital', 'Capital a partir del interés generado',
      'Una inversión produjo $3.500 de interés simple al 7,5 % anual en un año y seis meses. Calcula el capital invertido y el monto final.',
      'simpleCapital', { interest: 3500, rate: 7.5, time: 18, unit: 'months' }),
    entry('plazo', 'Plazo de una inversión de $65.000',
      'Un capital de $65.000 genera $7.001,04 al 8,25 % anual simple. Determina el plazo con un año de 360 días.',
      'inverse', { solve: 'time', capital: 65000, interest: 7001.04, rate: 8.25, reportDays: true },
      'Se usa el interés publicado en centavos. El plazo exacto calculado con ese importe se redondea a 470 días.'),
    entry('tasa', 'Tasa de una inversión de 65 días',
      'Una inversión de $17.500 produce $749,99 de interés simple en 65 días, con base anual de 360 días. Encuentra la tasa anual.',
      'inverse', { solve: 'rate', capital: 17500, interest: 749.99, time: 65, unit: 'days' },
      'El interés publicado está redondeado a centavos. La tasa calculada se presenta con precisión adicional.'),
    entry('duplicacion', 'Duplicación a interés simple',
      'Encuentra cuánto tarda un capital de $1.000 en duplicarse al 11,8 % anual simple. Verifica el monto con el plazo sin redondear.',
      'inverse', { solve: 'time', capital: 1000, multiple: 2, rate: 11.8 },
      'Si se usa el plazo redondeado a 8,47 años, el monto queda ligeramente por debajo de $2.000.'),
    entry('prestamo', 'Cancelación de un préstamo de $8.250',
      'Un préstamo de $8.250 se cancela dentro de siete meses con una tasa de interés simple del 17,5 % anual. Calcula el interés y el monto a pagar.',
      'simple', { capital: 8250, rate: 17.5, time: 7, unit: 'months' }),
  ];
  root.ReferenceExercises = { file, exercises };
  if (typeof module !== 'undefined') module.exports = root.ReferenceExercises;
})(typeof window !== 'undefined' ? window : globalThis);
