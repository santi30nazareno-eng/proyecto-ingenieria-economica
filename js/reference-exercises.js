(function (root) {
  'use strict';
  const file = {
    name: 'Grupo 9 · Ejercicios de tareas de la Unidad 1',
    link: 'https://sites.google.com/view/ingenieroeconmicoscomp/unidad-1/4-ejercicios-unidad-1/ejercicios-tareas',
    group: 'Grupo 9 · Unidad 1 · Tareas'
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
    entry('tasas-simples', 'Equivalencia de tasas simples anual y trimestral',
      'Compara los montos de USD 1.000 durante un año con 9,76 % simple anual y 2,44 % simple trimestral. Comprueba si las tasas son equivalentes.',
      'simpleRateComparison', { capital: 1000, rate: 9.76, rate2: 2.44, freq: 4, time: 1 }),
    {
      id: 'clase-ref-pagare-15m', title: 'Pagaré de marzo a junio del año siguiente',
      example: 'Se prestan USD 35.000 el 3 de marzo y se paga el 3 de junio del año siguiente. Calcula el valor nominal con 15,3 % nominal anual capitalizable mensualmente y 15 meses de plazo.',
      calc: 'study', defaults: { capital: 35000, rate: 15.3, kind: 'nominal', freq: 12, time: 15, unit: 'months', base: 360 },
      base: 'interes-compuesto', source: file, reference: 'Unidad 1 · Taller 4 · Ejercicio 9',
      audit: 'La hoja del Grupo 9 especifica 15 meses y obtiene USD 42.325,47. El libro de clase ya incorporado usa 3 meses para el vencimiento de junio del mismo año. Ambas versiones quedan identificadas por su plazo.'
    },
    {
      id: 'clase-ref-abonos-ff18', title: 'Cuatro abonos proporcionales con fecha focal al mes 18',
      example: 'Dos deudas de USD 180.000 vencen en los meses 4 y 8. Sustitúyelas por X hoy, 2X al mes 6, 2X al mes 12 y 3X al mes 18, con 18 % nominal anual capitalizable bimestralmente. Usa como fecha focal el mes 18.',
      calc: 'weighted',
      defaults: { rate: 18, kind: 'nominal', freq: 6, unit: 'months', base: 360, focal: 18, knownCount: 2, xCount: 4,
        a1: 180000, t1: 4, a2: 180000, t2: 8, w1: 1, u1: 0, w2: 2, u2: 6, w3: 2, u3: 12, w4: 3, u4: 18 },
      base: 'valor-equivalente', source: file, reference: 'Unidad 1 · Tarea grupal · Ejercicio 2',
      audit: 'El resumen de integrantes del Grupo 9 muestra pagos distintos a los de su hoja de detalle. Con la ecuación de la hoja, X = USD 48.437,77; la fecha focal de esta versión es el mes 18.'
    },
    {
      id: 'clase-ref-importes-15pct', title: 'Valor equivalente de importes en fechas distintas',
      example: 'Compara USD 1.000 disponibles hoy con USD 1.200 dentro de un año. Para ilustrar el traslado, usa una tasa efectiva mensual editable de 1,5 % y expresa ambos importes en la fecha actual.',
      calc: 'equivalent',
      defaults: { rate: 1.5, freq: 12, unit: 'months', base: 360, focal: 0, unknown: 0, regime: 'compound' },
      flows: [{ a: 1000, t: 0, side: 'debt' }, { a: 1200, t: 12, side: 'debt' }],
      base: 'ecuaciones-valor', source: file, reference: 'Unidad 1 · Tarea grupal · Ejercicio 6',
      audit: 'El enunciado del libro es conceptual y no fija una tasa. El 1,5 % mensual sirve únicamente para calcular una comparación editable; la conclusión es que los importes deben llevarse a una fecha común.'
    }
  ];
  const taskGroups = [
    { unit: 1, title: 'Tareas · Interés simple', url: file.link, items: [
      ['clase-ref-capital','Capital invertido a partir del interés'],
      ['clase-ref-plazo','Plazo de la inversión de USD 65.000'],
      ['clase-ref-tasa','Tasa simple de la inversión de 65 días'],
      ['clase-ref-duplicacion','Tiempo de duplicación a interés simple'],
      ['clase-ref-prestamo','Cancelación del préstamo de USD 8.250'],
      ['clase-ref-tasas-simples','Equivalencia de tasas simples anual y trimestral']
    ].map(([id,title]) => ({ id,title })) },
    { unit: 1, title: 'Taller 4 · Interés compuesto', url: file.link, items: [
      ['clase-s4-5','05 · Capital para alcanzar USD 13.000'],
      ['clase-s4-6','06 · Capitalización bimestral'],
      ['clase-s4-7','07 · Tiempo de duplicación semanal'],
      ['clase-s4-8','08 · Tasa para crecer 45 %'],
      ['clase-ref-pagare-15m','09 · Pagaré a 15 meses'],
      ['clase-s4-10','10 · Tiempo para liquidar el crédito'],
      ['clase-s4-11','11 · Precio de contado del computador'],
      ['clase-s4-12','12 · Tasa implícita del televisor'],
      ['clase-s4-13','13 · Fecha de cancelación del crédito'],
      ['clase-s4-14','14 · Precio de cinco impresoras'],
      ['clase-s4-15','15 · Plazo para pagar la refrigeradora']
    ].map(([id,title]) => ({ id,title })) },
    { unit: 1, title: 'Taller 5 · Ejercicios propuestos', url: file.link, items: [
      ['clase-s5t-1','01 · Valor futuro'],
      ['clase-s5t-2','02 · Valor presente'],
      ['clase-s5t-3','03 · Ecuación de valor'],
      ['clase-s5t-4a','04 · Préstamo de Digna, fecha focal mes 8'],
      ['clase-s5t-4b','04 · Préstamo de Digna, fecha focal mes 4'],
      ['clase-s5t-5','05 · Pago único el 5 de noviembre']
    ].map(([id,title]) => ({ id,title })) },
    { unit: 1, title: 'Tarea grupal · Ecuaciones de valor', url: file.link, items: [
      ['clase-s5g-1','01 · Depósitos y retiros de Pedro Olivo'],
      ['clase-ref-abonos-ff18','02 · Cuatro abonos con fecha focal en el mes 18'],
      ['clase-s5g-3','03 · Valor futuro de la inversión'],
      ['clase-s5t-4a','04a · Préstamo de Digna mostrado en la página'],
      ['clase-s5g-4','04b · Valor presente de la obligación en el libro'],
      ['clase-s5g-5','05 · Nuevo acuerdo de pagos'],
      ['clase-ref-importes-15pct','06 · Comparación de importes en fechas distintas'],
      ['clase-s5g-7','07 · Comparación de ofertas'],
      ['clase-s5g-8','08 · Tasa efectiva mensual'],
      ['clase-s5g-9','09 · Tres pagos llevados al mes 8']
    ].map(([id,title]) => ({ id,title })) }
  ];
  const slides = root.PeerSlides || (typeof module !== 'undefined' ? require('./peer-slides.js') : { exercises: [], groups: [] });
  const unit2 = root.PeerUnit2 || (typeof module !== 'undefined' ? require('./peer-unit2.js') : { exercises: [], groups: [] });
  root.ReferenceExercises = { file, exercises: [...exercises, ...slides.exercises, ...unit2.exercises], groups: [...slides.groups, ...taskGroups, ...unit2.groups] };
  if (typeof module !== 'undefined') module.exports = root.ReferenceExercises;
})(typeof window !== 'undefined' ? window : globalThis);
