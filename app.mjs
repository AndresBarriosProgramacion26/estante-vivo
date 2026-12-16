import {blank,addProduct,move,low,filterProducts,demo,restore,persist,backupLimit,decodeBackup,encodeBackup} from './inventario.mjs';
const e=id=>document.getElementById(id);let state=blank();try{state=restore(localStorage)}catch{e('storageerror').textContent='No se pudo leer el inventario guardado.';}
function el(tag,content,cls){const n=document.createElement(tag);n.textContent=content;if(cls)n.className=cls;return n;}
function render(){
 const rows=filterProducts(state.products,{query:e('search').value,onlyLow:e('only').checked});
 e('total').textContent=state.products.length;e('lows').textContent=state.products.filter(low).length;e('moves').textContent=state.movements.length;
 e('empty').hidden=!!rows.length;e('empty').textContent=state.products.length?'No hay productos con estos filtros.':'Registra un producto o carga el ejemplo.';e('stocktable').hidden=!rows.length;
 e('products').replaceChildren(...rows.map(p=>{const tr=el('tr',''),name=el('th',p.name),badge=el('span',low(p)?'Por reponer':'Suficiente',low(p)?'badge warn':'badge'),td=el('td','');name.scope='row';name.append(el('small',p.sku));td.append(badge);tr.append(name,el('td',p.location),el('td',`${p.stock} / mín. ${p.minimum}`),td);return tr;}));
 const current=e('pick').value;e('pick').replaceChildren(new Option('Selecciona un producto',''),...state.products.map(p=>new Option(`${p.sku} · ${p.name}`,p.sku)));if(state.products.some(p=>p.sku===current))e('pick').value=current;
 e('demo').hidden=!!state.products.length;e('movebtn').disabled=!state.products.length;e('nomovement').hidden=!!state.movements.length;
 e('history').replaceChildren(...state.movements.slice(0,12).map(m=>el('li',`${m.type==='entrada'?'Entrada':'Salida'} · ${m.quantity} u. · ${m.sku} · ${new Date(m.at).toLocaleString('es-CO')}`)));
}
function commit(next,message){persist(localStorage,next);state=next;render();e('notice').textContent=message;}
function submit(id,error,fn,message){e(id).addEventListener('submit',event=>{event.preventDefault();e(error).textContent='';try{commit(fn(state,Object.fromEntries(new FormData(event.currentTarget))),message);if(id==='product')event.currentTarget.reset();else event.currentTarget.elements.quantity.value='';}catch(err){e(error).textContent=err instanceof DOMException?'No se pudo guardar en este navegador.':err.message;}});}
submit('product','producterror',addProduct,'Producto guardado.');submit('movement','moveerror',move,'Movimiento registrado.');
e('search').addEventListener('input',render);e('only').addEventListener('change',render);e('demo').addEventListener('click',()=>{if(!state.products.length)try{commit(demo(),'Ejemplo cargado.');e('stock').focus();}catch{e('storageerror').textContent='No se pudo guardar el ejemplo.';}});render();

let pendingRestore=null, restoreAttempt=0;
const dialog=e('restore-dialog'), fileInput=e('restore-file'), storageKey='estante-vivo-v1';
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
