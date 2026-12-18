import test from 'node:test';
import assert from 'node:assert/strict';
import {historyReport,historyCsv,historyByProduct,historyByProductCsv} from '../historial.mjs';
const t='2026-12-16T06:00:00-05:00';
const rows=[{sku:'A',type:'entrada',quantity:9007199254740991,at:t},{sku:'A',type:'entrada',quantity:2,at:t},{sku:'A',type:'salida',quantity:1,at:t},{sku:'B',type:'salida',quantity:7,at:t}];
test('usa ambos filtros y calcula totales exactos sin mutar el historial',()=>{
 assert.deepEqual(historyReport(rows,'A','salida'),{rows:[rows[2]],entries:0n,exits:1n});
 assert.deepEqual(historyReport(rows,'A'),{rows:rows.slice(0,3),entries:9007199254740993n,exits:1n});
 assert.deepEqual(historyReport(rows,'inexistente'),{rows:[],entries:0n,exits:0n});
 assert.equal(rows.length,4);
});
test('exporta solo las filas filtradas, escapa comillas y trata fórmulas como texto',()=>{
 const stock=[{sku:' \\u200b=1+2',type:'entrada',quantity:2,at:t},{sku:'B',type:'salida',quantity:9,at:t}];
 stock[0].sku=stock[0].sku.replace('\\u200b','\u200b');
 const selected=historyReport(stock,stock[0].sku,'entrada').rows;
 const csv=historyCsv(selected,[{sku:stock[0].sku,name:'＠Caja, "Ñ"'}]);
 assert(csv.startsWith('\ufeff"Fecha UTC","Código","Producto","Tipo","Cantidad"\r\n'));
 assert(csv.includes('"2026-12-16T11:00:00.000Z"'));
 assert(csv.includes('"\' \u200b=1+2","\'＠Caja, ""Ñ""","entrada","2"'));
 assert.equal(csv.trimEnd().split('\r\n').length,2);
});
test('incluye los días locales completos y combina fecha, tipo y producto',()=>{
 const midnight=new Date(2026,2,8).getTime();
 const nextMidnight=new Date(2026,2,9).getTime();
 const dated=[midnight-1,midnight,nextMidnight-1,nextMidnight].map((at,i)=>({
  sku:i===2?'B':'A',type:i===2?'salida':'entrada',quantity:i+1,at:new Date(at).toISOString(),
 }));
 assert.deepEqual(historyReport(dated,'','',{from:'2026-03-08',to:'2026-03-08'}).rows,dated.slice(1,3));
 assert.deepEqual(historyReport(dated,'B','salida',{from:'2026-03-08',to:'2026-03-08'}).rows,[dated[2]]);
 assert.deepEqual(historyReport(dated,'','',{from:'2026-03-09'}).rows,[dated[3]]);
 assert.deepEqual(historyReport(dated,'','',{to:'2026-03-07'}).rows,[dated[0]]);
});
test('no produce resultados cuando las fechas no existen o están invertidas',()=>{
 for(const range of [{from:'2026-02-30'},{to:'hoy'},{from:'2026-12-17',to:'2026-12-16'}])
  assert.deepEqual(historyReport(rows,'','',range),{rows:[],entries:0n,exits:0n,invalidRange:true});
});

test('filtered movement summary groups by exact SKU and keeps signed integer totals exact',()=>{
 const t=new Date(2026,11,1,12).toISOString();
 const moves=[
  {sku:'A',type:'entrada',quantity:Number.MAX_SAFE_INTEGER,at:t},
  {sku:'A',type:'entrada',quantity:2,at:t},
  {sku:'A',type:'salida',quantity:1,at:t},
  {sku:'B',type:'salida',quantity:8,at:t},
  {sku:'C',type:'entrada',quantity:5,at:new Date(2026,11,10,12).toISOString()}
 ];
 const report=historyReport(moves,'','',{from:'2026-12-01',to:'2026-12-01'});
 const groups=historyByProduct(report.rows,[{sku:'A',name:'=no interpretar'},{sku:'B',name:'-texto'}]);
 assert.deepEqual(groups,[
  {sku:'A',name:'=no interpretar',count:3,entries:9007199254740993n,exits:1n,net:9007199254740992n},
  {sku:'B',name:'-texto',count:1,entries:0n,exits:8n,net:-8n}
 ]);
 const output=historyByProductCsv(groups);
 assert.ok(output.includes(`"A","'=no interpretar","3","9007199254740993","1","9007199254740992"`));
 assert.ok(output.includes(`"B","'-texto","1","0","8","-8"`));
 assert.deepEqual(historyByProduct([],[]),[]);
});
