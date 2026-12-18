import {historyReport,historyCsv,historyByProduct,historyByProductCsv} from './historial.mjs';
import {blank,addProduct,move,low,filterProducts,demo,restore,persist,backupLimit,decodeBackup,encodeBackup,saveProductEdit,replenishmentPlan,replenishmentCsv,stockByLocation,sortStock,stockCsv} from './inventario.mjs';
const e=id=>document.getElementById(id),storageKey='estante-vivo-v1';
let state=blank(),loadedRaw;try{const raw=localStorage.getItem(storageKey);state=restore({getItem:()=>raw});loadedRaw=raw;}catch{e('storageerror').textContent='No se pudo leer el inventario guardado.';}
function el(tag,content,cls){const n=document.createElement(tag);n.textContent=content;if(cls)n.className=cls;return n;}
const historyPageSize=12;
let historyLimit=historyPageSize, historyProductLimit=historyPageSize;
const units=new Intl.NumberFormat('es-CO');
function report(){
 const from=e('history-from'),to=e('history-to');
 if(from.validity.badInput||to.validity.badInput)return {rows:[],entries:0n,exits:0n,invalidRange:true};
 return historyReport(state.movements,e('history-sku').value,e('history-type').value,{from:from.value,to:to.value});
}
function renderHistoryProducts(rows,invalidRange){
 const download=e('history-products-download');
 download.disabled=!rows.length;
 if(!e('history-products').open)return;
 const groups=historyByProduct(rows,state.products);
 const preview=groups.slice(0,historyProductLimit);
 e('history-products-more').hidden=preview.length>=groups.length;
 e('history-products-region').hidden=!preview.length;
 e('history-products-count').textContent=invalidRange
  ?'Corrige las fechas para ver el resumen.'
  :!groups.length?'No hay productos con movimientos para estos filtros.'
   :groups.length>preview.length?`Mostrando ${preview.length} de ${groups.length} productos; el CSV incluye todos.`
    :`${groups.length} ${groups.length===1?'producto':'productos'} con movimientos.`;
 e('history-product-rows').replaceChildren(...preview.map(g=>{
  const row=el('tr','');
  const name=el('th',g.name?`${g.name} · ${g.sku}`:g.sku);
  name.scope='row';row.append(name);
  for(const value of [g.count,g.entries,g.exits,g.net])row.append(el('td',units.format(value)));
  return row;
 }));
}
function renderHistory(){
 const {rows,entries,exits,invalidRange}=report();
 for(const id of ['history-from','history-to'])e(id).setAttribute('aria-invalid',String(!!invalidRange));
 e('history-error').textContent=invalidRange?'Usa fechas válidas y una fecha inicial igual o anterior a la final.':'';
 const products=new Map(state.products.map(p=>[p.sku,p.name]));
 const visible=rows.slice(0,historyLimit);
 e('history').replaceChildren(...visible.map(m=>el('li',`${m.type==='entrada'?'Entrada':'Salida'} · ${m.quantity} u. · ${products.has(m.sku)?products.get(m.sku)+' · ':''}${m.sku} · ${new Date(m.at).toLocaleString('es-CO')}`)));
 e('history-summary').textContent=invalidRange?'':`${rows.length} ${rows.length===1?'movimiento':'movimientos'} · ${units.format(entries)} u. de entrada · ${units.format(exits)} u. de salida`;
 e('nomovement').hidden=!!rows.length||!!invalidRange;
 e('nomovement').textContent=state.movements.length?'No hay movimientos con estos filtros.':'No hay movimientos registrados.';
 e('history-more').hidden=visible.length>=rows.length;
 e('history-download').disabled=!rows.length;
 renderHistoryProducts(rows,invalidRange);
 e('history-page').textContent=visible.length<rows.length?`Mostrando ${visible.length} de ${rows.length}`:'';
}
let replenishmentProducts,replenishmentRows=[];
function renderReplenishment(){
 if(replenishmentProducts===state.products)return;
 replenishmentProducts=state.products;
 const {rows,atThreshold,total}=replenishmentPlan(state.products);
 replenishmentRows=rows;
 e('replenishment-download').disabled=!rows.length;
 const shortage=rows.length===0?'No faltan unidades para alcanzar los mínimos.':`${rows.length} ${rows.length===1?'referencia':'referencias'} · ${units.format(total)} u. por reponer.`;
 e('replenishment-summary').textContent=state.products.length
  ?[shortage,atThreshold?`${atThreshold} ${atThreshold===1?'referencia está':'referencias están'} justo en el umbral (la alerta sigue activa).`:''].filter(Boolean).join(' ')
  :'Registra un producto o carga el ejemplo para calcular la reposición.';
 const items=document.createDocumentFragment();
 for(const p of rows)items.append(el('li',`${p.name} · ${p.sku} · ${p.location} · Faltan ${units.format(p.missing)} u. (${units.format(p.stock)} de ${units.format(p.minimum)}).`));
 e('replenishment-rows').replaceChildren(items);
}
let locationProducts;
function renderLocations(){
 if(locationProducts===state.products)return;
 locationProducts=state.products;
 const rows=stockByLocation(state.products),select=e('stock-location'),previous=select.value;
 select.replaceChildren(new Option('Todas las ubicaciones',''));
 for(const row of rows)if(row.location)select.append(new Option(row.location,row.location));
 if(rows.some(row=>row.location===previous))select.value=previous;
 select.disabled=select.options.length===1;
 e('location-summary').textContent=rows.length
  ?`${rows.length} ${rows.length===1?'ubicación registrada':'ubicaciones registradas'}.`
  :'Aún no hay ubicaciones. Registra un producto o carga el ejemplo.';
 const items=document.createDocumentFragment();
 for(const row of rows){
  const li=el('li','');
  li.append(el('strong',row.location),document.createTextNode(
   ` · ${row.references} ${row.references===1?'referencia':'referencias'} · ${units.format(row.units)} u. · ${row.lowReferences} por reponer`));
  items.append(li);
 }
 e('location-rows').replaceChildren(items);
}
const visibleStock=()=>sortStock(filterProducts(state.products,{
 query:e('search').value,onlyLow:e('only').checked,location:e('stock-location').value
}),e('stock-order').value);
function updateStockSort(){
 const order=e('stock-order').value,name=e('stock-name-heading'),stock=e('stock-quantity-heading');
 name.removeAttribute('aria-sort');stock.removeAttribute('aria-sort');
 if(order==='name')name.setAttribute('aria-sort','ascending');
 if(order==='stock-up'||order==='stock-down')stock.setAttribute('aria-sort',order==='stock-up'?'ascending':'descending');
}
function renderStock(){
 const rows=visibleStock();
 updateStockSort();
 e('stock-download').disabled=!rows.length;
 const count=`Mostrando ${rows.length} de ${state.products.length} referencias.`;
 if(e('stock-count').textContent!==count)e('stock-count').textContent=count;
 e('empty').hidden=!!rows.length;e('empty').textContent=state.products.length?'No hay productos con estos filtros.':'Registra un producto o carga el ejemplo.';e('stocktable').hidden=!rows.length;
 e('products').replaceChildren(...rows.map(p=>{const tr=el('tr',''),name=el('th',p.name),badge=el('span',low(p)?'Por reponer':'Suficiente',low(p)?'badge warn':'badge'),td=el('td','');name.scope='row';name.append(el('small',p.sku));td.append(badge);const action=el('td',''),edit=el('button','Editar','outline row-edit');edit.type='button';edit.dataset.editSku=p.sku;edit.setAttribute('aria-label','Editar producto '+p.sku);edit.addEventListener('click',()=>openEditor(p));action.append(edit);tr.append(name,el('td',p.location),el('td',`${p.stock} / mín. ${p.minimum}`),td,action);return tr;}));
}
function render(){
 renderLocations();
 renderStock();
 e('total').textContent=state.products.length;e('lows').textContent=state.products.filter(low).length;e('moves').textContent=state.movements.length;
 const current=e('pick').value;e('pick').replaceChildren(new Option('Selecciona un producto',''),...state.products.map(p=>new Option(`${p.sku} · ${p.name}`,p.sku)));if(state.products.some(p=>p.sku===current))e('pick').value=current;
 e('demo').hidden=!!state.products.length;e('movebtn').disabled=!state.products.length;
 const select=e('history-sku'),sku=select.value;
 const options=new Map(state.products.map(p=>[p.sku,`${p.sku} · ${p.name}`]));
 for(const m of state.movements)if(!options.has(m.sku))options.set(m.sku,m.sku);
 select.replaceChildren(new Option('Todos los productos',''),...Array.from(options,([value,label])=>new Option(label,value)));
 if(options.has(sku))select.value=sku;
 else if(sku)historyLimit=historyProductLimit=historyPageSize;
 renderHistory();
 renderReplenishment();
}
function adopt(next,message){state=next;loadedRaw=JSON.stringify(next);render();e('notice').textContent=message;}
function commit(next,message){persist(localStorage,next);adopt(next,message);}
function submit(id,error,fn,message){e(id).addEventListener('submit',event=>{event.preventDefault();e(error).textContent='';try{commit(fn(state,Object.fromEntries(new FormData(event.currentTarget))),message);if(id==='product')event.currentTarget.reset();else event.currentTarget.elements.quantity.value='';}catch(err){e(error).textContent=err instanceof DOMException?'No se pudo guardar en este navegador.':err.message;}});}
submit('product','producterror',addProduct,'Producto guardado.');submit('movement','moveerror',move,'Movimiento registrado.');
e('search').addEventListener('input',renderStock);e('only').addEventListener('change',renderStock);e('stock-location').addEventListener('change',renderStock);e('stock-order').addEventListener('change',renderStock);e('demo').addEventListener('click',()=>{if(!state.products.length)try{commit(demo(),'Ejemplo cargado.');e('stock').focus();}catch{e('storageerror').textContent='No se pudo guardar el ejemplo.';}});render();

