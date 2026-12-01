(function (root) {
  'use strict';

  const exerciseRoot = 'https://sites.google.com/view/ingenieroeconmicoscomp/unidad-2/3-ejercicios-unidad-2/';
  const slides = {
    name: 'Grupo 9 · Ejercicios de diapositivas de la Unidad 2',
    group: 'Grupo 9 · Unidad 2 · Diapositivas',
    link: exerciseRoot + 'ejercicios-diapositivas'
  };
  const tasks = {
    name: 'Grupo 9 · Ejercicios de tareas de la Unidad 2',
    group: 'Grupo 9 · Unidad 2 · Tareas',
    link: exerciseRoot + 'ejericicios-tareas'
  };
  const equipment = {
    id: 'clase-ref-u2-gradiente',
    title: 'Gradiente aritmético para renovar equipos',
    example: 'Una empresa actualiza sus equipos con cinco desembolsos anuales vencidos. El primero es de USD 1.000 y cada pago posterior aumenta USD 200. Al 10 % efectivo anual, calcula el valor presente y el monto equivalente al finalizar el quinto año.',
    calc: 'gradient',
    defaults: { payment: 1000, growth: 200, n: 5, rate: 10, mode: 'arithmetic' },
    source: slides,
    base: 'gradientes',
    reference: 'Unidad 2 · Diapositivas · hoja Gradiente aritmético'
  };
  const monthly = {
    id: 'clase-ref-u2-perpetua-mensual',
    title: 'Capital para una renta perpetua mensual',
    example: 'Calcula el depósito necesario hoy para retirar USD 10.000 al final de cada mes, indefinidamente. El fondo paga 33 % nominal anual con capitalización mensual y el primer retiro se efectúa un mes después del depósito.',
    calc: 'perpetuity',
    defaults: { payment: 10000, rate: 33, kind: 'nominal', freq: 12, payFreq: 12, delay: 0 },
    source: tasks,
    base: 'tipos-anualidades',
    reference: 'Unidad 2 · Tareas · Ejercicio 1'
  };

  const exercises = [equipment, monthly];
  const groups = [
    {
      unit: 2,
      title: 'Diapositivas',
      url: slides.link,
      items: [{ id: equipment.id, title: equipment.title }]
    },
    {
      unit: 2,
      title: 'Tareas',
      url: tasks.link,
      items: [
        { id: monthly.id, title: monthly.title },
        {
          id: 'clase-an-06',
          title: 'Capital para una renta perpetua anual',
          note: 'Este caso coincide con el ejercicio de anualidades que ya está en el proyecto.'
        }
      ]
    }
  ];

  root.PeerUnit2 = { exercises, groups };
  if (typeof module !== 'undefined') module.exports = root.PeerUnit2;
})(typeof window !== 'undefined' ? window : globalThis);
