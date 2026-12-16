import {test} from 'node:test';import assert from 'node:assert/strict';
import {addProduct,blank,demo,filterProducts,low,move,persist,restore} from '../inventario.mjs';
const p={sku:' abc ',name:'Papel',location:'B01',minimum:'3',initial:'4'};
test('valida cantidades y normaliza códigos únicos',()=>{const s=addProduct(blank(),p);assert.equal(s.products[0].sku,'ABC');assert.throws(()=>addProduct(s,{...p,sku:'abc'}),/existe/);assert.throws(()=>addProduct(blank(),{...p,initial:'1.5'}),/entera/);});
test('registra movimientos y bloquea stock negativo',()=>{const before=addProduct(blank(),p);const after=move(move(before,{sku:'ABC',type:'entrada',quantity:'2'}),{sku:'ABC',type:'salida',quantity:'6'});assert.equal(before.products[0].stock,4);assert.equal(after.products[0].stock,0);assert.equal(after.movements.length,2);assert.throws(()=>move(after,{sku:'ABC',type:'salida',quantity:'1'}),/disponibles/);});
test('umbral inclusivo y filtro por ubicación',()=>{const s=demo();assert.equal(s.products.filter(low).length,3);assert.equal(filterProducts(s.products,{query:'b ·',onlyLow:true}).length,2);});
test('almacenamiento local completo',()=>{const data=new Map();const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};assert.deepEqual(restore(storage),blank());persist(storage,demo());assert.deepEqual(restore(storage),demo());});
