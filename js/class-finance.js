(function(root){
 'use strict';
 const F=root.Finance||require('./finance.js'),v=F.value,n=F.num,m=F.money;
 function checked(r){if(r.metrics.some(x=>!Number.isFinite(x.value)||Math.abs(x.value)>1e15))throw Error('El resultado excede el rango de cálculo. Revisa los datos.');return r;}
 function study(d){const rate=v(d.rate,'tasa')*(d.kind==='periodic'?v(d.freq,'periodos por año',1,366):1);const r=F.compound({...d,rate});if(d.kind==='periodic')r.steps.unshift(`La tasa efectiva periódica de ${n(d.rate)} % equivale a j = ${n(rate)} % nominal anual con ${d.freq} capitalizaciones.`);return r;}
 function simpleCapital(d) {
  const interest = v(d.interest, 'interés');
  const rate = v(d.rate, 'tasa', 0.00000001, 10000) / 100;
  const frequency = v(d.freq, 'periodos por año', 1, 366);
  const years = F.years(d.time, d.unit, d.base);
  if (years === 0) throw Error('El plazo debe ser positivo para hallar el capital.');
  const periods = years * frequency;
  const capital = interest / (rate * periods);
  const amount = capital + interest;
  return checked({
   metrics: [{ label: 'Capital invertido', value: capital }, { label: 'Monto final', value: amount }],
   formula: 'C = I / (i·n), M = C + I',
   steps: [
    `Convierte el plazo a ${n(periods)} periodos de la tasa.`,
    `Divide el interés: C = ${m(interest)} / (${n(rate)} × ${n(periods)}) = ${m(capital)}.`,
    `Añade el interés al capital: M = ${m(amount)}.`
   ],
   interpretation: 'La tasa y el plazo deben tener la misma unidad antes de despejar el capital.',
   flows: [{ t: 0, a: -capital }, { t: periods, a: amount }], focal: periods, unit: 'periodos de tasa'
  });
 }
 function inverse(d){const simple=d.regime==='simple',solve=d.solve,mf=v(d.freq,'periodos por año',1,366);let C, M, i, N, I, formula, steps=[],excel=[];
 if(solve==='present'){
  M=v(d.amount,'monto',.00000001);i=v(d.rate,'tasa')/100/(simple||d.kind==='periodic'?1:mf);N=F.years(d.time,d.unit,d.base)*mf;C=simple?M/(1+i*N):M/(1+i)**N;
  formula=simple?'C = M / (1 + i·n)':'C = M / (1+i)^n';
  excel=[['Monto',M],['Tasa periódica',i],['Periodos',N],['Capital',{f:simple?'B1/(1+B2*B3)':'B1/(1+B2)^B3',v:C}]];
  steps=[`i = ${n(i)} por periodo; n = ${n(N)} periodos compatibles.`,`${formula}; C = ${n(M)} / ${n(simple?1+i*N:(1+i)**N)} = ${m(C)}.`];
 }else if(solve==='rate'){
  C=v(d.capital,'capital',.00000001);M=simple?C+v(d.interest,'interés'):v(d.amount,'monto',C);N=F.years(d.time,d.unit,d.base)*mf;if(N<=0)throw Error('El plazo debe ser positivo para despejar la tasa.');
  i=simple?(M/C-1)/N:(M/C)**(1/N)-1;formula=simple?'i = I / (C·n)':'i = (M/C)^(1/n) − 1';
  excel=[['Capital',C],['Monto',M],['Periodos',N],['Tasa por periodo',{f:simple?'(B2/B1-1)/B3':'(B2/B1)^(1/B3)-1',v:i}],['Tasa nominal anual',{f:'B4*'+mf,v:i*mf}]];
  steps=[`n = ${n(N)} periodos; C = ${m(C)} y M = ${m(M)}.`,`${formula} = ${n(i)} = ${n(i*100)} % por periodo.`,`Tasa nominal anual j = i × ${mf} = ${n(i*mf*100)} %.`];
 }else{
  C=v(d.capital,'capital',.00000001);
  const multiple = d.multiple === undefined ? null : v(d.multiple, 'múltiplo del capital', 1, 1000);
  M=simple?(multiple === null ? C+v(d.interest,'interés') : C*multiple):v(d.amount,'monto',C);i=v(d.rate,'tasa',.00000001)/100/(simple||d.kind==='periodic'?1:mf);N=simple?(M-C)/(C*i):Math.log(M/C)/Math.log1p(i);formula=simple?'n = I / (C·i)':'n = ln(M/C) / ln(1+i)';
  excel=[['Capital',C],['Monto',M],['Tasa periódica',i],['Periodos',{f:simple?'(B2-B1)/(B1*B3)':'LN(B2/B1)/LN(1+B3)',v:N}],['Años',{f:'B4/'+mf,v:N/mf}]];
  steps=[`Tasa por periodo: i = ${n(i)}.`,`${formula} = ${n(N)} periodos.`,`Tiempo en años: ${n(N)} / ${mf} = ${n(N/mf)}.`,simple?'El plazo simple puede ser fraccionario.':`Potencia fraccionaria: n = ${n(N)}. Si solo se admiten periodos completos, el primero que alcanza el monto es ${Math.ceil(N-1e-10)}.`];
  if (multiple !== null && simple) steps.unshift(`La meta es ${n(multiple)} veces el capital. Interés requerido = ${m(M)} − ${m(C)} = ${m(M-C)}.`);
 }
 I=M-C;const metrics=solve==='present'?[{label:'Capital o valor presente',value:C},{label:'Interés hasta el vencimiento',value:I}]:solve==='rate'?[{label:'Tasa por periodo',value:i,percent:true},{label:'Tasa nominal anual',value:i*mf,percent:true}]:[{label:'Número de periodos',value:N,plain:true},{label:'Tiempo en años',value:N/mf,plain:true}];
 if (d.reportDays && solve === 'time') {
  const days = N / mf * Number(d.base);
  metrics.push({ label: 'Plazo en días (redondeado)', value: Math.round(days), plain: true });
  steps.push(`Con base ${n(d.base)}, el tiempo es ${n(days)} días. Redondeado al día más cercano: ${n(Math.round(days))}.`);
 }
 if(d.startDate&&solve==='time'){const start=new Date(d.startDate+'T00:00:00Z'),date=k=>new Date(start.getTime()+k*86400000).toISOString().slice(0,10);steps.push(`Desde ${d.startDate}: convertir el plazo a días y redondear a ${Math.round(N/mf*Number(d.base))} días, como el libro, da ${date(Math.round(N/mf*Number(d.base)))}; el primer día completo que alcanza el monto es ${date(Math.ceil(N/mf*Number(d.base)-1e-10))}.`);}
 steps.push(`Comprobación: ${simple?'C(1+i·n)':'C(1+i)^n'} = ${m(M)}.`);
 return checked({metrics,formula,steps,interpretation:solve==='rate'?'La tasa periódica y la nominal anual tienen etiquetas distintas; no deben intercambiarse.':'El resultado usa las unidades seleccionadas y conserva el plazo fraccionario hasta la interpretación final.',flows:[{t:0,a:-C},{t:N,a:M}],focal:solve==='present'?0:N,unit:'periodos de tasa',excel});
 }
 function discountRate(d){const discount=F.discount({...d,mode:'commercial'}),r=v(d.rate,'tasa')/100,N=F.years(d.time,d.unit,d.base)*v(d.freq,'frecuencia',1,366),i=r/(1-r*N);return checked({...discount,metrics:[{label:'Tasa de interés equivalente al vencimiento',value:i,percent:true},...discount.metrics],formula:'i = d / (1 − d·n)',steps:[...discount.steps,`i = ${n(r)} / (1 − ${n(r)} × ${n(N)}) = ${n(i*100)} % por periodo de tasa.`,`Comprobación: VP × i × n = ${m(discount.metrics[1].value)}.`],interpretation:'El interés al vencimiento se calcula sobre el efectivo recibido, mientras el descuento anticipado se calcula sobre el nominal.',excel:[...discount.excel,['Interés equivalente',{f:'B2/(1-B2*B3)',v:i}]]});}
 function weighted(d){const i=v(d.rate,'tasa')/100/(d.kind==='nominal'?v(d.freq,'frecuencia',1,366):1),freq=v(d.freq,'frecuencia',1,366),q=v(d.focal,'fecha focal'),scale=F.years(1,d.unit,d.base)*freq;let balance=0,coef=0;const steps=[`i = ${n(i)} por periodo; FF = ${n(q)} ${d.unit==='months'?'meses':'periodos'}.`],flows=[],rows=[],excel=[['Tasa periódica',i],['FF',q]];
 for(let k=1;k<=d.knownCount;k++){const a=v(d['a'+k],`importe ${k}`,-1e12,1e12),t=v(d['t'+k],`fecha ${k}`),fac=(1+i)**((q-t)*scale),pv=a*fac;balance+=pv;rows.push(['Conocido',t,a,fac,pv]);flows.push({a,t});excel.push([`Flujo conocido ${k} en FF`,{f:`${a}*(1+$B$1)^(($B$2-${t})*${scale})`,v:pv}]);steps.push(`${m(a)} en t=${n(t)} → ${m(pv)} en FF.`);}
 const end=excel.length;
 for(let k=1;k<=d.xCount;k++){const w=v(d['w'+k],`peso ${k}`,.00000001),t=v(d['u'+k],`fecha del pago desconocido ${k}`),fac=(1+i)**((q-t)*scale);coef+=w*fac;rows.push([`${n(w)}X`,t,w,fac,w*fac]);excel.push([`Coeficiente de X, pago ${k}`,{f:`${w}*(1+$B$1)^(($B$2-${t})*${scale})`,v:w*fac}]);}
 const X=balance/coef;steps.push(`${n(balance)} = (${n(coef)})X.`,`X = ${n(balance)} / ${n(coef)} = ${m(X)}.`);const metrics=[{label:'Valor de X',value:X}];for(let k=1;k<=d.xCount;k++){const amount=X*Number(d['w'+k]);flows.push({t:+d['u'+k],a:-amount});metrics.push({label:`Pago ${k} en t=${n(d['u'+k])}`,value:amount});}excel.push(['X',{f:`SUM(B3:B${end})/SUM(B${end+1}:B${end+d.xCount})`,v:X}]);return checked({metrics,formula:'Σ flujos conocidos en FF = X · Σ pesosₖ(1+i)^(FF−tₖ)',steps,interpretation:'Los flujos conocidos son positivos para depósitos u obligaciones y negativos para retiros o saldos reservados. Cada pago desconocido conserva su fecha y su proporción.',flows,focal:q,unit:d.unit==='months'?'meses':'periodos',headers:['Clase','Fecha','Importe o peso','Factor','Valor o coeficiente en FF'],rows,excel});}
 function price(d){const i=v(d.rate,'tasa nominal')/100/v(d.freq,'capitalizaciones',1,366),s=v(d.down,'entrada (%)',0,99.999)/100,units=v(d.units,'cantidad de equipos',1,10000),a=v(d.a1,'pago 1'),b=v(d.a2,'pago 2'),t1=F.years(d.t1,d.unit,d.base)*d.freq,t2=F.years(d.t2,d.unit,d.base)*d.freq,PV=a/(1+i)**t1+b/(1+i)**t2,P=PV/(1-s);return checked({metrics:[{label:'Precio total de contado',value:P},{label:'Entrada',value:P*s},{label:'Precio por equipo',value:P/units}],formula:'P = entrada·P + VP(pagos); P = VP(pagos)/(1−entrada)',steps:[`i = j/m = ${n(i)}; periodos de los pagos: ${n(t1)} y ${n(t2)}.`,`VP = ${a}/(1+${n(i)})^${n(t1)} + ${b}/(1+${n(i)})^${n(t2)} = ${m(PV)}.`,`P = ${n(PV)} / (1 − ${n(s)}) = ${m(P)}.`,`Entrada = ${m(P*s)}; precio unitario = ${m(P/units)}.`],interpretation:'La entrada es un porcentaje del precio de contado desconocido, no un porcentaje de la suma nominal de las cuotas.',flows:[{t:0,a:P*(1-s)},{t:+d.t1,a:-a},{t:+d.t2,a:-b}],focal:0,unit:d.unit==='months'?'meses':'años',excel:[['Tasa por periodo',i],['Fracción entrada',s],['Equipos',units],['VP de cuotas',{f:`${a}/(1+B1)^${t1}+${b}/(1+B1)^${t2}`,v:PV}],['Precio total',{f:'B4/(1-B2)',v:P}],['Entrada',{f:'B5*B2',v:P*s}],['Precio unitario',{f:'B5/B3',v:P/units}]]});}
 function compare(d){const r=inverse({...d,solve:'present',regime:'compound'}),A=v(d.capital,'alternativa de contado'),B=r.metrics[0].value;return checked({...r,metrics:[{label:'Valor de A hoy',value:A},{label:'Valor presente de B',value:B},{label:'Ventaja de B sobre A',value:B-A}],interpretation:B>A?'Para quien recibe el dinero, la alternativa B tiene mayor valor presente.':B<A?'Para quien recibe el dinero, la alternativa A tiene mayor valor presente.':'Las dos alternativas son financieramente equivalentes.',excel:[...r.excel,['Alternativa A',A],['Diferencia B menos A',{f:'B4-B5',v:B-A}]]});}
 function simpleRateComparison(d){
  const C=v(d.capital,'capital'),annual=v(d.rate,'tasa anual',0,10000)/100;
  const periodic=v(d.rate2,'tasa periódica',0,10000)/100;
  const freq=v(d.freq,'periodos por año',1,366);
  const years=F.years(d.time,d.unit,d.base);
  const annualAmount=C*(1+annual*years);
  const periodicAmount=C*(1+periodic*freq*years);
  const difference=periodicAmount-annualAmount;
  return checked({
   metrics:[{label:'Monto con tasa anual',value:annualAmount},{label:'Monto con tasa periódica',value:periodicAmount},{label:'Diferencia periódica menos anual',value:difference}],
   formula:'M anual = C(1 + iₐ·t); M periódico = C(1 + iₚ·m·t)',
   steps:[`Plazo: ${n(years)} años; ${n(freq*years)} periodos de la tasa periódica.`,
    `Tasa anual: ${m(C)} × (1 + ${n(annual)} × ${n(years)}) = ${m(annualAmount)}.`,
    `Tasa periódica: ${m(C)} × (1 + ${n(periodic)} × ${n(freq*years)}) = ${m(periodicAmount)}.`,
    `Diferencia = ${m(periodicAmount)} − ${m(annualAmount)} = ${m(difference)}.`],
   interpretation:Math.abs(difference)<1e-8?'Las dos tasas simples producen el mismo monto en el plazo elegido.':'Para el plazo seleccionado, las dos tasas simples producen montos distintos.',
   flows:[{t:0,a:-C},{t:years,a:annualAmount},{t:years,a:periodicAmount}],focal:years,unit:'años'
  });
 }
 Object.assign(F,{study,simpleCapital,inverse,discountRate,weighted,price,compare,simpleRateComparison});if(typeof module!=='undefined')module.exports=F;
})(typeof window!=='undefined'?window:globalThis);
