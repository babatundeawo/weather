(() => {
'use strict';
const KEY = (window.APP_CONFIG && window.APP_CONFIG.OWM_KEY) || '';
const API = 'https://api.openweathermap.org';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
let units = store.get('units', 'metric');
let saved = store.get('saved', []);
let place = store.get('place', null);
let seq = 0;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = $('#hero'), tiles = $('#tiles'), days = $('#days');
const U = () => units === 'metric' ? { t: '°C', w: 'km/h', v: 'km' } : { t: '°F', w: 'mph', v: 'mi' };
const r0 = n => Math.round(n);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const compass = d => ['N','NE','E','SE','S','SW','W','NW'][Math.round(d / 45) % 8];
const clock = (ts, tz) => new Date((ts + tz) * 1000).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
const pkey = p => p.lat.toFixed(2) + ',' + p.lon.toFixed(2);

/* Icons: drawn here, no third-party images */
const RAYS = [...Array(8).keys()].map(i => { const a = i * Math.PI / 4, f = n => n.toFixed(1);
  return `<line class="i-ray" x1="${f(32 + Math.cos(a) * 17)}" y1="${f(32 + Math.sin(a) * 17)}" x2="${f(32 + Math.cos(a) * 23)}" y2="${f(32 + Math.sin(a) * 23)}"/>`; }).join('');
const SUN = `<circle class="i-sun" cx="32" cy="32" r="11"/>${RAYS}`;
const MOON = '<path class="i-moon" d="M38 12a20 20 0 1 0 14 34A17 17 0 0 1 38 12z"/>';
const CLOUD = '<path class="i-cloud" d="M20 40a11 11 0 0 1-1-22 15 15 0 0 1 29 3 9.5 9.5 0 0 1-1 19z"/>';
function icon(id, night) {
  let b;
  if (id === 800) b = night ? MOON : SUN;
  else if (id === 801 || id === 802) b = `<g transform="translate(-8 -6) scale(.7)">${night ? MOON : SUN}</g><g transform="translate(4 6)">${CLOUD}</g>`;
  else if (id >= 200 && id < 300) b = `${CLOUD}<path class="i-bolt" d="M34 38l-8 14h7l-3 10 12-16h-7z"/>`;
  else if (id >= 300 && id < 600) b = `${CLOUD}<path class="i-drop" d="M24 47l-2 7M34 47l-2 7M44 47l-2 7"/>`;
  else if (id >= 600 && id < 700) b = `${CLOUD}<circle class="i-snow" cx="24" cy="51" r="2.6"/><circle class="i-snow" cx="34" cy="55" r="2.6"/><circle class="i-snow" cx="44" cy="51" r="2.6"/>`;
  else if (id >= 700 && id < 800) b = '<path class="i-mist" d="M12 22h40M16 32h36M12 42h40"/>';
  else b = CLOUD;
  return `<svg class="wx" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${b}</svg>`;
}
function sky(id, n) {
  if (id >= 200 && id < 300) return 'storm';
  if (id >= 300 && id < 600) return 'rain';
  if (id >= 600 && id < 700) return 'snow';
  if (id >= 700 && id < 800) return 'mist';
  if (id === 800) return n ? 'clear-night' : 'clear-day';
  return 'clouds';
}

/* Network */
async function get(path) {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 10000);
  try {
    const r = await fetch(API + path, { signal: ac.signal });
    if (!r.ok) { const e = new Error('http'); e.status = r.status; throw e; }
    return await r.json();
  } finally { clearTimeout(to); }
}
function errText(e) {
  if (e && e.status === 401) return 'OpenWeather did not accept the key. A brand-new key can take up to a couple of hours to start working.';
  if (e && e.status === 429) return 'Too many requests in a short time. Wait a minute, then try again.';
  if (!navigator.onLine) return 'You are offline, and this place has not been saved on this device yet.';
  return 'Could not reach OpenWeather. Check your connection, then try again.';
}

/* Views */
function panel(title, text, extra = '') {
  hero.innerHTML = `<div class="panel"><h1>${esc(title)}</h1><p>${esc(text)}</p>${extra}</div>`;
  tiles.replaceChildren(); days.replaceChildren();
}
const QUICK = [['Lagos', 6.5244, 3.3792], ['Abuja', 9.0765, 7.3986], ['Port Harcourt', 4.8156, 7.0498], ['London', 51.5072, -0.1276], ['New York', 40.7128, -74.006]];
function empty(note) {
  panel('Check the weather', note || 'Search for a city, or use your location.',
    `<div class="quick">${QUICK.map((q, i) => `<button class="btn txt" type="button" data-q="${i}">${q[0]}</button>`).join('')}</div>`);
}
function skeleton() {
  hero.innerHTML = '<div class="sk sk-a"></div><div class="sk sk-b"></div><div class="sk sk-c"></div>';
  tiles.innerHTML = days.innerHTML = '<div class="sk2"></div>';
}
function dailies(fc) {
  const tz = fc.city.timezone, map = new Map();
  for (const it of fc.list) {
    const d = new Date((it.dt + tz) * 1000), k = d.toISOString().slice(0, 10), h = d.getUTCHours();
    const g = map.get(k) || { k, d, lo: 1e9, hi: -1e9, pop: 0, best: null, dist: 99 };
    g.lo = Math.min(g.lo, it.main.temp_min); g.hi = Math.max(g.hi, it.main.temp_max); g.pop = Math.max(g.pop, it.pop || 0);
    if (Math.abs(h - 13) < g.dist) { g.dist = Math.abs(h - 13); g.best = it.weather[0]; }
    map.set(k, g);
  }
  return [...map.values()].slice(0, 5);
}
function render(d, stale) {
  const c = d.cur, w = c.weather[0], night = w.icon.endsWith('n'), tz = c.timezone, u = U();
  document.body.dataset.sky = sky(w.id, night);
  const name = place.name || c.name, sub = place.sub || c.sys.country || '';
  const t = r0(c.main.temp), when = new Date(d.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  $('#sr').textContent = `${name}: ${t} degrees, ${w.description}.`;
  hero.innerHTML = `<div class="hero-top"><div><p class="sub">${esc(sub)}</p><h1>${esc(name)}</h1></div>
    <div class="acts"><button id="save" class="btn txt" type="button"></button>${navigator.share ? '<button id="share" class="btn txt" type="button">Share</button>' : ''}</div></div>
    <div class="temp" aria-hidden="true"><span class="num" id="num">${t}</span><span class="deg">${u.t}</span><div class="hico">${icon(w.id, night)}</div></div>
    <p class="cond">${esc(cap(w.description))}. Feels like ${r0(c.main.feels_like)}°.</p>
    <p class="meta">${stale ? 'Offline. Showing data from ' : 'Updated '}${when}</p>`;
  setSave();
  const sh = $('#share'); if (sh) sh.onclick = () => navigator.share({ title: 'Harmattan', text: `${name}: ${t}${u.t}, ${w.description}`, url: location.href.split('?')[0] }).catch(() => {});
  if (!reduce && !stale && render.last !== pkey(place)) {
    const el = $('#num'), t0 = performance.now();
    const step = n => { const p = Math.min((n - t0) / 700, 1); el.textContent = r0(t * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  render.last = pkey(place);
  const wind = units === 'metric' ? c.wind.speed * 3.6 : c.wind.speed;
  const vis = units === 'metric' ? (c.visibility || 0) / 1000 : (c.visibility || 0) / 1609.34;
  const T = [['Feels like', r0(c.main.feels_like) + '°'], ['Humidity', c.main.humidity + '%'], ['Wind', `${r0(wind)} ${u.w} ${compass(c.wind.deg || 0)}`],
    ['Pressure', c.main.pressure + ' hPa'], ['Sunrise', clock(c.sys.sunrise, tz)], ['Sunset', clock(c.sys.sunset, tz)], ['Visibility', vis.toFixed(1) + ' ' + u.v]];
  tiles.innerHTML = T.map(([a, b]) => `<div class="tile"><span>${a}</span><b>${esc(b)}</b></div>`).join('');
  const ds = dailies(d.fc), lo = Math.min(...ds.map(x => x.lo)), hi = Math.max(...ds.map(x => x.hi)), span = Math.max(hi - lo, 1);
  const today = new Date((c.dt + tz) * 1000).toISOString().slice(0, 10);
  days.innerHTML = ds.map((x, i) => `<div class="day"><div>${x.k === today ? 'Today' : x.d.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' })}${x.pop >= .2 ? `<small>${r0(x.pop * 100)}% rain</small>` : ''}</div>
    <div>${icon(x.best.id, false)}</div><span class="lo">${r0(x.lo)}°</span><div class="track"><div class="fill" data-i="${i}"></div></div><span class="hi">${r0(x.hi)}°</span></div>`).join('');
  days.querySelectorAll('.fill').forEach(f => { const x = ds[+f.dataset.i]; f.style.left = ((x.lo - lo) / span * 100) + '%'; f.style.width = Math.max((x.hi - x.lo) / span * 100, 6) + '%'; });
}
async function load(p, force) {
  const id = ++seq; place = p; store.set('place', p); skeleton();
  const k = `wx:${pkey(p)}:${units}`, c = store.get(k, null);
  if (c && !force && Date.now() - c.t < 6e5) { render(c, false); return; }
  if (!KEY) { if (c) { render(c, true); return; } panel('This copy has no weather key', 'The owner needs to add the OPENWEATHER_API_KEY secret on GitHub and deploy again.'); return; }
  try {
    const q = `lat=${p.lat}&lon=${p.lon}&units=${units}&appid=${KEY}`;
    const [cur, fc] = await Promise.all([get('/data/2.5/weather?' + q), get('/data/2.5/forecast?' + q)]);
    if (id !== seq) return;
    if (!p.name) { p.name = cur.name; p.sub = cur.sys.country || ''; store.set('place', p); }
    const d = { t: Date.now(), cur, fc }; store.set(k, d); render(d, false);
  } catch (e) {
    if (id !== seq) return;
    if (c) render(c, true);
    else panel('Could not load the weather', errText(e), '<div class="quick"><button class="btn txt" type="button" data-act="retry">Try again</button></div>');
  }
}

/* Saved cities */
function setSave() {
  const b = $('#save'); if (!b || !place) return;
  const on = saved.some(s => pkey(s) === pkey(place));
  b.textContent = on ? 'Saved' : 'Save city'; b.setAttribute('aria-pressed', on);
  b.onclick = () => {
    saved = on ? saved.filter(s => pkey(s) !== pkey(place)) : [...saved, { name: place.name, sub: place.sub, lat: place.lat, lon: place.lon }];
    store.set('saved', saved); renderSaved(); setSave();
  };
}
function renderSaved() {
  $('#saved').innerHTML = saved.map((s, i) => `<li><button type="button" data-i="${i}">${esc(s.name)}</button><button class="x" type="button" data-r="${i}" aria-label="Remove ${esc(s.name)}">×</button></li>`).join('');
  $('#savedsec').hidden = !saved.length;
}
$('#saved').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.r) { saved.splice(+b.dataset.r, 1); store.set('saved', saved); renderSaved(); setSave(); }
  else if (b.dataset.i) load({ ...saved[+b.dataset.i] });
});
hero.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.q) { const q = QUICK[+b.dataset.q]; load({ name: q[0], sub: '', lat: q[1], lon: q[2] }); }
  if (b.dataset.act === 'retry' && place) load(place, true);
});

