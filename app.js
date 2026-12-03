const defaultAssets = [
  { id: 'aapl', name: 'Apple', symbol: 'AAPL', category: 'Acciones', currency: 'USD' },
  { id: 'msft', name: 'Microsoft', symbol: 'MSFT', category: 'Acciones', currency: 'USD' },
  { id: 'nvda', name: 'NVIDIA', symbol: 'NVDA', category: 'Acciones', currency: 'USD' },
  { id: 'spcx', name: 'SpaceX', symbol: 'SPCX', category: 'Acciones', currency: 'USD' },
  { id: 'lly', name: 'Eli Lilly', symbol: 'LLY', category: 'Acciones', currency: 'USD' },
  { id: 'jnj', name: 'Johnson & Johnson', symbol: 'JNJ', category: 'Acciones', currency: 'USD' },
  { id: 'vanguard-us500-fund', name: 'Vanguard U.S. 500 Stock Index', symbol: 'IE0032620787', category: 'Fondos y ETF', currency: 'EUR' },
  { id: 'fidelity-world-fund', name: 'Fidelity MSCI World', symbol: 'IE00BYX5NX33', category: 'Fondos y ETF', currency: 'EUR' },
  { id: 'vanguard-em-fund', name: 'Vanguard Emergentes (fondo)', symbol: 'IE0031786142', category: 'Fondos y ETF', currency: 'EUR' },
  { id: 'vanguard-europe-fund', name: 'Vanguard Europa (fondo)', symbol: 'IE0007987690', category: 'Fondos y ETF', currency: 'EUR' },
  { id: 'vanguard-japan-fund', name: 'Vanguard Japón (fondo)', symbol: 'IE0007281425', category: 'Fondos y ETF', currency: 'EUR' },
  { id: 'ishares-sp500-healthcare', name: 'iShares S&P 500 Health Care', symbol: 'IE00B43HR379', category: 'Fondos y ETF', currency: 'USD' },
  { id: 'btc', name: 'Bitcoin', symbol: 'BTC/USD', category: 'Cripto', currency: 'USD' },
  { id: 'btc-eur', name: 'Bitcoin', symbol: 'BTC/EUR', category: 'Cripto', currency: 'EUR' },
  { id: 'eth-usd', name: 'Ethereum', symbol: 'ETH/USD', category: 'Cripto', currency: 'USD' },
  { id: 'eth-eur', name: 'Ethereum', symbol: 'ETH/EUR', category: 'Cripto', currency: 'EUR' },
  { id: 'xauusd', name: 'Oro spot', symbol: 'XAU/USD', category: 'Metales', currency: 'USD' },
  { id: 'xau eur', name: 'Oro · kilogramo', symbol: 'XAU · EUR/kg', category: 'Metales', currency: 'EUR/kg' },
  { id: 'xagusd', name: 'Plata spot', symbol: 'XAG/USD', category: 'Metales', currency: 'USD' },
  { id: 'xag eur', name: 'Plata · kilogramo', symbol: 'XAG · EUR/kg', category: 'Metales', currency: 'EUR/kg' },
  { id: 'spx', name: 'S&P 500', symbol: 'S&P 500', category: 'Índices', currency: 'USD' },
  { id: 'nasdaq', name: 'Nasdaq Composite', symbol: 'NASDAQ', category: 'Índices', currency: 'USD' },
  { id: 'ibex', name: 'IBEX 35', symbol: 'IBEX 35', category: 'Índices', currency: 'EUR' },
  { id: 'stoxx', name: 'Euro Stoxx 50', symbol: 'EURO STOXX 50', category: 'Índices', currency: 'EUR' },
  { id: 'eurusd', name: 'Euro / dólar', symbol: 'EUR/USD', category: 'Divisas', currency: 'USD' },
];
const initialMarkets = [['S&P 500', 'spx', 'USD'], ['Nasdaq Composite', 'nasdaq', 'USD'], ['IBEX 35', 'ibex', 'EUR'], ['Euro Stoxx 50', 'stoxx', 'EUR']];
const categoryOrder = ['Acciones', 'Fondos y ETF', 'Cripto', 'Metales', 'Índices', 'Divisas', 'Otros'];
const marketQuoteCurrencies = { aapl: 'USD', msft: 'USD', nvda: 'USD', spcx: 'USD', lly: 'USD', jnj: 'USD', 'vanguard-us500-fund': 'EUR', 'fidelity-world-fund': 'EUR', 'vanguard-em-fund': 'EUR', 'vanguard-europe-fund': 'EUR', 'vanguard-japan-fund': 'EUR', 'ishares-sp500-healthcare': 'USD', spx: 'USD', nasdaq: 'USD', ibex: 'EUR', stoxx: 'EUR', eurusd: 'USD' };
const sourceNames = { ...Object.fromEntries(Object.keys(marketQuoteCurrencies).map((id) => [id, 'Yahoo Finance'])), 'btc': 'Coinbase', 'btc-eur': 'Coinbase', 'eth-usd': 'Coinbase', 'eth-eur': 'Coinbase', xauusd: 'Standard Bullion', 'xau eur': 'Standard Bullion', xagusd: 'Standard Bullion', 'xag eur': 'Standard Bullion' };
const performancePeriods = [
  { id: '3m', label: '3 meses', short: '3M', quoteKey: 'change3mPercent' },
  { id: '6m', label: '6 meses', short: '6M', quoteKey: 'change6mPercent' },
  { id: '1y', label: '1 año', short: '1A', quoteKey: 'change1yPercent' },
  { id: '3y', label: '3 años', short: '3A', quoteKey: 'change3yPercent' },
  { id: '5y', label: '5 años', short: '5A', quoteKey: 'change5yPercent' },
  { id: '10y', label: '10 años', short: '10A', quoteKey: 'change10yPercent' },
];
const $ = (selector) => document.querySelector(selector);
let assets = read('mercurio-assets', defaultAssets);
const storedAssetCount = assets.length;
const retiredEtfIds = new Set(['vuaa', 'iwda', 'vfea', 'veua', 'vjpa']);
let removedRetiredAssets = false;
assets = assets.filter((asset) => {
  if (!retiredEtfIds.has(asset.id)) return true;
  removedRetiredAssets = true;
  return false;
});
for (const asset of defaultAssets) if (!assets.some((saved) => saved.id === asset.id)) assets.push(asset);
let selectedPerformancePeriod = performancePeriods.find((period) => period.id === read('mercurio-performance-period', '3m')) || performancePeriods[0];
let alertRules = read('mercurio-alerts', {});
let alertState = read('mercurio-alert-state', {});
for (const id of retiredEtfIds) {
  if (Object.hasOwn(alertRules, id)) { delete alertRules[id]; removedRetiredAssets = true; }
  for (const key of Object.keys(alertState)) {
    if (key.startsWith(`${id}:`)) { delete alertState[key]; removedRetiredAssets = true; }
  }
}
if (assets.length !== storedAssetCount || removedRetiredAssets) persist();
let activeFilter = 'Todos';
let editingAsset = null;
let marketRequestFinished = false;
const liveQuotes = {};
const formatPrice = (value) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: value < 10 ? 4 : 2 }).format(value);

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function persist() {
  localStorage.setItem('mercurio-assets', JSON.stringify(assets));
  localStorage.setItem('mercurio-alerts', JSON.stringify(alertRules));
  localStorage.setItem('mercurio-alert-state', JSON.stringify(alertState));
}
function esc(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}
function initials(asset) { return asset.symbol.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || '•'; }
function pct(value) {
  if (!Number.isFinite(value)) return '<b class="delta-pending">n/d</b>';
  const positive = value >= 0;
  const sign = positive ? '▲' : '▼';
  return `<b class="${positive ? 'delta-up' : 'delta-down'}" aria-label="${positive ? 'Subida' : 'Bajada'} ${Math.abs(value).toFixed(2)} por ciento">${sign} ${Math.abs(value).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</b>`;
}
function sourceMarkup(source) {
  return source === 'Standard Bullion'
    ? '<a href="https://standardbullion.com/gold-price-api" target="_blank" rel="noopener noreferrer">Standard Bullion</a>'
    : esc(source);
}
function setQuote(id, quote) {
  liveQuotes[id] = { ...liveQuotes[id], ...quote, receivedAt: Date.now() };
  evaluateAlerts(id, liveQuotes[id]);
  updateAssetPrices();
  updateSourceStatus();
}
function updateSourceStatus() {
  const fresh = Object.entries(liveQuotes).filter(([, quote]) => Date.now() - quote.receivedAt < 120000).length;
  $('#quote-count').textContent = fresh;
  const pill = $('#source-status');
  if (!pill) return;
  pill.classList.toggle('is-online', fresh > 0);
  pill.classList.toggle('is-pending', fresh === 0);
  pill.setAttribute('aria-label', fresh ? `${fresh} símbolos consultados recientemente` : 'Esperando cotizaciones');
  pill.querySelector('span').textContent = fresh ? `${fresh} símbolos consultados` : 'Conectando fuentes';
  const stamp = $('#market-updated');
  if (stamp && fresh) {
    const latest = Math.max(...Object.values(liveQuotes).map((quote) => quote.receivedAt));
    stamp.textContent = `Consulta ${new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).format(latest)}`;
  }
}
function updateAssetPrices() {
  document.querySelectorAll('.asset-row[data-id]').forEach((row) => {
    const quote = liveQuotes[row.dataset.id];
    const price = row.querySelector('.asset-price');
    const periods = row.querySelectorAll('[data-period]');
    if (!quote) {
      if (marketRequestFinished && sourceNames[row.dataset.id]) {
        price.innerHTML = `n/d<span class="asset-currency">${esc(assets.find((asset) => asset.id === row.dataset.id)?.currency || '—')} · fuente sin dato</span>`;
      }
      return;
    }
    price.innerHTML = `${formatPrice(quote.price)}<span class="asset-currency">${esc(quote.currency)} · ${sourceMarkup(quote.source)}</span>`;
    periods.forEach((cell) => {
      const key = { '1D': 'changePercent', '1S': 'changeWeekPercent', LONG: selectedPerformancePeriod.quoteKey }[cell.dataset.period];
      cell.innerHTML = `<small>${cell.dataset.period}</small>${pct(quote[key])}`;
    });
  });
  renderMarkets();
}
async function loadMarketQuotes() {
  try {
    const ids = [...Object.keys(marketQuoteCurrencies), 'btc', 'btc-eur', 'eth-usd', 'eth-eur', 'xauusd', 'xau eur', 'xagusd', 'xag eur'];
    const response = await fetch(`/api/quotes?symbols=${encodeURIComponent(ids.join(','))}`, { cache: 'no-store' });
    if (!response.ok) throw new Error('Fuente no disponible');
    const data = await response.json();
    for (const [id, quote] of Object.entries(data.quotes || {})) {
      if (!quote || !Number.isFinite(Number(quote.price))) continue;
      const time = quote.timestamp ? new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).format(new Date(Number(quote.timestamp) * 1000)) : 'n/d';
      const current = liveQuotes[id];
      const keepLiveCrypto = quote.source === 'Coinbase' && current?.source === 'Coinbase · en directo' && Date.now() - current.receivedAt < 120000;
      setQuote(id, {
        price: keepLiveCrypto ? current.price : Number(quote.price), currency: quote.currency,
        changePercent: keepLiveCrypto ? current.changePercent : (Number.isFinite(quote.changePercent) ? quote.changePercent : null),
        changeWeekPercent: Number.isFinite(quote.changeWeekPercent) ? quote.changeWeekPercent : null,
        changeYtdPercent: Number.isFinite(quote.changeYtdPercent) ? quote.changeYtdPercent : null,
        ...Object.fromEntries(performancePeriods.map((period) => [period.quoteKey, Number.isFinite(quote[period.quoteKey]) ? quote[period.quoteKey] : null])),
        source: keepLiveCrypto ? current.source : (quote.source === 'Coinbase' ? `Coinbase · ${time}` : quote.source === 'Standard Bullion' ? quote.source : `Yahoo Finance · ${time}`),
      });
    }
  } catch { /* Keep the last known quote visible; its timestamp identifies its age. */ }
  finally { marketRequestFinished = true; updateAssetPrices(); }
}
function connectMarketQuotes() { loadMarketQuotes(); setInterval(loadMarketQuotes, 60000); }
function connectLiveSources() {
  let retryDelay = 1000;
  const connectCoinbase = () => {
    const socket = new WebSocket('wss://ws-feed.exchange.coinbase.com');
    socket.onopen = () => {
      retryDelay = 1000;
      socket.send(JSON.stringify({ type: 'subscribe', product_ids: ['BTC-USD', 'BTC-EUR', 'ETH-USD', 'ETH-EUR'], channels: ['ticker'] }));
    };
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type !== 'ticker' || !Number.isFinite(Number(data.price))) return;
        const id = ({ 'BTC-USD': 'btc', 'BTC-EUR': 'btc-eur', 'ETH-USD': 'eth-usd', 'ETH-EUR': 'eth-eur' })[data.product_id];
        if (!id) return;
        const open = Number(data.open_24h);
        setQuote(id, { price: Number(data.price), currency: data.product_id.slice(-3), changePercent: open > 0 ? (Number(data.price) / open - 1) * 100 : null, source: 'Coinbase · en directo' });
      } catch { /* Ignore malformed feed messages and keep the last good quote. */ }
    };
    socket.onclose = () => {
      window.setTimeout(connectCoinbase, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 30000);
    };
    socket.onerror = () => socket.close();
  };
  try { connectCoinbase(); } catch { /* WebSocket can be unavailable in restricted browsers. */ }
}
function renderMarkets() {
  $('#index-grid').innerHTML = initialMarkets.map(([name, id, currency]) => {
    const quote = liveQuotes[id];
    return `<article class="index-card"><span>${esc(name)}</span><strong>${quote ? formatPrice(quote.price) : 'n/d'} <em>${esc(quote?.currency || currency)} · ${esc(quote?.source || (marketRequestFinished ? 'fuente sin dato' : 'consultando'))}</em></strong><small>${quote ? pct(quote.changePercent) : '<b class="delta-pending">n/d</b>'}</small></article>`;
  }).join('');
}
function renderFilters() {
  const categories = ['Todos', ...categoryOrder.filter((category) => assets.some((asset) => asset.category === category))];
  $('#filters').innerHTML = categories.map((category) => `<button class="filter-chip ${activeFilter === category ? 'active' : ''}" type="button" data-filter="${esc(category)}">${esc(category)}</button>`).join('');
  $('#filters').querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => { activeFilter = button.dataset.filter; renderFilters(); renderAssets(); }));
}
function categoryGlyph(category) { return ({ Acciones: '↗', 'Fondos y ETF': '◧', Cripto: '₿', Metales: '◌', Índices: '⌁', Divisas: '⇄', Otros: '◈' })[category] || '◈'; }
function renderAssets() {
  const query = $('#search').value.trim().toLocaleLowerCase('es');
  const matched = assets.filter((asset) => (activeFilter === 'Todos' || asset.category === activeFilter) && `${asset.name} ${asset.symbol} ${asset.category}`.toLocaleLowerCase('es').includes(query));
  $('#visible-count').textContent = matched.length;
  $('#asset-count').textContent = assets.length;
  $('#sidebar-asset-count').textContent = assets.length;
  const activeAlerts = Object.values(alertRules).filter((rule) => rule && Object.keys(rule).some((key) => key.endsWith('-on') && rule[key])).length;
  $('#alert-count').textContent = activeAlerts;
  $('#sidebar-alert-count').textContent = activeAlerts;
  const board = $('#asset-board');
  const groups = categoryOrder.map((category) => [category, matched.filter((asset) => asset.category === category)]).filter(([, items]) => items.length);
  board.innerHTML = groups.map(([category, items]) => `<article class="asset-group"><div class="group-heading"><span class="group-title"><i class="category-icon">${categoryGlyph(category)}</i>${esc(category)}</span><span class="group-total">${items.length} ${items.length === 1 ? 'activo' : 'activos'}</span></div><div class="asset-table-head" aria-hidden="true"><span>Activo</span><span>Último precio</span><span>1D</span><span>1S</span><span>${esc(selectedPerformancePeriod.short)}</span><span></span></div>${items.map((asset) => {
    const source = sourceNames[asset.id];
    const quote = liveQuotes[asset.id];
    const status = quote ? quote.source : source ? (marketRequestFinished ? 'fuente sin dato' : 'consultando') : 'fuente pendiente';
    return `<div class="asset-row" data-id="${esc(asset.id)}"><div class="asset-main"><span class="asset-symbol-icon">${esc(initials(asset))}</span><span class="asset-name-wrap"><span class="asset-name">${esc(asset.name)}</span><span class="asset-symbol">${esc(asset.symbol)}</span></span></div><div class="asset-price">${quote ? formatPrice(quote.price) : 'n/d'}<span class="asset-currency">${esc(quote?.currency || asset.currency || '—')} · ${esc(status)}</span></div><div class="asset-changes"><span data-period="1D"><small>1D</small>${pct(quote?.changePercent)}</span><span data-period="1S"><small>1S</small>${pct(quote?.changeWeekPercent)}</span><span data-period="LONG"><small>${esc(selectedPerformancePeriod.short)}</small>${pct(quote?.[selectedPerformancePeriod.quoteKey])}</span></div><button class="row-alert" type="button" aria-label="Configurar alerta para ${esc(asset.name)}" data-alert="${esc(asset.id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg></button></div>`;
  }).join('')}</article>`).join('');
  $('#empty-state').classList.toggle('hidden', matched.length > 0);
  board.classList.toggle('hidden', matched.length === 0);
  board.querySelectorAll('[data-alert]').forEach((button) => button.addEventListener('click', () => openAlert(button.dataset.alert)));
  updateAssetPrices();
}
function openTradingView(symbol) {
  const dialog = $('#tv-dialog');
  $('#tv-symbol').textContent = symbol;
  $('#tv-frame').src = `https://www.tradingview.com/widgetembed/?symbol=${encodeURIComponent(symbol)}&interval=D&theme=light&locale=es&hide_top_toolbar=1&allow_symbol_change=0&saveimage=0`;
  dialog.showModal();
}
function renderTvCharts() { const section = $('#tv-charts'); if (section) { section.innerHTML = ''; section.classList.add('hidden'); } }
function openAlert(id) {
  editingAsset = assets.find((asset) => asset.id === id);
  if (!editingAsset) return;
  $('#alert-asset-name').textContent = `${editingAsset.name} · ${editingAsset.symbol}`;
  const rule = alertRules[id] || {};
  const form = $('#alert-form');
  for (const key of ['below', 'above', 'down', 'up']) {
    form.elements[`${key}-on`].checked = Boolean(rule[`${key}-on`]);
    form.elements[key].value = rule[key] ?? '';
  }
  $('#alert-dialog').showModal();
}
function toast(message) {
  const region = $('#toast-region');
  region.textContent = message;
  region.classList.add('visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => region.classList.remove('visible'), 6000);
}
function sendAlert(asset, message) {
  toast(message);
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification(`DP Inversiones · ${asset.name}`, { body: message, icon: './icon.svg', tag: `pons-inversiones-${asset.id}` }); } catch { /* In-page alert remains visible. */ }
  }
}
function evaluateAlerts(id, quote) {
  const rule = alertRules[id];
  if (!rule) return;
  const asset = assets.find((item) => item.id === id);
  if (!asset) return;
  const checks = [
    ['below', Number.isFinite(quote.price) && Number.isFinite(rule.below) && quote.price <= rule.below, `ha bajado de ${formatPrice(rule.below)} ${quote.currency}`],
    ['above', Number.isFinite(quote.price) && Number.isFinite(rule.above) && quote.price >= rule.above, `ha superado ${formatPrice(rule.above)} ${quote.currency}`],
    ['down', Number.isFinite(quote.changePercent) && Number.isFinite(rule.down) && quote.changePercent <= -rule.down, `cae ${Math.abs(quote.changePercent).toFixed(2)}% en 24 h`],
    ['up', Number.isFinite(quote.changePercent) && Number.isFinite(rule.up) && quote.changePercent >= rule.up, `sube ${quote.changePercent.toFixed(2)}% en 24 h`],
  ];
  for (const [key, active, detail] of checks) {
    const stateKey = `${id}:${key}`;
    if (active && !alertState[stateKey]) sendAlert(asset, `${asset.name} ${detail}.`);
    alertState[stateKey] = active;
  }
  persist();
}
function saveAsset(event) {
  event.preventDefault();
  const form = $('#asset-form');
  const data = new FormData(form);
  const asset = { id: `custom-${Date.now()}`, name: data.get('name').trim(), symbol: data.get('symbol').trim().toUpperCase(), category: data.get('category'), currency: (data.get('currency') || '').trim().toUpperCase() };
  assets.push(asset);
  persist();
  $('#asset-dialog').close();
  form.reset();
  form.elements.currency.value = 'EUR';
  renderFilters();
  renderAssets();
}
async function saveAlert(event) {
  event.preventDefault();
  if (!editingAsset) return;
  const form = $('#alert-form');
  const rule = {};
  for (const key of ['below', 'above', 'down', 'up']) {
    const enabled = form.elements[`${key}-on`].checked;
    const value = form.elements[key].value.trim();
    if (enabled && value !== '' && Number(value) >= 0) { rule[`${key}-on`] = true; rule[key] = Number(value); }
  }
  if (Object.keys(rule).length) alertRules[editingAsset.id] = rule;
  else delete alertRules[editingAsset.id];
  for (const key of Object.keys(alertState)) if (key.startsWith(`${editingAsset.id}:`)) delete alertState[key];
  persist();
  if (Object.keys(rule).length && 'Notification' in window && Notification.permission === 'default') {
    try { await Notification.requestPermission(); } catch { /* In-page alerts do not require permission. */ }
  }
  $('#alert-dialog').close();
  renderAssets();
  toast(Object.keys(rule).length ? 'Reglas guardadas. Se comprobarán mientras el panel permanezca abierto.' : 'No hay reglas activas para este activo.');
}
function openInfo() { $('#info-dialog').showModal(); }
function jumpToAlerts() {
  $('#watchlist-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.setTimeout(() => document.querySelector('.row-alert')?.focus(), 350);
}
async function refreshAll() {
  const button = $('#refresh-data');
  button.disabled = true;
  button.classList.add('is-refreshing');
  button.innerHTML = '<span aria-hidden="true">↻</span> Actualizando…';
  await loadMarketQuotes();
  button.disabled = false;
  button.classList.remove('is-refreshing');
  button.innerHTML = '<span aria-hidden="true">↻</span> Actualizar';
  toast('Datos consultados. La hora de cada activo indica el último dato de la fuente.');
}

$('#add-asset').addEventListener('click', () => $('#asset-dialog').showModal());
$('#mobile-add').addEventListener('click', () => $('#asset-dialog').showModal());
$('#asset-form').addEventListener('submit', saveAsset);
$('#alert-form').addEventListener('submit', saveAlert);
$('#search').addEventListener('input', renderAssets);
$('#performance-period').value = selectedPerformancePeriod.id;
$('#performance-period').addEventListener('change', (event) => {
  selectedPerformancePeriod = performancePeriods.find((period) => period.id === event.target.value) || performancePeriods[0];
  localStorage.setItem('mercurio-performance-period', JSON.stringify(selectedPerformancePeriod.id));
  renderAssets();
});
$('#data-info').addEventListener('click', openInfo);
$('#market-info').addEventListener('click', openInfo);
$('#footer-info').addEventListener('click', openInfo);
$('#top-info').addEventListener('click', openInfo);
$('#alert-guide').addEventListener('click', jumpToAlerts);
$('#mobile-alerts').addEventListener('click', jumpToAlerts);
$('#sidebar-alerts').addEventListener('click', jumpToAlerts);
$('#callout-alerts').addEventListener('click', jumpToAlerts);
$('#refresh-data').addEventListener('click', refreshAll);
document.addEventListener('keydown', (event) => {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target;
  if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
  event.preventDefault();
  $('#search').focus();
});
$('#settings-button').addEventListener('click', openInfo);
$('#clear-alert').addEventListener('click', () => {
  if (!editingAsset) return;
  delete alertRules[editingAsset.id];
  for (const key of Object.keys(alertState)) if (key.startsWith(`${editingAsset.id}:`)) delete alertState[key];
  persist();
  $('#alert-dialog').close();
  renderAssets();
  toast('Alertas eliminadas.');
});
document.querySelectorAll('.close-button').forEach((button) => button.addEventListener('click', () => button.closest('dialog').close()));
$('#date-stamp').textContent = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Madrid' }).format(new Date());
$('#market-updated').textContent = 'Conectando con las fuentes';
renderMarkets();
renderFilters();
renderAssets();
connectLiveSources();
connectMarketQuotes();
