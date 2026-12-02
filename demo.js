import catalog from './catalog.js';

const variant = document.body.dataset.variant;
const money = price => new Intl.NumberFormat('ru-RU').format(price) + ' ₽';
const catalogSection = document.querySelector('#catalog');
const list = document.querySelector('#products');
const form = document.querySelector('form');
const dialog = document.querySelector('dialog');
const status = form.querySelector('[role=status]');
const cart = new Map();

const layouts = {
  gallery: (p, i) => '<article class="gallery-card"><button type="button" data-pick="'+p.id+'" aria-label="Узнать о букете '+p.name+'"><img src="'+p.image+'" alt="" loading="lazy"></button><div class="caption"><span>0'+(i+1)+'</span><h3>'+p.name+'</h3><span>'+money(p.price)+'</span></div></article>',
  shop: p => '<article class="shop-card"><img src="'+p.image+'" alt="" loading="lazy"><div><span class="category">'+p.category+'</span><h3>'+p.name+'</h3><p>'+p.composition+'</p><div class="buy"><strong>'+money(p.price)+'</strong><button type="button" data-add="'+p.id+'">В корзину</button></div></div></article>',
  studio: p => '<article class="studio-card"><img src="'+p.image+'" alt="" loading="lazy"><div><h3>'+p.name+'</h3><p>'+p.composition+'</p><button type="button" data-pick="'+p.id+'">Хочу в этом стиле</button></div></article>'
};

function render(category = '') {
  const products = category ? catalog.filter(p => p.category === category) : catalog;
  list.innerHTML = products.map(layouts[variant]).join('');
}
render();

function updateCart() {
  const count = [...cart.values()].reduce((a,b)=>a+b,0);
  const cartButton = document.querySelector('#cart-button');
  cartButton.textContent = 'Корзина (' + count + ')';
  cartButton.disabled = !count;
  const rows = [...cart].map(([id, amount]) => {
    const product = catalog.find(item => item.id === id);
    return '<li><span>'+product.name+'</span><span><button type="button" data-remove="'+id+'" aria-label="Уменьшить количество: '+product.name+'">−</button> '+amount+' × '+money(product.price)+'</span></li>';
  });
  document.querySelector('#cart-items').innerHTML = rows.join('');
  document.querySelector('#cart-total').textContent = money(catalog.reduce((total,p) => total + p.price*(cart.get(p.id)||0),0));
  form.querySelector('[type=submit]').disabled = !count;
}

function goToStep(step) {
  const panels = [...form.querySelectorAll('[data-step]')];
  panels.forEach((panel,index) => {
    panel.hidden = index !== step;
    panel.disabled = index !== step;
  });
  form.querySelector('[data-progress]').textContent = (step+1) + ' из ' + panels.length;
  panels[step].querySelector('select,input').focus();
}

catalogSection.addEventListener('click', event => {
  const filter = event.target.closest('[data-filter]');
  if (filter) {
    catalogSection.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed',String(button === filter)));
    render(filter.dataset.filter);
  }
  const pick = event.target.closest('[data-pick]');
  if (pick) {
    const product = catalog.find(p => p.id === pick.dataset.pick);
    form.elements.selection.value = product.name;
    if (variant === 'gallery') {
      document.querySelector('#selected-name').textContent = product.name;
      dialog.showModal();
    } else {
      form.scrollIntoView({block:'start'});
      form.elements.occasion.focus({preventScroll:true});
    }
  }
  const add = event.target.closest('[data-add]');
  if (add) {
    const id = add.dataset.add;
    cart.set(id, (cart.get(id)||0)+1);
    updateCart();
    document.querySelector('#cart-status').textContent = 'Добавлено: ' + catalog.find(p=>p.id===id).name;
  }
});

document.querySelector('[data-open]')?.addEventListener('click', () => {
  if (variant === 'gallery') {
    form.elements.selection.value = '';
    document.querySelector('#selected-name').textContent = 'Связаться с флористом';
  }
  if (variant === 'shop') updateCart();
  status.textContent = '';
  dialog.showModal();
});
dialog?.querySelector('[data-close]').addEventListener('click', () => dialog.close());
document.querySelector('#cart-items')?.addEventListener('click', event => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  const id = button.dataset.remove;
  if (cart.get(id) === 1) cart.delete(id);
  else cart.set(id, cart.get(id)-1);
  updateCart();
});

if (variant === 'studio') {
  let step = 0;
  form.addEventListener('click', event => {
    const next = event.target.closest('[data-next]');
    if (next) {
      const fields = [...form.querySelectorAll('fieldset:not(:disabled) select,fieldset:not(:disabled) input')];
      if (fields.every(field=>field.reportValidity())) goToStep(++step);
    }
    if (event.target.closest('[data-back]')) goToStep(--step);
  });
}

form.addEventListener('submit', event => {
  event.preventDefault();
  status.textContent = 'Форма проверена. В этой версии заявка не отправляется.';
});