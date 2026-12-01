const API_BASE = '/api';

const Products = {
  url: `${API_BASE}/products`,
  fallbackUrl: 'data/products.json',
  _cache: null,

  async all() {
    if (!Products._cache) {
      let res;
      try {
        res = await fetch(Products.url);
        if (!res.ok) throw new Error('API fallback');
      } catch (e) {
        res = await fetch(Products.fallbackUrl);
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      Products._cache = (await res.json()).products;
    }
    return Products._cache;
  },

  async featured() {
    return (await Products.all()).filter(p => p.featured);
  },

  async get(id) {
    return (await Products.all()).find(p => p.id === id);
  },

  card(p) {
    return `<article class="card" data-id="${p.id}" data-name="${p.name}" data-brand="${p.brand}" data-brand-slug="${p.brandSlug}" data-price="${p.price}" data-thumb="${p.thumb}" data-cat="${p.categories.join(' ')}" data-gender="${p.gender.join(' ')}">
  <div class="card__thumb card__thumb--${p.thumb}">
    <span class="card__pill">${p.pill}</span>
    <button class="card__heart" aria-label="Save" aria-pressed="false">♡</button>
    <button class="card__add" aria-label="Add to cart">+</button>
  </div>
  <div class="card__meta">
    <div>
      <small class="card__brand">${p.brand}</small>
      <h3 class="card__name">${p.name}</h3>
      <p class="card__color">${p.color}</p>
    </div>
    <span class="card__price">$${p.price}</span>
  </div>
  <div class="card__dots">${p.dots.map(c => `<i class="card__dot" style="--dot:${c}"></i>`).join('')}</div>
</article>`;
  },

  async render(container, { featured = false } = {}) {
    try {
      const list = featured ? await Products.featured() : await Products.all();
      container.innerHTML = list.map(Products.card).join('\n');
      container.querySelectorAll('.card').forEach(card => {
        setHeart(card.querySelector('.card__heart'), Favs.has(card.dataset.id));
      });
    } catch (e) {
      container.innerHTML = '<p class="results">No se pudieron cargar los productos. Ejecuta npm start y abre http://localhost:3000</p>';
    }
  }
};

const PaymentsAPI = {
  async checkout({ items, promoCode = '', customer = {}, method = 'card' }) {
    const createRes = await fetch(`${API_BASE}/payments/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, promoCode, customer, method })
    });

    const created = await createRes.json();
    if (!createRes.ok) {
      throw new Error(created.error || 'No se pudo crear la orden de pago.');
    }

    const confirmRes = await fetch(`${API_BASE}/payments/${created.paymentId}/confirm`, {
      method: 'POST'
    });

    const confirmed = await confirmRes.json();
    if (!confirmRes.ok) {
      throw new Error(confirmed.error || 'No se pudo confirmar el pago.');
    }

    return confirmed;
  }
};
