import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterProducts,stockByLocation} from '../inventario.mjs';

test('sums all units exactly and counts alerts at and below the minimum',()=>{
 const max=Number.MAX_SAFE_INTEGER;
 const fixtures=Object.freeze([
  Object.freeze({location:'Pasillo 10',stock:0,minimum:3}),
  Object.freeze({location:'Pasillo 2',stock:max,minimum:max}),
  Object.freeze({location:'Pasillo 2',stock:max,minimum:0}),
 ]);
 assert.deepEqual(stockByLocation(fixtures),[
  {location:'Pasillo 2',references:2,units:2n*BigInt(max),lowReferences:1},
  {location:'Pasillo 10',references:1,units:0n,lowReferences:1},
 ]);
});
test('groups canonically equivalent names, treats names literally, and supports an empty inventory',()=>{
 const fixtures=['Almacén','Almace\u0301n','ALMACÉN','<img src=x>','__proto__'].map(location=>({location,stock:1,minimum:0}));
 const groups=new Map(stockByLocation(fixtures).map(item=>[item.location,item.units]));
 assert.equal(groups.size,4);
 assert.equal(groups.get('Almacén'),2n);
 assert.equal(groups.get('ALMACÉN'),1n);
 assert.equal(groups.get('<img src=x>'),1n);
 assert.equal(groups.get('__proto__'),1n);
 assert.deepEqual(stockByLocation([]),[]);
});

test('filters by location in combination with search and alerts without changing the inventory',()=>{
 const products=Object.freeze([
  Object.freeze({location:'Almace\u0301n',sku:'A1',name:'Caja',stock:1,minimum:1}),
  Object.freeze({location:'Almacén',sku:'A2',name:'Bolsa',stock:2,minimum:1}),
  Object.freeze({location:'Almacén 2',sku:'A3',name:'Caja',stock:0,minimum:1}),
 ]);
 assert.deepEqual(filterProducts(products,{location:'Almacén'}).map(p=>p.sku),['A1','A2']);
 assert.deepEqual(filterProducts(products,{location:'Almacén',query:'CAJA',onlyLow:true}).map(p=>p.sku),['A1']);
 assert.deepEqual(filterProducts(products,{location:'ALMACÉN'}),[]);
 assert.equal(stockByLocation(products).length,2);
});
