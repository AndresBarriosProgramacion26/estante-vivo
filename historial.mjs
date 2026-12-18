import {csvTable} from './csv.mjs';
function localDay(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const date=new Date(value+'T00:00:00');
 if(!Number.isFinite(+date)||date.getMonth()+1!==Number(value.slice(5,7))||date.getDate()!==Number(value.slice(8)))return null;
 return date;
}
export function historyReport(movements,sku='',type='',{from='',to=''}={}){
 const start=from?localDay(from):null,end=to?localDay(to):null;
 if((from&&!start)||(to&&!end)||(start&&end&&+start>+end))
  return {rows:[],entries:0n,exits:0n,invalidRange:true};
 const lower=start?+start:-Infinity;
 // Move to the next local midnight, including days with a daylight-saving transition.
 const upper=end?end.setDate(end.getDate()+1):Infinity;
 const rows=movements.filter(m=>{
  if((sku&&m.sku!==sku)||(type&&m.type!==type))return false;
  if(!start&&!end)return true;
  const timestamp=Date.parse(m.at);
  return timestamp>=lower&&timestamp<upper;
 });
 let entries=0n,exits=0n;
 for(const m of rows)if(m.type==='entrada')entries+=BigInt(m.quantity);else exits+=BigInt(m.quantity);
 return {rows,entries,exits};
}
export function historyCsv(rows,products){
 const names=new Map(products.map(p=>[p.sku,p.name]));
 const tuples=rows.map(m=>[new Date(m.at).toISOString(),m.sku,names.get(m.sku)??'',m.type,m.quantity]);
 return csvTable(['Fecha UTC','Código','Producto','Tipo','Cantidad'],tuples);
}

export function historyByProduct(rows,products){
 const names=new Map(products.map(p=>[p.sku,p.name]));
 const groups=new Map();
 for(const {sku,type,quantity} of rows){
  if(!groups.has(sku))groups.set(sku,{sku,name:names.get(sku)??'',count:0,entries:0n,exits:0n,net:0n});
  const group=groups.get(sku),amount=BigInt(quantity);
  group.count++;
  if(type==='entrada'){group.entries+=amount;group.net+=amount;}
  else{group.exits+=amount;group.net-=amount;}
 }
 const sort=new Intl.Collator('es-CO',{numeric:true});
 return [...groups.values()].sort((a,b)=>b.count-a.count||sort.compare(a.sku,b.sku));
}
export function historyByProductCsv(groups){
 return csvTable(['Código','Producto','Movimientos','Entradas','Salidas','Neto'],groups.map(p=>[p.sku,p.name,p.count,p.entries,p.exits,p.net]));
}
