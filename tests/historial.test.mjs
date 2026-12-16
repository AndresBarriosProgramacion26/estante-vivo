import test from 'node:test';
import assert from 'node:assert/strict';
import {historyReport,historyCsv} from '../historial.mjs';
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
