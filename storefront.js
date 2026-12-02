(() => {
 'use strict';
 const $ = (s,root=document)=>root.querySelector(s);
 const esc = v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money = v=>new Intl.NumberFormat('ru-RU').format(v)+' ₽';
 const image = file => './assets/images/' + file;
 const storageKey='dom-lepestkov-cart-v1';
 const c = CATALOG;
 let cart=[], category=c.categories[0], toastTimer, lastFocus, modalView='';
 const quantities=Object.fromEntries(c.flowers.map(f=>[f.id,0]));
 let pack=c.packaging[0].id, card=c.cards[0].id;
 function readCart(){try{const data=JSON.parse(localStorage.getItem(storageKey)||'[]');if(!Array.isArray(data))return;cart=data.slice(0,100).flatMap(row=>{if(!row||!Number.isInteger(row.qty)||row.qty<1||row.qty>99)return [];if(row.productId){const p=c.products.find(p=>p.id===row.productId);return p?[{...p,key:p.id,productId:p.id,qty:row.qty}]:[];}if(row.custom){const q={};for(const f of c.flowers)q[f.id]=Number.isInteger(row.custom.quantities?.[f.id])?Math.max(0,Math.min(99,row.custom.quantities[f.id])):0;const p=c.packaging.find(p=>p.id===row.custom.pack),a=c.cards.find(a=>a.id===row.custom.card);if(!p||!a||!Object.values(q).some(Boolean))return [];return [{...makeCustom(q,p.id,a.id),qty:row.qty}];}return [];});}catch{cart=[];}}
 function save(){try{localStorage.setItem(storageKey,JSON.stringify(cart.map(r=>r.productId?{productId:r.productId,qty:r.qty}:{custom:r.custom,qty:r.qty})));}catch{toast('Корзина доступна до закрытия страницы: сохранение браузера недоступно.');}updateCount();syncProductControls();}
 function subtotal(){return cart.reduce((sum,p)=>sum+p.price*p.qty,0);}
 function updateCount(){$('#cart-count').textContent=cart.reduce((s,p)=>s+p.qty,0);}
 function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3000);}
 function photo(p,attrs=''){return `<img src="${esc(image(p.image))}" alt="${esc(p.composition||p.name)}" ${attrs}>`;}
 function qtyControl(id,value,scope,label=id){return `<div class="qty"><button type="button" data-qty="${esc(id)}" data-delta="-1" data-scope="${scope}" aria-label="Уменьшить количество: ${esc(label)}" ${value<=0?'disabled':''}>−</button><output aria-label="Количество">${value}</output><button type="button" data-qty="${esc(id)}" data-delta="1" data-scope="${scope}" aria-label="Увеличить количество: ${esc(label)}" ${value>=99?'disabled':''}>+</button></div>`;}

 function productControl(p,full=false){
  const count=cart.find(row=>row.productId===p.id)?.qty||0;
  return count?qtyControl(p.id,count,'product',p.name):`<button class="${full?'button full':'add-product'}" data-add="${p.id}" aria-label="В корзину: ${esc(p.name)}">В корзину <span aria-hidden="true">+</span></button>`;
 }
 function syncProductControls(){
  const active=document.activeElement;
  document.querySelectorAll('[data-product-control]').forEach(slot=>{
   const p=c.products.find(item=>item.id===slot.dataset.productControl);
   if(!p)return;
   const focused=slot.contains(active),delta=active?.dataset.delta;
   slot.innerHTML=productControl(p,slot.dataset.full==='true');
   if(focused){
    const target=delta?slot.querySelector(`[data-delta="${delta}"]:not(:disabled)`):null;
    (target||slot.querySelector('button:not(:disabled)'))?.focus();
   }
  });
 }

 function open(title,body,view){if(!$('#modal').open)lastFocus=document.activeElement;$('#modal-title').textContent=title;$('#modal-body').innerHTML=body;modalView=view;$('#modal').dataset.view=view;if(!$('#modal').open)$('#modal').showModal();$('#modal').scrollTop=0;$('#close-modal').focus();}
 function close(){$('#modal').close();}
 $('#close-modal').onclick=close;
 $('#modal').addEventListener('close',()=>{modalView='';lastFocus?.focus();});
 $('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=$('#modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
 function renderProducts(){syncPriceFilter();let rows=c.products.filter(p=>(p.inCatalog!==false)&&(category==='Все'||p.category===category)&&(p.price<=Number($('#price-max').value)));const sort=$('#sort').value;if(sort!=='default')rows=[...rows].sort((a,b)=>sort==='asc'?a.price-b.price:b.price-a.price);$('#products').innerHTML=rows.length ? rows.map(p=>`<article class="product"><button class="product-image" data-detail="${p.id}" aria-label="Подробнее: ${esc(p.name)}">${photo(p,'loading="lazy" width="500" height="575"')}${p.tag?`<span class="tag">${esc(p.tag)}</span>`:''}</button><button class="product-name" data-detail="${p.id}">${esc(p.name)}</button><p class="composition">${esc(p.composition)}</p><div class="product-bottom"><strong class="price">${money(p.price)}</strong><div class="product-control" data-product-control="${p.id}">${productControl(p)}</div></div></article>`).join('') : '<div class="catalog-empty"><p>По выбранной категории и цене ничего не найдено.</p><button type="button" class="button secondary" id="reset-filters">Сбросить фильтры</button></div>';}
 $('#filters').innerHTML=c.categories.map((cat,i)=>`<button type="button" data-category="${esc(cat)}" aria-pressed="${i===0}">${esc(cat)}</button>`).join('');
 $('#filters').onclick=e=>{const b=e.target.closest('[data-category]');if(!b)return;category=b.dataset.category;$('#filters').querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));renderProducts();};
 $('#sort').onchange=renderProducts;

 function syncPriceFilter(reset=false){
  const slider=$('#price-max');
  const prices=c.products.filter(p=>p.inCatalog!==false).map(p=>Number(p.price)).filter(price=>Number.isFinite(price)&&price>=0);
  const wasAtMax=Number(slider.value)===Number(slider.max);
  const selected=Number(slider.value);
  const min=prices.length?prices.reduce((a,b)=>Math.min(a,b)):0;
  const max=prices.length?prices.reduce((a,b)=>Math.max(a,b)):0;
  slider.min=min;slider.max=max;
  slider.value=reset||wasAtMax?max:Math.max(min,Math.min(max,selected));
  slider.disabled=min===max;
  slider.setAttribute('aria-valuetext',money(Number(slider.value)));
  $('#price-range-value').textContent=prices.length?'до '+money(Number(slider.value)):'Нет букетов';
  $('#price-min-label').textContent=prices.length?money(min):'';
  $('#price-max-label').textContent=prices.length?money(max):'';
 }
 $('#price-max').addEventListener('input',()=>renderProducts());
 $('#products').addEventListener('click',event=>{
  if(!event.target.closest('#reset-filters'))return;
  syncPriceFilter(true);$('#sort').value='default';
  category=c.categories[0];
  $('#filters').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0)));
  renderProducts();
 });
 function addProduct(id){const p=c.products.find(p=>p.id===id);const row=cart.find(r=>r.key===id);if(row){if(row.qty>=99)return toast('Максимум 99 букетов одной позиции.');row.qty++;}else cart.push({...p,key:p.id,productId:p.id,qty:1});save();toast('«'+p.name+'» - в корзине');}
 function detail(id){const p=c.products.find(p=>p.id===id);open(p.name,`${photo(p,'class="modal-image"')}<p>${esc(p.composition)}</p><p class="muted small">Точный состав и наличие уточняет флорист. Вазы и реквизит не включены.</p><div class="total"><span>Стоимость букета</span><strong>${money(p.price)}</strong></div><div class="product-control product-control-full" data-product-control="${p.id}" data-full="true">${productControl(p,true)}</div>`,'detail');}
 document.addEventListener('click',e=>{const add=e.target.closest('[data-add]');if(add)addProduct(add.dataset.add);const d=e.target.closest('[data-detail]');if(d)detail(d.dataset.detail);const q=e.target.closest('[data-qty]');if(q){const delta=Number(q.dataset.delta),id=q.dataset.qty;if(q.dataset.scope==='flower'){quantities[id]=Math.min(99,Math.max(0,quantities[id]+delta));updateFlowerQuantity(q.closest('.qty'),quantities[id]);renderBuilder();}else{const row=cart.find(r=>r.key===id);if(row){row.qty+=delta;if(row.qty<=0)cart=cart.filter(r=>r!==row);else row.qty=Math.min(99,row.qty);save();if(modalView==='cart')renderCart();const buttons=$('#modal-body').querySelectorAll('[data-qty]');[...buttons].find(b=>b.dataset.qty===id&&Number(b.dataset.delta)===delta)?.focus();}}}const remove=e.target.closest('[data-remove]');if(remove){cart=cart.filter(r=>r.key!==remove.dataset.remove);save();renderCart();}});
 function renderFlowers(){$('#flowers').innerHTML=c.flowers.map(f=>`<article class="flower">${photo(f,'loading="lazy" width="250" height="275"')}<h4>${esc(f.name)}</h4><p>${money(f.price)} / шт.</p>${qtyControl(f.id,quantities[f.id],'flower')}</article>`).join('');}
 function updateFlowerQuantity(control,value){
  $('output',control).textContent=value;
  $('[data-delta="-1"]',control).disabled=value<=0;
  $('[data-delta="1"]',control).disabled=value>=99;
 }
 function optionRows(rows){return rows.map(r=>`<option value="${r.id}">${esc(r.name)}${r.price?' · '+money(r.price):' · бесплатно'}</option>`).join('');}
 $('#packaging').innerHTML=optionRows(c.packaging);$('#greeting').innerHTML=optionRows(c.cards);
 $('#packaging').onchange=e=>{pack=e.target.value;renderBuilder();};$('#greeting').onchange=e=>{card=e.target.value;renderBuilder();};
 function makeCustom(q,packId,cardId){const selected=c.flowers.filter(f=>q[f.id]>0),p=c.packaging.find(p=>p.id===packId),a=c.cards.find(a=>a.id===cardId);const price=selected.reduce((s,f)=>s+f.price*q[f.id],0)+p.price+a.price;return {key:'custom-'+JSON.stringify([c.flowers.map(f=>q[f.id]||0),packId,cardId]),name:'Букет по вашему составу',price,composition:[...selected.map(f=>f.name+' × '+q[f.id]),p.name,a.name].join(', '),image:selected[0]?.image,custom:{quantities:{...q},pack:packId,card:cardId}};}
 function renderBuilder(){const selected=c.flowers.filter(f=>quantities[f.id]>0),p=c.packaging.find(p=>p.id===pack),a=c.cards.find(a=>a.id===card),custom=makeCustom(quantities,pack,card);$('#builder-lines').innerHTML=selected.length?`<ul>${selected.map(f=>`<li><span>${esc(f.name)} × ${quantities[f.id]}</span><span>${money(f.price*quantities[f.id])}</span></li>`).join('')}<li><span>${esc(p.name)}</span><span>${money(p.price)}</span></li>${a.price?`<li><span>${esc(a.name)}</span><span>${money(a.price)}</span></li>`:''}</ul>`:'<p class="muted small">Пока здесь чистый лист.<br>Добавьте цветы, которые нравятся.</p>';$('#builder-total').textContent=money(selected.length?custom.price:0);$('#add-custom').disabled=!selected.length;}
 $('#add-custom').onclick=()=>{if(!Object.values(quantities).some(Boolean))return;const custom=makeCustom(quantities,pack,card),existing=cart.find(r=>r.key===custom.key);if(existing){if(existing.qty>=99)return toast('Максимум 99 одинаковых букетов.');existing.qty++;}else cart.push({...custom,qty:1});save();toast('Ваш букет добавлен в корзину');};

 function renderCart() {
  if (!cart.length) {
   return open('Ваша корзина', '<div class="empty"><h3>Здесь пока нет цветов</h3><p>Выберите букет для себя или близкого человека.</p><button class="button" id="back-catalog">Перейти к букетам</button></div>', 'cart');
  }
  const items = cart.map(row => `
   <article class="cart-line">
    ${photo(row)}
    <div>
     <h3>${esc(row.name)}</h3>
     <p>${esc(row.composition)}</p>
     ${qtyControl(row.key, row.qty, 'cart', row.name)}
    </div>
    <div>
     ${money(row.price * row.qty)}
     <button class="remove" data-remove="${esc(row.key)}" aria-label="Удалить ${esc(row.name)}">Удалить</button>
    </div>
   </article>
  `).join('');
  open('Ваша корзина', `
   ${items}
   <div class="total"><span>Итого за букеты</span><strong>${money(subtotal())}</strong></div>
   <button class="button full" id="checkout">Перейти к оформлению</button>
  `, 'cart');
 }
 $('#open-cart').onclick=renderCart;
 document.addEventListener('click',e=>{if(e.target.closest('#checkout'))checkout();if(e.target.closest('#back-catalog')){close();location.hash='catalog';}if(e.target.closest('#back-cart'))renderCart();});
 function localDate(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}

 function checkout() {
  if (!cart.length) return renderCart();
  open('Оформление заказа', `
   <button class="remove" id="back-cart" type="button">Вернуться в корзину</button>
   <form id="order-form">
    <div class="form-grid">
     <label class="field">Имя<input name="name" autocomplete="given-name" required maxlength="80"></label>
     <label class="field">Телефон<input name="phone" type="tel" autocomplete="tel" required maxlength="30"></label>
     <label class="field span2">Адрес<input name="address" autocomplete="street-address" required maxlength="250" placeholder="Улица, дом"></label>
     <label class="field">Дата доставки<input name="date" type="date" required min="${localDate()}"></label>
     <label class="field checkout-comment">Комментарий<input name="comment" maxlength="1000" placeholder="По желанию"></label>
    </div>
    <div class="total"><span>Итого за букеты</span><strong id="checkout-total">${money(subtotal())}</strong></div>
    <button class="button full" type="submit">Проверить заказ</button>
   </form>
  `, 'checkout');
  const form = $('#order-form');
  form.addEventListener('input', event => {
   event.target.setCustomValidity('');
  });
  form.addEventListener('submit', submitOrder);
 }

 function submitOrder(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const { name, phone, address } = form.elements;
  const digits = phone.value.replace(/\D/g, '');
  name.setCustomValidity(name.value.trim() ? '' : 'Укажите имя.');
  phone.setCustomValidity(digits.length >= 10 && digits.length <= 15 ? '' : 'Введите телефон от 10 до 15 цифр.');
  address.setCustomValidity(address.value.trim() ? '' : 'Укажите адрес.');
  if (!form.reportValidity()) return;

  open('Данные заказа проверены', `
   <p class="confirmation-copy">Сумма за букеты — ${money(subtotal())}.</p>
   <button class="button full" type="button" id="back-cart">Вернуться в корзину</button>
  `, 'confirmation');
 }

 $('#year').textContent = new Date().getFullYear();
 document.addEventListener('error',e=>{if(e.target.tagName==='IMG'){const img=e.target;if(img.dataset.failed)return;img.dataset.failed='true';img.removeAttribute('src');img.alt='Фотография временно недоступна';img.classList.add('image-missing');}},true);
 readCart();updateCount();renderProducts();renderFlowers();renderBuilder();
 window.addEventListener('storage',e=>{if(e.key===storageKey){readCart();updateCount();syncProductControls();if(modalView==='cart')renderCart();if(modalView==='checkout'){if(cart.length)$('#checkout-total').textContent=money(subtotal());else renderCart();}}});
})();
