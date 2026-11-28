(function (root) {
  'use strict';

  const flow = (items, caption) => ({ kind: 'flow', items, caption });
  const bars = (items, caption) => ({ kind: 'bars', items, caption });
  const compare = (rows, caption) => ({ kind: 'compare', rows, caption });

  // Cards follow the order of the concepts in each topic.
  root.ConceptContent = {
    'interes-simple': [
      flow([['Capital inicial', '$1.000'], ['Interés de un año', '+$100'], ['Monto final', '$1.100']],
        'Al 10 % anual, el interés se calcula sobre los $1.000 iniciales.'),
      bars([['Año 1', '$100', 100], ['Año 2', '$100', 100], ['Año 3', '$100', 100]],
        'Cada año aporta el mismo interés. En tres años se acumulan $300.'),
      compare([['8 meses', '8/12 años'], ['90 días · base 360', '90/360 años'], ['90 días · base 365', '90/365 años']],
        'Convierte el plazo a años cuando la tasa es anual.'),
    ],
    'descuento-simple': [
      flow([['Valor actual', '$950'], ['Descuento', '+$50'], ['Valor al vencimiento', '$1.000']],
        'El descuento es la diferencia entre el valor nominal y el actual.'),
      flow([['Vence en 9 días', '$7.000'], ['Factor de traslado', '÷ 1,00075'], ['Valor actual', '$6.994,75']],
        'Descuento racional al 3 % anual con base 360.'),
      compare([['Nominal', '$1.000'], ['Descuento comercial', '10 % × $1.000 = $100'], ['Efectivo recibido', '$900']],
        'Con un año de plazo, la tasa de descuento se aplica al nominal.'),
    ],
    'diagrama-tiempo': [
      compare([['Quien presta', '−$1.000 → +$1.100'], ['Quien recibe el préstamo', '+$1.000 → −$1.100']],
        'Ambas personas registran la misma operación con signos opuestos.'),
      flow([['t = 0', '−$1.000'], ['t = 1', '+$400'], ['t = 2', '+$400'], ['t = 3 · FF', '+$500']],
        'La fecha focal es t = 3. Cada flujo se ubica en su fecha.'),
      compare([['Hoy · t = 0', '$1.000'], ['En un año · t = 1', '$1.100'], ['Ambos valorados hoy', '$1.000 cada uno']],
        'Al 10 % simple anual, primero se descuenta el importe futuro.'),
    ],
    'ecuaciones-equivalentes': [
      flow([['Igualdad original', '1.100 = C × 1,10'], ['Divide ambos lados', '÷ 1,10'], ['Misma solución', 'C = $1.000']],
        'Dividir por un factor no nulo conserva la solución.'),
      compare([['$1.000 hoy trasladados al año 1', '$1.100'], ['$1.100 en el año 1', '$1.100']],
        'Al 10 % simple anual, los valores coinciden en el año 1.'),
      flow([['Obligación en el mes 8', '$3.500'], ['Pago de hoy en el mes 8', '−$3.240'], ['Ajuste en el mes 8', '$260']],
        'Con el 12 % simple anual, un ajuste de $260 iguala los dos planes.'),
    ],
    'ecuaciones-valor': [
      compare([['$1.000 exigibles en el mes 6', '$1.060 en FF'], ['$2.000 exigibles en el mes 12', '$2.000 en FF'], ['Pago único en el mes 12', '$3.060']],
        'A una tasa simple anual del 12 %, ambas deudas se reúnen en el mes 12.'),
      flow([['Fija FF', 'Año 1'], ['Iguala los planes', '5.000 = 1.100 + X'], ['Despeja el saldo', 'X = $3.900']],
        'Un pago de $1.000 realizado hoy equivale a $1.100 en la fecha focal al 10 % simple.'),
      compare([['Antes de FF · $1.000', '× 1,10 → $1.100'], ['En FF · $1.000', '× 1 → $1.000'], ['Después de FF · $1.100', '÷ 1,10 → $1.000']],
        'Traslados de un año al 10 % simple. Hacia adelante se acumula. Hacia atrás se descuenta.'),
    ],
    'interes-compuesto': [
      flow([['Inicio', '$1.000'], ['Año 1', '$1.100'], ['Año 2', '$1.210']],
        'Al 10 % compuesto, el segundo año genera $110 de interés sobre $1.100.'),
      compare([['Tasa nominal anual', '12 %'], ['Capitalización mensual', '12 veces al año'], ['Tasa por capitalización', '12 % ÷ 12 = 1 %']],
        'En dos años se aplican 24 capitalizaciones.'),
      bars([['Simple', '$1.300', 1300], ['Compuesto', '$1.331', 1331]],
        'Con $1.000 al 10 % anual durante tres años, capitalizar agrega $31 al monto final.'),
    ],
    tasas: [
      flow([['Tasa nominal anual', '12 %'], ['Capitalizaciones al año', '÷ 12'], ['Tasa de un mes', '1 %']],
        'Dividir la nominal entre la frecuencia da la tasa periódica.'),
      compare([['Por mes', '1 % efectivo'], ['Por año', '12,6825 % efectivo']],
        'Doce periodos de 1 % producen un factor anual de (1,01)¹².'),
      flow([['Periodos de origen', '1 % mensual'], ['Valor común', '12,6825 % anual'], ['Periodo de destino', '3,0301 % trimestral']],
        'Tasas equivalentes producen el mismo crecimiento en un mismo plazo.'),
    ],
    'valor-equivalente': [
      compare([['Deudas trasladadas al año 2', '$2.918,18'], ['Abono trasladado al año 2', '−$605,00'], ['Nuevo pago en el año 2', '$2.313,18']],
        'El pago nuevo completa el valor equivalente de las deudas originales.'),
      compare([['$1.000 en el año 1', '× 1,10 → $1.100'], ['$2.000 en el año 3', '÷ 1,10 → $1.818,18']],
        'Con FF en el año 2 y tasa del 10 % compuesto, los exponentes son +1 y −1.'),
      flow([['Importe exigible en t = 2', '$1.210'], ['Descuento simple al 10 %', '÷ (1 + 0,10 × 2)'], ['Equivalente en t = 0', '$1.008,33']],
        'En el régimen simple se usa la distancia directa a la fecha focal.'),
    ],
    anualidades: [
      flow([['Mes 1', '$200'], ['Mes 2', '$200'], ['Mes 3', '$200']],
        'La renta y la distancia entre pagos permanecen constantes.'),
      flow([['Tasa nominal anual', '12 %'], ['Capitalización mensual', '1 % mensual'], ['Intervalo de pago', '3,0301 % trimestral']],
        'Para pagos trimestrales se acumulan tres capitalizaciones mensuales.'),
      compare([['Inicio · t = 0', 'VP ≈ $2.251,02'], ['Final · t = 12', 'VF ≈ $2.536,50']],
        'La misma serie de doce pagos vencidos de $200 se valora al 1 % mensual.'),
    ],
    'tipos-anualidades': [
      compare([['Vencida', 't = 1, 2, 3'], ['Anticipada', 't = 0, 1, 2']],
        'Con tres rentas iguales, la anticipada adelanta cada pago un periodo.'),
      compare([['Vencida inmediata', 't = 1, 2, 3'], ['Vencida con dos periodos de espera', 't = 3, 4, 5']],
        'Con dos periodos de espera, la primera renta vence en t = 3.'),
      compare([['Cierta', 'Fechas de inicio y fin definidas'], ['Simple', 'Pagos y capitalización mensuales'], ['General', 'Pagos trimestrales y capitalización mensual']],
        'La duración del plan y la frecuencia son criterios distintos.'),
      flow([['Equivalente en t = 0', '$1.000'], ['t = 1, 2, 3…', '$100 por periodo']],
        'Una renta perpetua vencida de $100 al 10 % por periodo vale $1.000 hoy.'),
    ],
    gradientes: [
      bars([['Pago 1', '$100', 100], ['Pago 2', '$120', 120], ['Pago 3', '$140', 140]],
        'Un aumento fijo de $20 por periodo forma una serie aritmética.'),
      compare([['Anualidad', '$100 → $100 → $100'], ['Gradiente aritmético', '$100 → $110 → $120'], ['Gradiente geométrico', '$100 → $110 → $121']],
        'Sumar $10 y multiplicar por 1,10 producen series diferentes.'),
      flow([['Calcula el tercer pago', '$140'], ['Descuenta tres periodos', '÷ (1,10)³'], ['Aporte al VP', '$105,18']],
        'Construye los pagos, descuenta cada uno y luego suma sus equivalentes.'),
    ],
    'tipos-gradientes': [
      bars([['Pago 1', '$140', 140], ['Pago 2', '$120', 120], ['Pago 3', '$100', 100]],
        'Una reducción fija de $20 en cada periodo da un gradiente aritmético decreciente.'),
      compare([['Aumento del 10 %', '$100 → $110 → $121'], ['Reducción del 10 %', '$100 → $90 → $81']],
        'El porcentaje se aplica al importe del pago anterior.'),
      compare([['Geométrico con i = g = 10 %', '3 × $100 ÷ 1,10 ≈ $272,73'], ['Aritmético con i = 0', '$100 + $120 + $140 = $360']],
        'Ambos ejemplos tienen tres pagos y comienzan en $100.'),
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
