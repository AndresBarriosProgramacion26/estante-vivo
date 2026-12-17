import {test} from 'node:test';import assert from 'node:assert/strict';
import {addProduct,blank,demo,filterProducts,low,move,persist,restore,encodeBackup,decodeBackup,backupLimit,replenishmentPlan} from '../inventario.mjs';
const p={sku:' abc ',name:'Papel',location:'B01',minimum:'3',initial:'4'};
test('valida cantidades y normaliza códigos únicos',()=>{const s=addProduct(blank(),p);assert.equal(s.products[0].sku,'ABC');assert.throws(()=>addProduct(s,{...p,sku:'abc'}),/existe/);assert.throws(()=>addProduct(blank(),{...p,initial:'1.5'}),/entera/);});
test('registra movimientos y bloquea stock negativo',()=>{const before=addProduct(blank(),p);const after=move(move(before,{sku:'ABC',type:'entrada',quantity:'2'}),{sku:'ABC',type:'salida',quantity:'6'});assert.equal(before.products[0].stock,4);assert.equal(after.products[0].stock,0);assert.equal(after.movements.length,2);assert.throws(()=>move(after,{sku:'ABC',type:'salida',quantity:'1'}),/disponibles/);});
test('umbral inclusivo y filtro por ubicación',()=>{const s=demo();assert.equal(s.products.filter(low).length,3);assert.equal(filterProducts(s.products,{query:'b ·',onlyLow:true}).length,2);});
test('almacenamiento local completo',()=>{const data=new Map();const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};assert.deepEqual(restore(storage),blank());persist(storage,demo());assert.deepEqual(restore(storage),demo());});
test('copia conserva productos, existencias y todo el historial en orden',()=>{
 const initial=addProduct(blank(),p);
 const at='2026-12-16T12:00:00.000Z';
 const withMovements=Array.from({length:15}).reduce(s=>move(s,{sku:'ABC',type:'entrada',quantity:'1'},at),initial);
 assert.deepEqual(decodeBackup(encodeBackup(withMovements)),withMovements);
 assert.deepEqual(decodeBackup(encodeBackup(blank())),blank());
 assert.equal(JSON.parse(encodeBackup(withMovements)).version,1);
});
test('rechaza copias corruptas, incompatibles y demasiado grandes',()=>{
 assert.throws(()=>decodeBackup('{'),/JSON válido/);
 assert.throws(()=>decodeBackup('{}'),/compatible/);
 assert.throws(()=>decodeBackup(JSON.stringify({format:'estante-vivo',version:2,inventory:blank()})),/compatible/);
 assert.throws(()=>decodeBackup('é'.repeat(backupLimit/2+1)),/2 MB/);
});
test('rechaza stock negativo, campos inesperados, SKU duplicado, movimiento huérfano o fecha inválida',()=>{
 const state=addProduct(blank(),p);
 const broken=(inventory)=>JSON.stringify({format:'estante-vivo',version:1,inventory});
 assert.throws(()=>decodeBackup(broken({products:[{...state.products[0],stock:-1}],movements:[]})),/producto inválido/);
 assert.throws(()=>decodeBackup(broken({products:[{...state.products[0],extra:true}],movements:[]})),/producto inválido/);
 assert.throws(()=>decodeBackup(broken({products:[...state.products,...state.products],movements:[]})),/duplicado/);
 const m={sku:'XYZ',type:'entrada',quantity:1,at:'2026-12-16T12:00:00.000Z'};
 assert.throws(()=>decodeBackup(broken({...state,movements:[m]})),/movimiento inválido/);
 assert.throws(()=>decodeBackup(broken({...state,movements:[{...m,sku:'ABC',at:'2026-02-30T12:00:00.000Z'}]})),/movimiento inválido/);
});

test('ordena la reposición por déficit, distingue el umbral y no altera el inventario',()=>{
 const products=[
  {sku:'B',stock:1,minimum:4},
  {sku:'E',stock:8,minimum:1},
  {sku:'A',stock:1,minimum:4},
  {sku:'C',stock:0,minimum:5},
  {sku:'D',stock:7,minimum:7},
 ].map(product=>Object.freeze({name:'Ejemplo',location:'Bodega',...product}));
 const {rows,atThreshold,total}=replenishmentPlan(Object.freeze(products));
 assert.deepEqual(rows.map(r=>[r.sku,r.missing]),[['C',5],['A',3],['B',3]]);
 assert.equal(atThreshold,1);
 assert.equal(total,11n);
 assert.deepEqual(replenishmentPlan([]),{rows:[],atThreshold:0,total:0n});
});

test('suma déficits grandes sin perder precisión',()=>{
 const minimum=Number.MAX_SAFE_INTEGER;
 const products=['A','B'].map(sku=>({sku,stock:0,minimum}));
 assert.equal(replenishmentPlan(products).total,18014398509481982n);
});
