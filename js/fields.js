(function(root){
 'use strict';
 const unitOptions=[['years','Años'],['months','Meses'],['days','Días']];
 const freqOptions=[[1,'Anual · 1/año'],[2,'Semestral · 2/año'],[4,'Trimestral · 4/año'],[6,'Bimestral · 6/año'],[12,'Mensual · 12/año'],[24,'Quincenal · 24/año'],[52,'Semanal · 52/año'],[360,'Diaria · 360/año'],[365,'Diaria · 365/año']];
 const select=(key,label,options)=>`<div class="field"><label for="${key}">${label}</label><select id="${key}" name="${key}">${options.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></div>`;
 const input=(key,label)=>`<div class="field"><label for="${key}">${label}</label><input id="${key}" name="${key}" type="number" step="any" inputmode="decimal" autocomplete="off"></div>`;
 const ratesKind=[['periodic','Efectiva por periodo de pago'],['nominal','Nominal anual'],['effective','Efectiva anual']];
 function fields(type, customFields){if(customFields)return customFields.map(f=>f.options?select(f.key,f.label,f.options):input(f.key,f.label)).join('');const rate=input('rate','Tasa (%)'),freq=select('freq','Periodos de la tasa por año',freqOptions),time=input('time','Duración'),unit=select('unit','Unidad del tiempo',unitOptions),base=select('base','Base anual para días',[[360,'360 días'],[365,'365 días']]);
 if(type==='simple')return input('capital','Capital C (USD)')+rate+freq+time+unit+base;
 if(type==='discount')return select('mode','Tipo de descuento',[['rational','Racional · tasa i'],['commercial','Comercial · tasa d']])+input('nominal','Nominal F (USD)')+rate+freq+time+unit+base;
 if(type==='compound')return input('capital','Capital C (USD)')+input('rate','Tasa nominal anual j (%)')+select('freq','Capitalizaciones por año',freqOptions)+time+unit+base;
 if(type==='rates')return select('kind','Tipo de tasa de entrada',[['nominal','Nominal anual'],['effective','Efectiva anual'],['periodic','Efectiva periódica']])+rate+select('freq','Periodos de entrada por año',freqOptions)+select('targetKind','Tipo de salida',[['effective','Efectiva anual'],['periodic','Efectiva periódica'],['nominal','Nominal anual']])+select('targetFreq','Periodos de salida por año',freqOptions);
 if(type==='timeline')return input('focal','Fecha focal (periodos)');
 if(type==='equivalent')return select('regime','Régimen',[['simple','Interés simple directo'],['compound','Interés compuesto']])+rate+freq+unit+base+input('focal','Fecha focal')+input('unknown','Fecha del pago X')+select('roundEach','Precisión de los movimientos',[['no','Conservar precisión'],['yes','Redondear cada valor en FF a centavos']]);
 if(type==='annuity')return input('payment','Renta R (USD)')+input('n','Número de pagos')+rate+select('kind','Tipo de tasa de entrada',ratesKind)+select('freq','Capitalizaciones/año (nominal)',freqOptions)+select('payFreq','Pagos por año',freqOptions)+select('mode','Momento del pago',[['ordinary','Vencida inmediata'],['due','Anticipada inmediata'],['deferred','Vencida diferida']])+input('delay','Espera d (para diferida/comparación)');
 return select('mode','Tipo de gradiente',[['arithmetic','Aritmético · cambio en USD'],['geometric','Geométrico · cambio en %']])+input('payment','Primer pago A₁ (USD)')+input('growth','Cambio G (USD) o g (%)')+input('rate','Tasa efectiva por periodo (%)')+input('n','Número de periodos');}
 root.CalculatorFields={fields};
})(window);
