export function historyReport(movements,sku='',type=''){
 const rows=movements.filter(m=>(!sku||m.sku===sku)&&(!type||m.type===type));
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
