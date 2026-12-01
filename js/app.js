const Store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
};

const Cart = {
  items() { return Store.get('oc_cart', []); },
  save(list) { Store.set('oc_cart', list); Cart.badge(); },
  count() { return Cart.items().reduce((total, item) => total + item.qty, 0); },
  add(product) {
    const list = Cart.items();
    const found = list.find(item => item.id === product.id);
    if (found) found.qty++;
    else list.push({ ...product, qty: 1 });
    Cart.save(list);
  },
  badge() {
    document.getElementById('cart-count').textContent = Cart.count();
  }
};

const Favs = {
  list() { return Store.get('oc_favs', []); },
  has(id) { return Favs.list().includes(id); },
  toggle(id) {
    const saved = !Favs.has(id);
    Store.set('oc_favs', saved ? [...Favs.list(), id] : Favs.list().filter(x => x !== id));
    return saved;
  }
};

let toastTimer;
function toast(text) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add('toast--show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('toast--show'), 2200);
}

function setHeart(btn, on) {
  btn.classList.toggle('card__heart--on', on);
  btn.textContent = on ? '♥' : '♡';
}

const burger = document.getElementById('burger');
const menu = document.getElementById('menu');
const searchForm = document.getElementById('search');
const searchToggle = document.getElementById('search-toggle');
const searchInput = document.getElementById('search-input');

burger.addEventListener('click', () => {
  menu.classList.toggle('header__menu--open');
  searchForm.hidden = true;
});

searchToggle.addEventListener('click', () => {
  searchForm.hidden = !searchForm.hidden;
  menu.classList.remove('header__menu--open');
  if (!searchForm.hidden) searchInput.focus();
});

searchForm.addEventListener('submit', e => {
  e.preventDefault();
  const text = searchInput.value.trim();
  if (text) location.href = 'new-arrivals.html?q=' + encodeURIComponent(text);
});

document.addEventListener('click', e => {
  const add = e.target.closest('.card__add');
  if (add) {
    const card = add.closest('.card');
    Cart.add({
      id: card.dataset.id,
      name: card.dataset.name,
      brand: card.dataset.brand,
      price: Number(card.dataset.price),
      thumb: card.dataset.thumb
    });
    toast(card.dataset.name + ' añadido al carrito');
    return;
  }
  const heart = e.target.closest('.card__heart');
  if (heart) {
    const saved = Favs.toggle(heart.closest('.card').dataset.id);
    setHeart(heart, saved);
    toast(saved ? 'Guardado en favoritos' : 'Quitado de favoritos');
  }
});

const news = document.getElementById('news');
if (news) {
  const msg = document.getElementById('msg');
  news.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('email');
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value);
    msg.classList.toggle('signup__msg--error', !valid);
    msg.textContent = valid ? '¡Listo! Revisa tu correo para tu 10% de descuento.' : 'Escribe un correo válido.';
    if (valid) news.reset();
  });
}

Cart.badge();
document.querySelectorAll('.card').forEach(card => {
  setHeart(card.querySelector('.card__heart'), Favs.has(card.dataset.id));
});
