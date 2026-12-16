import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,addProduct,editProduct,move,low,encodeBackup,decodeBackup,saveProductEdit} from '../inventario.mjs';
const product={sku:' aaa ',name:'Caja',location:'A',minimum:'3',initial:'10'};
const state=move(addProduct(blank(),product),{sku:'AAA',type:'salida',quantity:'2'},'2026-12-16T15:00:00.000Z');
const fields={sku:'MAL',stock:0,name:' Caja grande ',location:' Pasillo 2 ',minimum:'8'};
test('actualiza solamente los datos de ficha y conserva vínculos de la copia',()=>{
 const result=editProduct(state,'AAA',fields);
 assert.deepEqual(result.products[0],{sku:'AAA',name:'Caja grande',location:'Pasillo 2',stock:8,minimum:8});
 assert.equal(result.movements,state.movements);
 assert.equal(state.products[0].minimum,3);assert(low(result.products[0]));
 assert.deepEqual(decodeBackup(encodeBackup(result)),result);
 assert.throws(()=>editProduct(state,'BBB',fields),/ya no/);
 for(const minimum of ['-1','2.5','1e3','9007199254740992',''])assert.throws(()=>editProduct(state,'AAA',{...fields,minimum}),/entera/);
 assert.throws(()=>editProduct(state,'AAA',{...fields,name:' '}),/nombre/);
 assert.equal(editProduct(state,'AAA',{...fields,minimum:'0'}).products[0].minimum,0);
});
test('rechaza snapshot desactualizado sin eliminar un movimiento posterior',()=>{
 let raw=JSON.stringify(state);let writes=0;
 const storage={getItem:()=>raw,setItem:(key,value)=>{raw=value;writes++;}};
 const baseline=raw,latest=move(state,{sku:'AAA',type:'entrada',quantity:1},'2026-12-16T15:01:00.000Z');
 raw=JSON.stringify(latest);
 assert.throws(()=>saveProductEdit(storage,baseline,'AAA',fields),/otra pestaña/);
 assert.equal(writes,0);assert.deepEqual(JSON.parse(raw),latest);
 const saved=saveProductEdit(storage,raw,'AAA',fields);
 assert.equal(writes,1);assert.equal(saved.products[0].stock,9);assert.deepEqual(saved.movements,latest.movements);
});
