import {csvTable} from './csv.mjs';
export const blank=()=>({products:[],movements:[]});
const MAX=Number.MAX_SAFE_INTEGER;
function count(v,min=0){const s=String(v??'').trim(),n=Number(s);if(!/^\d+$/.test(s)||!Number.isSafeInteger(n)||n<min)throw Error('Ingresa una cantidad entera válida.');return n;}
export function addProduct(state,{sku,name,location,minimum,initial}){
 sku=String(sku??'').trim().toUpperCase();name=String(name??'').trim();location=String(location??'').trim();
 if(!sku||!name||!location||sku.length>24||name.length>70||location.length>32)throw Error('Revisa código, nombre y ubicación.');
 if(state.products.some(p=>p.sku===sku))throw Error('Ya existe un producto con ese código.');
 const product={sku,name,location,minimum:count(minimum),stock:count(initial)};
 return {...state,products:[...state.products,product]};
}
export function move(state,{sku,type,quantity},at=new Date().toISOString()){
 const p=state.products.find(x=>x.sku===sku);if(!p)throw Error('Elige un producto.');
 if(!['entrada','salida'].includes(type))throw Error('Elige entrada o salida.');
 const q=count(quantity,1),stock=p.stock+q*(type==='entrada'?1:-1);
 if(stock<0)throw Error(`Solo hay ${p.stock} unidades disponibles.`);
 if(stock>MAX)throw Error('Se supera el máximo de existencias.');
 return {products:state.products.map(x=>x.sku===sku?{...x,stock}:x),movements:[{sku,type,quantity:q,at},...state.movements]};
}
export const low=p=>p.stock<=p.minimum;
export function filterProducts(products,{query='',onlyLow=false,location=''}={}){
 const q=query.trim().toLocaleLowerCase('es'),selected=location.normalize('NFC');
 return products.filter(p=>(!selected||p.location.normalize('NFC')===selected)&&
  (!onlyLow||low(p))&&[p.sku,p.name,p.location].some(s=>s.toLocaleLowerCase('es').includes(q)));
}
const productName=new Intl.Collator('es-CO',{sensitivity:'base',numeric:true});
export function sortStock(rows,order){
 const compare=order==='name'?(a,b)=>productName.compare(a.name,b.name)
  :order==='stock-up'?(a,b)=>a.stock-b.stock
  :order==='stock-down'?(a,b)=>b.stock-a.stock:null;
 return compare?[...rows].sort(compare):rows;
}
export function stockCsv(rows){
 return csvTable(['Código','Producto','Ubicación','Stock','Mínimo','Estado'],
  rows.map(p=>[p.sku,p.name,p.location,p.stock,p.minimum,low(p)?'Por reponer':'Suficiente']));
}
export function demo(){return [['CAJ-01','Caja kraft mediana','A · 01',5,24],['CIN-02','Cinta de papel','A · 02',6,4],['ETQ-03','Etiqueta blanca','B · 01',10,10],['SOB-04','Sobre acolchado','B · 02',4,0]].reduce((s,[sku,name,location,minimum,initial])=>addProduct(s,{sku,name,location,minimum,initial}),blank());}
export function restore(storage,key='estante-vivo-v1'){const raw=storage.getItem(key);if(raw===null)return blank();const v=JSON.parse(raw);
 if(!Array.isArray(v?.products)||!Array.isArray(v?.movements)||!v.products.every(p=>p&&['sku','name','location'].every(k=>typeof p[k]==='string')&&['stock','minimum'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0))||!v.movements.every(m=>m&&typeof m.sku==='string'&&['entrada','salida'].includes(m.type)&&Number.isSafeInteger(m.quantity)&&m.quantity>0&&Number.isFinite(Date.parse(m.at))))throw Error('No se pudo leer el inventario local.');return v;}
export function persist(storage,state,key='estante-vivo-v1'){storage.setItem(key,JSON.stringify(state));}