/* Search */
const input = $('#q'), res = $('#res');
const closeRes = () => { res.hidden = true; res.replaceChildren(); };
async function search(q) {
  if (!KEY) { res.innerHTML = '<li class="none">Search needs a weather key. See the message above.</li>'; res.hidden = false; return; }
  try {
    const r = await get(`/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=5&appid=${KEY}`);
    if (input.value.trim() !== q) return;
    res.innerHTML = r.length ? r.map((x, i) => `<li><button type="button" data-i="${i}">${esc(x.name)}, ${esc(x.state ? x.state + ', ' : '')}${esc(x.country)}</button></li>`).join('') : '<li class="none">No matching city. Check the spelling.</li>';
    res._r = r; res.hidden = false;
  } catch (e) { res.innerHTML = `<li class="none">${esc(errText(e))}</li>`; res.hidden = false; }
}
let timer;
input.addEventListener('input', () => { clearTimeout(timer); const q = input.value.trim(); if (q.length < 3) { closeRes(); return; } timer = setTimeout(() => search(q), 350); });
$('#search').addEventListener('submit', e => { e.preventDefault(); const q = input.value.trim(); if (q) search(q); });
res.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const x = res._r[+b.dataset.i]; closeRes(); input.value = '';
  load({ name: x.name, sub: (x.state ? x.state + ', ' : '') + x.country, lat: +x.lat.toFixed(3), lon: +x.lon.toFixed(3) });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeRes(); });
