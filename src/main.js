import './style.css';
import { levels, iconFor } from './data.js';
import data from './nic-2025.json';
import { icons } from './icons.js';

const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.layers}</svg>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let active = null;
let level = 'all';
let query = '';
let limit = 60;
const app = document.querySelector('#app');
app.innerHTML = `
<header class="top"><div class="frame top-inner">
  <a class="brand" href="./"><span class="brand-icon">${icon('layers',21)}</span><span>NIC Explorer<small>INDUSTRY CLASSIFICATION</small></span></a>
  <button class="theme-toggle" type="button" aria-label="Dark mode" aria-pressed="false" title="Toggle dark mode">
    <span class="moon">${icon('moon', 19)}</span><span class="sun">${icon('sun', 19)}</span>
  </button>
</div></header>
<main class="frame">
  <section class="hero">
    <div class="hero-content"><div class="edition"><span></span> NATIONAL INDUSTRIAL CLASSIFICATION · 2025</div>
    <h1>Find your<br><em>industry code.</em></h1>
    <p>Explore India’s classification of economic activities. Search by keyword or code, or browse by sector.</p>
    <div class="search-wrap">${icon('search',22)}<input type="search" id="search" aria-label="Search by code or activity" placeholder="Search by code or activity…" autocomplete="off"><kbd>/</kbd></div>
    </div>
  </section>
  <section aria-labelledby="heading" class="directory">
    <div class="directory-head"><div><h2 id="heading">Browse by sector</h2><p id="subtitle"></p></div><label class="select-label" for="level"><span>Level</span><select id="level"><option value="all">All levels</option>${levels.map((name, i) => `<option value="${i}">${name}</option>`).join('')}</select></label></div>
    <div id="results"></div>
  </section>
</main>
<footer class="frame footer"><span>NIC Explorer</span><span>Source: Ministry of Statistics and Programme Implementation, Government of India</span></footer>
<dialog id="detail" aria-labelledby="detail-title"></dialog>`;

const search = document.querySelector('#search');
const results = document.querySelector('#results');
const detail = document.querySelector('#detail');
const themeToggle = document.querySelector('.theme-toggle');
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const pageTheme = document.documentElement.dataset;

function isDarkMode() {
  return pageTheme.theme ? pageTheme.theme === 'dark' : systemTheme.matches;
}

function updateThemeToggle() {
  themeToggle.setAttribute('aria-pressed', String(isDarkMode()));
}

themeToggle.addEventListener('click', () => {
  pageTheme.theme = isDarkMode() ? 'light' : 'dark';
  try {
    localStorage.setItem('nic.theme', pageTheme.theme);
  } catch {
    // The theme still applies to the current page.
  }
  updateThemeToggle();
});
systemTheme.addEventListener('change', updateThemeToggle);
updateThemeToggle();


function render() {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const browsing = !terms.length && level === 'all' && data.some(row => row.level === 0);
  const rows = data.filter(row => {
    if (browsing) return row.level === 0;
    if (level !== 'all' && row.level !== Number(level)) return false;
    const searchable = `${row.code} ${row.title} ${row.note}`.toLowerCase();
    return terms.every(term => searchable.includes(term));
  });
  if (terms.length === 1) {
    rows.sort((a, b) => Number(b.code.toLowerCase() === terms[0]) - Number(a.code.toLowerCase() === terms[0]));
  }
  document.querySelector('#heading').textContent = browsing ? 'Browse by sector' : terms.length ? 'Search results' : 'Browse classifications';
  document.querySelector('#subtitle').textContent = browsing
    ? `${rows.length} sections · Browse from broad sectors to specific activities`
    : `${rows.length.toLocaleString('en-IN')} ${rows.length === 1 ? 'match' : 'matches'}`;
  if (!rows.length) {
    results.innerHTML = '<div class="empty"><strong>No matching classifications</strong><p>Try another keyword, code, or classification level.</p></div>';
    return;
  }
  results.innerHTML = `<div class="grid">${rows.slice(0,limit).map(row => `
    <button class="sector" data-code="${escape(row.code)}">
      <div class="card-top"><span class="tile tone-${(row.code.charCodeAt(0) || 0) % 6}">${icon(row.level === 0 ? iconFor(row.code) : 'layers',22)}</span><span class="level">${levels[row.level]} ${escape(row.code)}</span></div>
      <h3>${escape(row.title)}</h3>
      <span class="arrow">${icon('arrow',19)}</span>
    </button>`).join('')}</div>${rows.length > limit ? '<button class="more">Show more results</button>' : ''}`;
}

function openDetail(code) {
  const row = data.find(entry => entry.code === code);
  if (!row) return;
  active = code;
  const parents = [];
  let parent = data.find(entry => entry.code === row.parent);
  while (parent && parent.code !== code && !parents.includes(parent)) {
    parents.unshift(parent);
    parent = data.find(entry => entry.code === parent.parent);
  }
  const children = data.filter(entry => entry.parent === code && entry.level > row.level);
  detail.innerHTML = `
    <div class="detail-head"><span class="level">${levels[row.level]} ${escape(code)}</span><form method="dialog"><button class="close" aria-label="Close details">${icon('x')}</button></form></div>
    ${parents.length ? `<nav class="crumbs" aria-label="Parent classifications">${parents.map(item => `<button data-code="${escape(item.code)}">${escape(item.code)} · ${escape(item.title)}</button>`).join('')}</nav>` : ''}
    <h2 id="detail-title">${escape(row.title)}</h2>
    ${row.note ? `<p class="description">${escape(row.note)}</p>` : ''}
    <button class="copy">${icon('copy',16)} Copy code</button>
    ${children.length ? `<h3 class="child-heading">${levels[row.level+1]} codes</h3><div class="children">${children.map(child => `<button data-code="${escape(child.code)}"><strong>${escape(child.code)}</strong><span>${escape(child.title)}</span>${icon('arrow',16)}</button>`).join('')}</div>` : ''}`;
  if (!detail.open) detail.showModal();
  detail.scrollTop = 0;
}

results.addEventListener('click', event => {
  const card = event.target.closest('[data-code]');
  if (card) openDetail(card.dataset.code);
  else if (event.target.closest('.more')) {
    const previousLimit = limit;
    limit += 60;
    render();
    results.querySelectorAll('.sector')[previousLimit]?.focus();
  }
});

detail.addEventListener('click', async event => {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.dataset.code) openDetail(target.dataset.code);
  if (target.matches('.copy')) {
    try {
      await navigator.clipboard.writeText(active);
      target.textContent = 'Code copied';
    } catch {
      target.textContent = `Code: ${active}`;
    }
  }
});

search.addEventListener('input', () => {
  query = search.value.trim();
  limit = 60;
  render();
});
document.querySelector('#level').addEventListener('change', event => {
  level = event.target.value;
  limit = 60;
  render();
});
document.addEventListener('keydown', event => {
  if (event.key === '/' && !detail.open && !event.target.matches('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    search.focus();
  }
});
render();
