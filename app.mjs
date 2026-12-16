import {blank,addProduct,move,low,filterProducts,demo,restore,persist} from './inventario.mjs';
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