document.addEventListener('click', e => { if (!e.target.closest('#search')) closeRes(); });

/* Controls */
function locate(auto) {
  if (!navigator.geolocation) { empty('Location is not available here. Search for a city instead.'); return; }
  skeleton();
  navigator.geolocation.getCurrentPosition(p => load({ name: '', sub: '', lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }),
    () => { if (place) load(place); else empty('Location is off. Search for a city, or allow location in your browser settings.'); },
    { timeout: 8000, maximumAge: 600000 });
}
$('#loc').onclick = () => locate(false);
function setUnits() { const b = $('#units'); b.textContent = U().t; b.setAttribute('aria-pressed', units === 'imperial'); b.setAttribute('aria-label', units === 'metric' ? 'Switch to Fahrenheit' : 'Switch to Celsius'); }
$('#units').onclick = () => { units = units === 'metric' ? 'imperial' : 'metric'; store.set('units', units); setUnits(); if (place) load(place); };
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t); } catch {} };

/* Toast, network state, install, updates */
function toast(msg, label, fn) {
  const t = $('#toast'); t.replaceChildren(document.createTextNode(msg));
  if (label) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; t.append(b); }
  t.hidden = false;
}
const net = () => { $('#net').hidden = navigator.onLine; };
addEventListener('online', () => { net(); if (place) load(place); }); addEventListener('offline', net);
let dip = null; const ib = $('#install');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); dip = e; ib.hidden = false; });
ib.onclick = async () => { if (!dip) return; dip.prompt(); await dip.userChoice.catch(() => {}); dip = null; ib.hidden = true; };
addEventListener('appinstalled', () => { ib.hidden = true; });
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (/iphone|ipad/i.test(navigator.userAgent) && !standalone) $('#ios').hidden = false;
if ('serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      const ask = w => toast('A new version is ready.', 'Refresh', () => w.postMessage('SKIP_WAITING'));
      if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
    }).catch(() => {});
    let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!done) { done = true; location.reload(); } });
  });
}

/* Start */
setUnits(); renderSaved(); net();
if (/[?&]locate=1/.test(location.search)) locate(false);
else if (place) load(place);
else locate(true);
})();