function resetHistoryPage(){historyLimit=historyProductLimit=historyPageSize;renderHistory();}
for(const id of ['history-sku','history-type'])e(id).addEventListener('change',resetHistoryPage);
for(const id of ['history-from','history-to'])e(id).addEventListener('input',resetHistoryPage);
e('history-more').addEventListener('click',()=>{
 const firstNew=historyLimit;historyLimit+=historyPageSize;renderHistory();
 const row=e('history').children[firstNew];if(row){row.tabIndex=-1;row.focus();}
});
function downloadCsv(data,name){
 const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));
 const link=el('a','');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
e('stock-download').addEventListener('click',()=>{
 const rows=visibleStock();if(!rows.length)return;
 downloadCsv(stockCsv(rows),'estante-vivo-inventario.csv');
 e('notice').textContent='Inventario filtrado preparado para descargar.';
});
e('replenishment-download').addEventListener('click',()=>{
 if(!replenishmentRows.length)return;
 downloadCsv(replenishmentCsv(replenishmentRows),'estante-vivo-reposicion.csv');
 e('notice').textContent='Plan de reposición preparado para descargar.';
});
e('history-download').addEventListener('click',()=>{
 const {rows}=report();if(!rows.length)return;
 downloadCsv(historyCsv(rows,state.products),'estante-vivo-movimientos.csv');
 e('notice').textContent='Historial filtrado preparado para descargar.';
});

