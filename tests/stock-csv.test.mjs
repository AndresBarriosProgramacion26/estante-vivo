import test from 'node:test';
import assert from 'node:assert/strict';
import {filterProducts,stockCsv} from '../inventario.mjs';

test('inventory export uses only matching rows and quotes commercial text',()=>{
 const products=[
  {sku:'001',name:'Caja, "mediana"',location:'A',stock:4,minimum:4},
  {sku:'002',name:'Caja grande',location:'A',stock:5,minimum:4},
  {sku:'003',name:'Caja pequeña',location:'B',stock:0,minimum:4},
  {sku:'=9',name:'Caja',location:'A',stock:0,minimum:4},
 ];
 const before=JSON.stringify(products);
 const rows=filterProducts(products,{query:'Caja',onlyLow:true,location:'A'});
 const normal='"001","Caja, ""mediana""","A","4","4","Por reponer"';
 const prefixed='"\'=9","Caja","A","0","4","Por reponer"';
 const lines=stockCsv(rows).split('\r\n');
 assert.equal(lines[0],'\ufeff"Código","Producto","Ubicación","Stock","Mínimo","Estado"');
 assert.deepEqual(lines.slice(1,-1),rows.map(p=>p.sku==='001'?normal:prefixed));
 assert.equal(rows.length,2);
 assert.equal(JSON.stringify(products),before);
});
