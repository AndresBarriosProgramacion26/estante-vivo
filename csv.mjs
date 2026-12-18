function csvCell(value){
 // BigInt is an exact integer, not user text or a spreadsheet expression.
 if(typeof value==='bigint')return '"'+value+'"';
 let s=String(value);
 if(/^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
export function csvTable(header,rows){
 return '\ufeff'+[header,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