e('history-products').addEventListener('toggle',()=>{
 if(e('history-products').open){
  const {rows,invalidRange}=report();renderHistoryProducts(rows,invalidRange);
 }
});
e('history-products-more').addEventListener('click',()=>{
 const firstNew=historyProductLimit;historyProductLimit+=historyPageSize;
 const {rows,invalidRange}=report();renderHistoryProducts(rows,invalidRange);
 const cell=e('history-product-rows').rows[firstNew]?.cells[0];
 if(cell){cell.tabIndex=-1;cell.focus();}
});
e('history-products-download').addEventListener('click',()=>{
 const {rows}=report();if(!rows.length)return;
 downloadCsv(historyByProductCsv(historyByProduct(rows,state.products)),'estante-vivo-movimientos-por-producto.csv');
 e('notice').textContent='Resumen por producto preparado para descargar.';
});

let pendingRestore=null, restoreAttempt=0;
const dialog=e('restore-dialog'), fileInput=e('restore-file');
function clearBackupMessages(){e('backup-status').textContent='';e('backup-error').textContent='';}
e('download-backup').addEventListener('click',()=>{
 clearBackupMessages();
 try{
  const url=URL.createObjectURL(new Blob([encodeBackup(state)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='estante-vivo-copia.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  e('backup-status').textContent='Copia JSON preparada para descargar.';
 }catch(err){e('backup-error').textContent=err.message;}
});
fileInput.addEventListener('change',async()=>{
 const attempt=++restoreAttempt,file=fileInput.files[0];fileInput.value='';clearBackupMessages();
 if(!file)return;
 try{
  if(file.size>backupLimit)throw Error('La copia supera el límite de 2 MB.');
  const next=decodeBackup(await file.text());
  if(attempt!==restoreAttempt)return;
  pendingRestore={next,original:localStorage.getItem(storageKey)};
  e('restore-summary').textContent=`Se reemplazarán ${state.products.length} productos y ${state.movements.length} movimientos por ${next.products.length} productos y ${next.movements.length} movimientos de la copia.`;
  dialog.showModal();
 }catch(err){if(attempt===restoreAttempt)e('backup-error').textContent=err.message;}
});
e('cancel-restore').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{pendingRestore=null;fileInput.focus();});
e('confirm-restore').addEventListener('click',()=>{
 if(!pendingRestore)return;
 try{
  if(localStorage.getItem(storageKey)!==pendingRestore.original)throw Error('El inventario cambió en otra pestaña. Vuelve a abrir la copia para revisar los datos.');
  commit(pendingRestore.next,'Inventario restaurado.');
  e('backup-status').textContent='Copia restaurada.';
 }catch(err){e('backup-error').textContent=err instanceof DOMException?'No se pudo guardar la copia en este navegador.':err.message;}
 finally{dialog.close();}
});

const editDialog=e('edit-dialog'),editForm=e('edit-form');
let editSession=null;
function openEditor(product){
 editSession={sku:product.sku,raw:loadedRaw};
 e('edit-context').textContent=`Código ${product.sku} · El stock y los movimientos no cambian.`;
 for(const key of ['name','location','minimum'])editForm.elements[key].value=product[key];
 e('edit-error').textContent='';editDialog.showModal();editForm.elements.name.focus();
}
e('edit-cancel').addEventListener('click',()=>editDialog.close());
editDialog.addEventListener('close',()=>{
 const sku=editSession?.sku;editSession=null;
 const rowButton=Array.from(e('products').querySelectorAll('[data-edit-sku]')).find(button=>button.dataset.editSku===sku);
 (rowButton??e('search')).focus();
});
editForm.addEventListener('submit',event=>{
 event.preventDefault();if(!editSession)return;
 try{
  const fields=Object.fromEntries(new FormData(editForm));
  const next=saveProductEdit(localStorage,editSession.raw,editSession.sku,fields,storageKey);
  adopt(next,'Datos del producto actualizados.');editDialog.close();
 }catch(err){e('edit-error').textContent=err instanceof DOMException?'No se pudieron guardar los cambios.':err.message;}
});
