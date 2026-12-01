const params = new URLSearchParams(location.search);
const filters = {
  cat: params.get('cat') || 'all',
  gender: params.get('g') || 'all',
  brand: params.get('brand') || 'all',
  query: (params.get('q') || '').trim().toLowerCase(),
  sort: 'featured'
};

const cards = [...document.querySelectorAll('.card')];
cards.forEach((card, i) => card.dataset.index = i);

const catChips = document.querySelectorAll('[data-filter]');
const genderChips = document.querySelectorAll('[data-gender]');
const sortSelect = document.getElementById('sort');
const countEl = document.getElementById('count');
const emptyEl = document.getElementById('empty');
const noteEl = document.getElementById('note');
const noteText = document.getElementById('note-text');

function setActive(chips, attr, value) {
  chips.forEach(chip => chip.classList.toggle('chip--active', chip.dataset[attr] === value));
}

const sorters = {
  featured: (a, b) => a.dataset.index - b.dataset.index,
  'price-asc': (a, b) => a.dataset.price - b.dataset.price,
  'price-desc': (a, b) => b.dataset.price - a.dataset.price,
  name: (a, b) => a.dataset.name.localeCompare(b.dataset.name)
};

function apply() {
  const visible = cards.filter(card => {
    const ok =
      (filters.cat === 'all' || card.dataset.cat.split(' ').includes(filters.cat)) &&
      (filters.gender === 'all' || card.dataset.gender.split(' ').includes(filters.gender)) &&
      (filters.brand === 'all' || card.dataset.brandSlug === filters.brand) &&
      (!filters.query || (card.dataset.name + ' ' + card.dataset.brand).toLowerCase().includes(filters.query));
    card.classList.toggle('card--hidden', !ok);
    return ok;
  });

  visible.sort(sorters[filters.sort]).forEach((card, i) => card.style.order = i);

  countEl.textContent = visible.length + (visible.length === 1 ? ' pair' : ' pairs');
  emptyEl.classList.toggle('empty--show', visible.length === 0);

  const notes = [];
  if (filters.brand !== 'all') {
    const match = cards.find(card => card.dataset.brandSlug === filters.brand);
    notes.push('Brand: ' + (match ? match.dataset.brand : filters.brand));
  }
  if (filters.query) notes.push('Search: “' + params.get('q').trim() + '”');
  noteEl.classList.toggle('note--show', notes.length > 0);
  noteText.textContent = notes.join(' · ');
}

catChips.forEach(chip => chip.addEventListener('click', () => {
  filters.cat = chip.dataset.filter;
  setActive(catChips, 'filter', filters.cat);
  apply();
}));

genderChips.forEach(chip => chip.addEventListener('click', () => {
  filters.gender = chip.dataset.gender;
  setActive(genderChips, 'gender', filters.gender);
  apply();
}));

sortSelect.addEventListener('change', () => {
  filters.sort = sortSelect.value;
  apply();
});

document.getElementById('note-clear').addEventListener('click', e => {
  e.preventDefault();
  filters.brand = 'all';
  filters.query = '';
  apply();
  history.replaceState(null, '', 'new-arrivals.html');
});

document.getElementById('reset').addEventListener('click', () => {
  Object.assign(filters, { cat: 'all', gender: 'all', brand: 'all', query: '', sort: 'featured' });
  sortSelect.value = 'featured';
  setActive(catChips, 'filter', 'all');
  setActive(genderChips, 'gender', 'all');
  apply();
  history.replaceState(null, '', 'new-arrivals.html');
});

setActive(catChips, 'filter', filters.cat);
setActive(genderChips, 'gender', filters.gender);
apply();
