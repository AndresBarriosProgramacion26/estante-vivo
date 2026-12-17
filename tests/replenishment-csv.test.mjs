import test from 'node:test';
import assert from 'node:assert/strict';
import {replenishmentPlan,replenishmentCsv} from '../inventario.mjs';

test('exports real deficits in plan order and quotes or neutralizes user text',()=>{
 const products=[
  {sku:'001',name:'Cinta de papel',location:'A',stock:4,minimum:6},
  {sku:'=9+9',name:'Caja "nueva", grande',location:'\u200b+texto',stock:2,minimum:12},
  {sku:'JUSTO',name:'No falta',location:'C',stock:5,minimum:5},
  {sku:'SOBRA',name:'No falta',location:'D',stock:13,minimum:11},
 ];
 const before=JSON.stringify(products);
 const report=replenishmentPlan(products);
 assert.equal(report.total,12n);
 const rowA=['"\'=9+9"','"Caja ""nueva"", grande"','"\'\u200b+texto"','"2"','"12"','"10"'].join(',');
 assert.equal(replenishmentCsv(report.rows),
   '\ufeff"Código","Producto","Ubicación","Stock","Mínimo","Faltan"\r\n'+rowA+
   '\r\n"001","Cinta de papel","A","4","6","2"\r\n');
 assert.equal(JSON.stringify(products),before);
});
