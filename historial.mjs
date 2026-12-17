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
function csvCell(value){
 let s=String(value);
 if(/^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
export function historyCsv(rows,products){
 const names=new Map(products.map(p=>[p.sku,p.name]));
 const tuples=rows.map(m=>[new Date(m.at).toISOString(),m.sku,names.get(m.sku)??'',m.type,m.quantity]);
 return '\ufeff'+[['Fecha UTC','Código','Producto','Tipo','Cantidad'],...tuples].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
