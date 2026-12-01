const FREE_SHIPPING = 150;
const SHIPPING = 8;
const PROMO = { code: 'OFFCOURT10', rate: 0.10 };

const listEl = document.getElementById('cart-list');
const summary = document.getElementById('summary');
const promoForm = document.getElementById('promo-form');
const promoInput = document.getElementById('promo');
const promoMsg = document.getElementById('promo-msg');
const orderEl = document.getElementById('order');
const orderText = document.getElementById('order-text');
const checkoutBtn = document.getElementById('checkout');

const money = n => '$' + n.toFixed(2);
let promoOn = Store.get('oc_promo', false);

function render() {
  const items = Cart.items();

  if (!items.length) {
    listEl.innerHTML = `
      <div class="cart__empty">
        <h2>Your cart is empty.</h2>
        <p>Good pairs are waiting.</p>
        <a class="btn btn--dark" href="new-arrivals.html">Find your next pair</a>
      </div>`;
    summary.hidden = true;
    Cart.badge();
    return;
  }

  summary.hidden = false;
  listEl.innerHTML = items.map(item => `
    <article class="cart-item" data-id="${item.id}">
      <div class="card__thumb card__thumb--${item.thumb}"></div>
      <div>
        <small class="cart-item__brand">${item.brand}</small>
        <h3 class="cart-item__name">${item.name}</h3>
        <button class="cart-item__remove" data-action="remove">Remove</button>
      </div>
      <div class="qty">
        <button class="qty__btn" data-action="dec" aria-label="Decrease quantity">–</button>
        <span class="qty__num">${item.qty}</span>
        <button class="qty__btn" data-action="inc" aria-label="Increase quantity">+</button>
      </div>
      <span class="cart-item__price">${money(item.price * item.qty)}</span>
    </article>`).join('');

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = promoOn ? subtotal * PROMO.rate : 0;
  const afterDiscount = subtotal - discount;
  const shipping = afterDiscount >= FREE_SHIPPING ? 0 : SHIPPING;

  document.getElementById('sum-subtotal').textContent = money(subtotal);
  document.getElementById('sum-discount-row').hidden = !promoOn;
  document.getElementById('sum-discount').textContent = '–' + money(discount);
  document.getElementById('sum-shipping').textContent = shipping ? money(shipping) : 'Free';
  document.getElementById('sum-total').textContent = money(afterDiscount + shipping);

  document.getElementById('ship-fill').style.width = Math.min(afterDiscount / FREE_SHIPPING * 100, 100) + '%';
  document.getElementById('ship-text').textContent = shipping
    ? 'You’re ' + money(FREE_SHIPPING - afterDiscount) + ' away from free shipping.'
    : 'You’ve unlocked free shipping.';

  Cart.badge();
}

listEl.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = btn.closest('.cart-item').dataset.id;
  let items = Cart.items();
  const item = items.find(i => i.id === id);

  if (btn.dataset.action === 'inc') item.qty++;
  if (btn.dataset.action === 'dec') item.qty--;
  if (btn.dataset.action === 'remove' || item.qty < 1) items = items.filter(i => i.id !== id);

  Cart.save(items);
  render();
});

promoForm.addEventListener('submit', e => {
  e.preventDefault();
  promoOn = promoInput.value.trim().toUpperCase() === PROMO.code;
  Store.set('oc_promo', promoOn);
  promoMsg.className = 'promo__msg ' + (promoOn ? 'promo__msg--ok' : 'promo__msg--error');
  promoMsg.textContent = promoOn ? 'Código aplicado: 10% de descuento.' : 'Código no válido.';
  render();
});
if (promoOn) promoInput.value = PROMO.code;

document.getElementById('clear').addEventListener('click', () => {
  Cart.save([]);
  render();
});

checkoutBtn.addEventListener('click', async () => {
  const items = Cart.items();
  if (!items.length) return;

  const name = (document.getElementById('cust-name')?.value || '').trim();
  const email = (document.getElementById('cust-email')?.value || '').trim();
  const method = document.getElementById('pay-method')?.value || 'card';

  if (!email) {
    toast('Ingresa tu correo para completar el pago');
    document.getElementById('cust-email')?.focus();
    return;
  }

  checkoutBtn.disabled = true;
  const prevLabel = checkoutBtn.textContent;
  checkoutBtn.textContent = 'Processing...';

  try {
    const result = await PaymentsAPI.checkout({
      items,
      promoCode: promoOn ? PROMO.code : '',
      customer: { name, email },
      method
    });

    Cart.save([]);
    promoOn = false;
    Store.set('oc_promo', false);
    promoInput.value = '';
    promoMsg.textContent = '';

    orderText.textContent = `¡Gracias por tu compra${name ? ', ' + name : ''}! Pedido ${result.orderNumber} (ID pago: ${result.paymentId}) confirmado por ${money(result.amount)}.`;
    orderEl.classList.add('order--show');
    render();
    orderEl.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    toast(err.message || 'Error procesando el pago');
  } finally {
    checkoutBtn.disabled = false;
    checkoutBtn.textContent = prevLabel;
  }
});

render();