// The portable file has its own version; the localStorage record stays v1.
export const backupLimit=2_000_000;
const backupFormat='estante-vivo';
const exact=(value,keys)=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const field=(v,max)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max;
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
export function decodeBackup(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>backupLimit)throw Error('La copia supera el límite de 2 MB.');
 let b;
 try{b=JSON.parse(text);}catch{throw Error('El archivo no es JSON válido.');}
 const state=b?.inventory;
 if(!exact(b,['format','version','inventory'])||b.format!==backupFormat||b.version!==1||!exact(state,['products','movements'])||!Array.isArray(state.products)||!Array.isArray(state.movements))throw Error('El archivo no es una copia compatible de Estante Vivo (versión 1).');
 const sku=new Set();
 for(const p of state.products){
  if(!exact(p,['sku','name','location','minimum','stock'])||!field(p.sku,24)||p.sku!==p.sku.toUpperCase()||sku.has(p.sku)||!field(p.name,70)||!field(p.location,32)||!integer(p.minimum)||!integer(p.stock))throw Error('La copia contiene un producto inválido o un código duplicado.');
  sku.add(p.sku);
 }
 for(const m of state.movements){
  const time=typeof m?.at==='string'&&Date.parse(m.at);
  if(!exact(m,['sku','type','quantity','at'])||!sku.has(m.sku)||!['entrada','salida'].includes(m.type)||!integer(m.quantity,1)||!Number.isFinite(time)||new Date(time).toISOString()!==m.at)throw Error('La copia contiene un movimiento inválido o sin producto.');
 }
 return state;
}
export function encodeBackup(state){
 const text=JSON.stringify({format:backupFormat,version:1,inventory:state});
 decodeBackup(text);
 return text;
}

export function editProduct(state,sku,{name,location,minimum}){
 const index=state.products.findIndex(product=>product.sku===sku);
 if(index===-1)throw Error('Ese producto ya no está en el inventario.');
 name=String(name??'').trim();location=String(location??'').trim();
 if(!name||!location||name.length>70||location.length>32)throw Error('Revisa nombre y ubicación.');
 const updated={...state.products[index],name,location,minimum:count(minimum)};
 return {...state,products:state.products.map((product,i)=>i===index?updated:product)};
}

// Refuse a stale edit rather than overwriting another tab's saved movements.
export function saveProductEdit(storage,expected,sku,fields,key='estante-vivo-v1'){
 const raw=storage.getItem(key);
 if(raw!==expected)throw Error('El inventario cambió en otra pestaña. Recarga la página antes de editar.');
 const current=restore({getItem:()=>raw},key),next=editProduct(current,sku,fields);
 persist(storage,next,key);
 return next;
}

// A threshold alert is inclusive; a purchase deficit is strictly below it.
export function replenishmentPlan(products){
 const rows=[];
 let atThreshold=0,total=0n;
 for(const {sku,name,location,stock,minimum} of products){
  if(stock===minimum){atThreshold++;continue;}
  if(stock>minimum)continue;
  const missing=minimum-stock;
  rows.push({sku,name,location,stock,minimum,missing});
  total+=BigInt(missing);
 }
 rows.sort((a,b)=>b.missing-a.missing||(a.sku<b.sku?-1:a.sku>b.sku?1:0));
 return {rows,atThreshold,total};
}

// The CSV uses the same ordered deficits the user sees in the plan.
export function replenishmentCsv(rows){
 const tuples=rows.map(({sku,name,location,stock,minimum,missing})=>[sku,name,location,stock,minimum,missing]);
 return csvTable(['Código','Producto','Ubicación','Stock','Mínimo','Faltan'],tuples);
}

// Group the full inventory, keeping totals exact beyond Number.MAX_SAFE_INTEGER.
export function stockByLocation(products){
 const groups=new Map(),order=new Intl.Collator('es-CO',{numeric:true});
 for(const product of products){
  const location=product.location.normalize('NFC');
  if(!groups.has(location))groups.set(location,{location,references:0,units:0n,lowReferences:0});
  const row=groups.get(location);
  row.references++;
  row.units+=BigInt(product.stock);
  if(low(product))row.lowReferences++;
 }
 return [...groups.values()].sort((a,b)=>order.compare(a.location,b.location));
}
