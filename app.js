const defaultAssets = [
  {id:'aapl',name:'Apple',symbol:'AAPL',category:'Acciones',currency:'USD'},
  {id:'msft',name:'Microsoft',symbol:'MSFT',category:'Acciones',currency:'USD'},
  {id:'nvda',name:'NVIDIA',symbol:'NVDA',category:'Acciones',currency:'USD'},
  {id:'vuaa',name:'Vanguard S&P 500',symbol:'IE00BFMXXD54',category:'Fondos y ETF',currency:'USD'},
  {id:'iwda',name:'iShares MSCI World',symbol:'IE00B4L5Y983',category:'Fondos y ETF',currency:'USD'},
  {id:'vfea',name:'Vanguard Emergentes',symbol:'IE00BK5BR733',category:'Fondos y ETF',currency:'USD'},
  {id:'veua',name:'Vanguard Europa',symbol:'IE00BK5BQX27',category:'Fondos y ETF',currency:'EUR'},
  {id:'vjpa',name:'Vanguard Japón',symbol:'IE00BFMXYX26',category:'Fondos y ETF',currency:'USD'},
  {id:'btc',name:'Bitcoin',symbol:'BTC',category:'Cripto',currency:'USD'},
  {id:'xauusd',name:'Oro spot',symbol:'XAU/USD',category:'Metales',currency:'USD'},
  {id:'xau eur',name:'Oro spot',symbol:'XAU/EUR',category:'Metales',currency:'EUR'},
  {id:'xagusd',name:'Plata spot',symbol:'XAG/USD',category:'Metales',currency:'USD'},
  {id:'xag eur',name:'Plata spot',symbol:'XAG/EUR',category:'Metales',currency:'EUR'},
  {id:'spx',name:'S&P 500',symbol:'S&P 500',category:'Índices',currency:'USD'},
  {id:'nasdaq',name:'Nasdaq Composite',symbol:'NASDAQ',category:'Índices',currency:'USD'},
  {id:'ibex',name:'IBEX 35',symbol:'IBEX 35',category:'Índices',currency:'EUR'},
  {id:'stoxx',name:'Euro Stoxx 50',symbol:'EURO STOXX 50',category:'Índices',currency:'EUR'},
  {id:'eurusd',name:'Euro / dólar',symbol:'EUR/USD',category:'Divisas',currency:'USD'}
];
const initialMarkets=[['S&P 500','USD'],['Nasdaq','USD'],['IBEX 35','EUR'],['Euro Stoxx 50','EUR']];
const categoryOrder=['Acciones','Fondos y ETF','Cripto','Metales','Índices','Divisas','Otros'];
let assets=read('mercurio-assets',defaultAssets);
let alertRules=read('mercurio-alerts',{});
let activeFilter='Todos';
let editingAsset=null;
const liveQuotes={};
const formatPrice=n=>new Intl.NumberFormat('es-ES',{maximumFractionDigits:n<10?4:2}).format(n);
function updateAssetPrices(){document.querySelectorAll('.asset-row[data-id]').forEach(row=>{const quote=liveQuotes[row.dataset.id];if(!quote)return;row.querySelector('.asset-price').innerHTML=`${formatPrice(quote.price)}<span class="asset-currency">${esc(quote.currency)} · ${esc(quote.source)}</span>`;row.querySelector('.delta-pending').textContent='en directo';row.querySelector('.delta-pending').classList.add('live-quote')})}
async function loadMetal(id,code,currency){try{const r=await fetch(`https://api.gold-api.com/price/${code}/${currency}`,{cache:'no-store'});if(!r.ok)throw Error();const d=await r.json();const price=Number(d.price);if(!Number.isFinite(price))throw Error();liveQuotes[id]={price,currency,source:'spot · 30 s'};updateAssetPrices()}catch{}}
function connectLiveSources(){[['xauusd','XAU','USD'],['xau eur','XAU','EUR'],['xagusd','XAG','USD'],['xag eur','XAG','EUR']].forEach(x=>loadMetal(...x));setInterval(()=>[['xauusd','XAU','USD'],['xau eur','XAU','EUR'],['xagusd','XAG','USD'],['xag eur','XAG','EUR']].forEach(x=>loadMetal(...x)),30000);try{const ws=new WebSocket('wss://ws-feed.exchange.coinbase.com');ws.onopen=()=>ws.send(JSON.stringify({type:'subscribe',product_ids:['BTC-USD'],channels:['ticker']}));ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.type==='ticker'&&d.product_id==='BTC-USD'){liveQuotes.btc={price:Number(d.price),currency:'USD',source:'Coinbase · directo'};updateAssetPrices()}}}catch{}}
const $=s=>document.querySelector(s);
function read(key,fallback){try{const value=JSON.parse(localStorage.getItem(key));return value??fallback}catch{return fallback}}
function persist(){localStorage.setItem('mercurio-assets',JSON.stringify(assets));localStorage.setItem('mercurio-alerts',JSON.stringify(alertRules))}
function esc(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function initials(asset){return asset.symbol.replace(/[^A-Za-z0-9]/g,'').slice(0,4).toUpperCase()||'•'}
function renderMarkets(){$('#index-grid').innerHTML=initialMarkets.map(([name,currency])=>`<article class="index-card"><span>${esc(name)}</span><strong>n/d <em>${currency} · fuente pendiente</em></strong></article>`).join('')}
function renderFilters(){const cats=['Todos',...categoryOrder.filter(category=>assets.some(asset=>asset.category===category))];$('#filters').innerHTML=cats.map(cat=>`<button class="filter-chip ${activeFilter===cat?'active':''}" type="button" data-filter="${esc(cat)}">${esc(cat)}</button>`).join('');$('#filters').querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{activeFilter=btn.dataset.filter;renderFilters();renderAssets()}))}
function renderAssets(){const q=$('#search').value.trim().toLocaleLowerCase('es');const matched=assets.filter(asset=>(activeFilter==='Todos'||asset.category===activeFilter)&&`${asset.name} ${asset.symbol} ${asset.category}`.toLocaleLowerCase('es').includes(q));$('#visible-count').textContent=matched.length;$('#asset-count').textContent=assets.length;$('#alert-count').textContent=Object.values(alertRules).filter(rule=>rule&&Object.keys(rule).some(key=>key.endsWith('-on')&&rule[key])).length;const board=$('#asset-board');const groups=categoryOrder.map(category=>[category,matched.filter(asset=>asset.category===category)]).filter(([,items])=>items.length);board.innerHTML=groups.map(([category,items])=>`<article class="asset-group"><div class="group-heading"><span class="group-title"><i class="category-icon">${categoryGlyph(category)}</i>${esc(category)}</span><span class="group-total">${items.length} ${items.length===1?'activo':'activos'}</span></div>${items.map(asset=>`<div class="asset-row" data-id="${esc(asset.id)}"><div class="asset-main"><span class="asset-symbol-icon">${esc(initials(asset))}</span><span class="asset-name-wrap"><span class="asset-name">${esc(asset.name)}</span><span class="asset-symbol">${esc(asset.symbol)}</span></span></div><div class="asset-price">n/d<span class="asset-currency">${esc(asset.currency||'—')}</span></div><div class="delta-pending">—</div><button class="row-alert" type="button" aria-label="Configurar alerta para ${esc(asset.name)}" data-alert="${esc(asset.id)}">⌁</button></div>`).join('')}</article>`).join('');$('#empty-state').classList.toggle('hidden',matched.length>0);board.classList.toggle('hidden',matched.length===0);board.querySelectorAll('[data-alert]').forEach(btn=>btn.addEventListener('click',()=>openAlert(btn.dataset.alert)))}
function categoryGlyph(category){return ({'Acciones':'↗','Fondos y ETF':'◧','Cripto':'₿','Metales':'◌','Índices':'⌁','Divisas':'⇄','Otros':'◈'})[category]||'◈'}
function openAlert(id){editingAsset=assets.find(a=>a.id===id);if(!editingAsset)return;$('#alert-asset-name').textContent=`${editingAsset.name} · ${editingAsset.symbol}`;const rule=alertRules[id]||{};const form=$('#alert-form');for(const key of ['below','above','down','up']){form.elements[`${key}-on`].checked=Boolean(rule[`${key}-on`]);form.elements[key].value=rule[key]??''}$('#alert-dialog').showModal()}
function saveAsset(event){event.preventDefault();const form=$('#asset-form');const data=new FormData(form);const asset={id:`custom-${Date.now()}`,name:data.get('name').trim(),symbol:data.get('symbol').trim().toUpperCase(),category:data.get('category'),currency:(data.get('currency')||'').trim().toUpperCase()};assets.push(asset);persist();$('#asset-dialog').close();form.reset();form.elements.currency.value='EUR';renderFilters();renderAssets()}
function saveAlert(event){event.preventDefault();if(!editingAsset)return;const form=$('#alert-form');const rule={};for(const key of ['below','above','down','up']){const on=form.elements[`${key}-on`].checked;const value=form.elements[key].value.trim();if(on&&value!=='')rule[`${key}-on`]=true,rule[key]=Number(value)}if(Object.keys(rule).length)alertRules[editingAsset.id]=rule;else delete alertRules[editingAsset.id];persist();$('#alert-dialog').close();renderAssets()}
function openInfo(){ $('#info-dialog').showModal() }
$('#add-asset').addEventListener('click',()=>$('#asset-dialog').showModal());$('#mobile-add').addEventListener('click',()=>$('#asset-dialog').showModal());$('#asset-form').addEventListener('submit',saveAsset);$('#alert-form').addEventListener('submit',saveAlert);$('#search').addEventListener('input',renderAssets);$('#data-info').addEventListener('click',openInfo);$('#alert-guide').addEventListener('click',openInfo);$('#settings-button').addEventListener('click',openInfo);$('#clear-alert').addEventListener('click',()=>{if(!editingAsset)return;delete alertRules[editingAsset.id];persist();$('#alert-dialog').close();renderAssets()});document.querySelectorAll('.close-button').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
$('#date-stamp').textContent=new Intl.DateTimeFormat('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Madrid'}).format(new Date()).toLocaleUpperCase('es-ES');renderMarkets();renderFilters();renderAssets();connectLiveSources();

