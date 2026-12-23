// Starts the app and runs the four screens: ticket office, ride, race and years.
import { MILES, lonlat, sun, sky, clamp, lerp, cityLight } from './geo.js';
import { World } from './world.js';
import { Train, lookFor, toneFor } from './train.js';
import { WindowView } from './windowview.js';
import { Sound } from './audio.js';
import { Trip } from './trip.js';

const $ = id => document.getElementById(id), B = document.body, el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const num = n => Math.round(n).toLocaleString('en-US'), dur = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ` ${r} min` : ''}` : `${r} min`; };
const plate = p => `../passenger-rail-atlas-plate-${p}.html`, phone = () => innerWidth <= 760, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COLOR = { past: [224, 166, 74], now: [98, 169, 242], next: [79, 211, 160] }, css = c => `rgb(${c})`;
const DARK = [16, 22, 30];
const CITY = [['NYP', 'New York'], ['CHI', 'Chicago'], ['NOL', 'New Orleans'], ['LAX', 'Los Angeles'], ['SEA', 'Seattle'], ['EMY', 'San Francisco Bay'], ['ATL', 'Atlanta'], ['DEN', 'Denver'], ['MSP', 'St. Paul'], ['KCY', 'Kansas City'], ['DAL', 'Dallas'], ['CLE', 'Cleveland'], ['OMA', 'Omaha'], ['STL', 'St. Louis'], ['MIA', 'Miami'], ['BOS', 'Boston'], ['SLC', 'Salt Lake City'], ['ELP', 'El Paso'], ['WAS', 'Washington']];

let D, world, win, S = {}, mode = 'load', view = 'follow', time = 0, doy = 172, tab = 'now';
const sound = new Sound(), lc = $('labels'), lx = lc.getContext('2d');

// ---------- start ----------
const get = async (u, k) => { const r = await fetch('data/' + u); if (!r.ok) throw Error(u); return k === 'b' ? r.arrayBuffer() : r.json(); };
const pic = u => new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = () => n(Error(u)); i.src = 'data/' + u; });
async function boot() {
  let done = 0; const jobs = [get('height.bin', 'b'), get('tracks.bin', 'b'), get('index.json'), get('stations.json'), get('stories.json'), pic('ground.jpg'), pic('night.jpg'), pic('water.png')];
  jobs.forEach(j => j.then(() => { $('pct').textContent = ` ${Math.round(++done / jobs.length * 100)}%`; }, () => {}));
  const [h, tracks, index, stations, text, ground, night, water] = await Promise.all(jobs); await document.fonts?.ready;
  D = { index, stations, text, ride: Object.fromEntries(index.rides.map(r => [r.id, r])) }; const data = { height: new Uint16Array(h), tracks, index, ground, night, water };
  world = new World($('map'), data); win = new WindowView($('win'), data);
  const f = index.feed; $('feed').textContent = `the version of ${new Date(+f.slice(0, 4), f.slice(4, 6) - 1, +f.slice(6)).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
  ui(); addEventListener('hashchange', route); await route(); let last = performance.now();
  const loop = n => { const dt = Math.min(.1, (n - last) / 1000); last = n; frame(dt); requestAnimationFrame(loop); };
  if (!/[?&]still/.test(location.search)) requestAnimationFrame(loop); window.app = { frame, world, get S() { return S; }, D, setView, board };
}
async function route() {
  const [k, v] = location.hash.slice(1).split('='); 
  if (k === 'ride' && D.ride[v]) await board(v); else if (k === 'race' && D.text.races[v]) await race(+v); else if (k === 'years') years(+v || 1830); else office(k === 'tab' ? v : tab);
}
const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
const rideCache = {}; const load = id => rideCache[id] ??= get(`rides/${id}.json`).then(m => Object.assign({}, D.ride[id], m)).catch(e => { delete rideCache[id]; throw e; });
function leave() { S.train?.dispose(); world.setRoute(null); S = {}; $('card').classList.remove('on'); $('win').getContext('2d').clearRect(0, 0, 9999, 9999); B.dataset.view = ''; world.u.uDim.value = 1; }
const screen = m => { mode = m; B.dataset.screen = m; world.resize(); };

// ---------- ticket office ----------
function office(t) {
  leave(); screen('office'); S = { year: 1830, hold: 0 }; tab = ['past', 'now', 'next', 'race', 'years'].includes(t) ? t : 'now'; counter(); frameAll();
}
function frameAll(tilt = .42) {
  const m = phone() ? { t: 44, l: 4, r: 4, b: innerHeight * (mode === 'office' ? .66 : .56) } : { l: mode === 'office' ? 430 : 400 };
  world.fit(40, 40, 960, 600, m, tilt);
}
function ticket(r, sub) {
  const b = el('button', 'ticket', `<b>${r.name}</b><i>${sub ?? r.sub ?? `${r.a} to ${r.b}`}</i><span class="m"><span>${r.year === 2026 || r.era === 'next' ? '' : r.year + ' &nbsp; '}${dur(r.mins)}</span><span>${num(r.miles)} miles</span>${/^(cardinal|sunset)/.test(r.id) ? `<span>${r.days} days a week</span>` : ''}</span>${r.status && r.era === 'next' ? `<span class="st">${r.status}</span>` : ''}`);
  b.type = 'button'; b.dataset.era = r.era; b.onclick = () => go('ride=' + r.id); return b;
}
function counter() {
  const c = $('counter'), F = D.text.featured; c.textContent = ''; c.scrollTop = 0; for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', b.dataset.tab === tab);
  const p = t => c.append(el('p', '', t));
  if (tab === 'past') { p('Six trains you can no longer ride.'); for (const i of F.past) c.append(ticket(D.ride[i])); }
  if (tab === 'now') {
    const box = el('div', 'seasons', '<label for="sea">Time of year</label>'), s = el('select'); s.id = 'sea'; for (const [v, n] of [[172, 'Early summer'], [265, 'Fall'], [355, 'Winter'], [80, 'Spring']]) s.append(new Option(n, v, false, v === doy)); s.onchange = () => { doy = +s.value; }; box.append(s, el('span', '', 'sets the daylight')); c.append(box);
    for (const i of F.now) c.append(ticket(D.ride[i]));
    const k = el('div', 'pick', '<label for="all">Every other train on the timetable</label>'), a = el('select'); a.id = 'all'; a.append(new Option('Choose a train', '')); D.index.rides.filter(r => r.era === 'now').sort((x, y) => (x.name + x.a).localeCompare(y.name + y.a)).forEach(r => a.append(new Option(`${r.name}: ${r.a} to ${r.b}`, r.id))); a.onchange = () => a.value && go('ride=' + a.value); k.append(a); c.append(k);
  }
  if (tab === 'next') { p('Lines being built, planned or only studied. Each ticket says where the project stands.'); for (const i of F.next) c.append(ticket(D.ride[i])); }
  if (tab === 'race') { p('Two or more trains leave at the same moment. Watch the clock.'); D.text.races.forEach((r, i) => { const b = el('button', 'ticket', `<b>${r.title}</b><i>${r.runs.map(x => `${D.ride[x[0]].name.replace(/ \(.*/, '')}${D.ride[x[0]].era === 'past' ? ' ' + D.ride[x[0]].year : ''}`).join(' against ')}</i><span class="st">${r.note}</span>`); b.type = 'button'; b.dataset.era = D.ride[r.runs[0][0]].era; b.onclick = () => go('race=' + i); c.append(b); }); }
  if (tab === 'years') { p('Watch the network grow from 23 miles to 254,000 and then shrink. Start anywhere.'); for (const y of D.text.years) { const b = el('button', 'ticket', `<b>${y[0] >= 2027 ? 'Next' : `${y[0]} to ${y[1]}`}</b><i>${y[2]}</i>`); b.type = 'button'; b.dataset.era = y[0] >= 2027 ? 'next' : y[1] === 2026 ? 'now' : 'past'; b.onclick = () => go('years=' + y[0]); c.append(b); } }
}

// ---------- ride ----------
async function board(id) {
  const m = await load(id); leave(); const trip = new Trip(m); B.dataset.era = m.era; view = view === 'map' ? 'follow' : view;
  const y0 = m.era === 'next' ? 2030 : m.year;
  S = { m, trip, t: 0, play: true, rate: 1, y0, year: y0, col: COLOR[m.era], tone: toneFor(m), train: new Train(world, lookFor(m)), stories: (D.text.stories[id] || []).map(s => ({ s: s[0], t: s[1], x: s[2], p: s[3] })), base: m.mins / (110 + m.mins / 14), card: null, log: [], recent: null, gone: -99, resume: false, side: 1, zoom: 1, spin: 0, seen: -1, lastS: -1, az: null, idle: 0 };
  if (id.startsWith('coast-starlight')) S.side = id.endsWith('-a') ? 1 : -1; if (id === 'lake-shore-limited-a') S.side = -1; if (id === 'california-zephyr-a' || id === 'century-1938') S.side = -1;
  const line = []; for (let i = 0, k = Math.ceil(trip.len / .6); i <= k; i++) line.push(...trip.soft(trip.len * i / k)); world.setRoute(line, S.col); $('tname').textContent = m.name.replace(/ \(.*/, ''); $('tline').textContent = `${m.a} to ${m.b}${m.era === 'past' ? `, ${m.year}` : m.era === 'next' ? ', proposed' : ''}`;
  const k = $('ticks'); k.textContent = ''; S.bar = el('u'); k.append(S.bar); for (const q of trip.st) { const i = el('i'); i.style.left = q.s / trip.len * 100 + '%'; k.append(i); } for (const q of S.stories) { const i = el('i', 's'); i.style.left = q.s / trip.len * 100 + '%'; k.append(i); }
  $('ryear').value = y0; $('yearbox').classList.remove('on'); $('yr').setAttribute('aria-expanded', false); $('rate').innerHTML = '1&times;'; $('play').textContent = 'Pause';
  screen('ride'); setView(view); const p = trip.at(0), q = trip.at(1); S.az = Math.atan2(q[0] - p[0], -(q[1] - p[1])); Object.assign(world.v, { x: p[0], z: p[1], d: calm ? 30 : 150, az: S.az, tilt: .5 }); sizeDesk(); sound.horn(m.era, m.year);
  notes(); if (m.est || m.status) tell({ s: -1, t: 'About this trip', x: [m.status, m.est].filter(Boolean).join(' ') }, 12);
}
function setView(v) { view = v; B.dataset.view = v; for (const b of document.querySelectorAll('[data-view]')) if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', b.dataset.view === v); S.free = false; if (v === 'map') fitRide(); world.resize(); }
function box(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; }
function fitRide() { world.fit(...box(S.trip.p), { t: 90, b: $('desk').offsetHeight + (phone() ? 30 : 20), l: 30, r: phone() ? 30 : 60 }, .4); }
const sizeDesk = () => document.documentElement.style.setProperty('--desk', $('desk').offsetHeight + 'px');
// Messages. Each one is kept in S.log, in route order, so it can be opened again. The timer runs only while the train is moving.
const readTime = c => 6 + (c.x || '').split(' ').length / 2.8;
function keep(c) { const i = S.log.findIndex(k => k.t === c.t && Math.abs(k.s - c.s) < 1); if (i < 0) { S.log.push(c); S.log.sort((a, b) => a.s - b.s); notes(); } else S.log[i] = c; }
function tell(c, sec) { keep(c); show(c, sec); }
function show(c, sec, pin) {
  const k = $('card'), i = S.log.findIndex(q => q.t === c.t && q.s === c.s), n = S.log.length; S.card = { ...c, until: sec, full: sec, pin }; if (i >= 0) S.recent = S.log[i];
  k.innerHTML = `<button class="cx" type="button" aria-label="Close">&times;</button><h3>${c.t}</h3>${c.x ? `<p>${c.x}</p>` : ''}${c.l ? `<ul>${c.l.map(i => `<li>${i}</li>`).join('')}</ul>` : ''}${c.p ? `<a href="${plate(c.p)}" target="_blank" rel="noopener">See Plate ${c.p.replace('-', '.')}</a>` : ''}${pin && n > 1 ? `<div class="cn"><button type="button" ${i > 0 ? '' : 'disabled'}>Earlier</button><span>${i + 1} of ${n}</span><button type="button" ${i < n - 1 ? '' : 'disabled'}>Later</button></div>` : ''}${pin ? '' : '<i class="ct"></i>'}`;
  k.querySelector('.cx').onclick = () => hide(); if (pin && n > 1) { const [a, b] = k.querySelectorAll('.cn button'); a.onclick = () => show(S.log[i - 1], 0, true); b.onclick = () => show(S.log[i + 1], 0, true); } k.classList.add('on'); $('notes').setAttribute('aria-expanded', !!pin);
}
function hide(resume = true) { const c = S.card; $('card').classList.remove('on'); S.card = null; $('notes').setAttribute('aria-expanded', false); if (c?.pin && S.resume && resume && !S.over) { S.play = true; $('play').textContent = 'Pause'; } if (c?.pin) S.resume = false; }
function openNotes() {   // opening the messages stops the train; closing them starts it again if it was moving
  if (S.card?.pin) return hide(); S.resume = S.play && !S.over; S.play = false; if (!S.over) $('play').textContent = 'Play';
  show(S.recent || S.log.at(-1) || { s: -2, t: 'No messages yet', x: 'Notes about places and stations collect here as you ride.' }, 0, true);
}
function notes() { $('notes').textContent = S.log.length ? `Notes (${S.log.length})` : 'Notes'; }
function stopCard(q) {
  const s = D.stations[q.code]; if (!s) return; const l = [], now = S.m.era === 'now';
  if (now && s.r) l.push(`${num(s.r)} riders in fiscal 2025`); if (now && s.t) l.push(`${s.t} Amtrak ${s.t === 1 ? 'train' : 'trains'} on a typical weekday`);
  if (s.f && s.f <= S.m.year) l.push(`First track nearby by about ${s.f}`); if (s.l >= 5 && S.m.year > 1950) l.push(`${num(s.l)} miles of track within 25 miles ${S.m.era === 'past' ? 'would be gone by today' : 'are gone'}`);
  if (!l.length) return; const c = { s: q.s, t: s.n, l, stop: true }; S.card ? keep(c) : tell(c, 6);
}
function ride(dt) {
  const { trip, m } = S; let r = S.play ? S.base * S.rate * (view === 'window' ? .45 : 1) : 0; const c0 = trip.state(S.t);
  if (S.card && !S.card.stop && !S.scrub) r *= .2; if (c0.stop && S.play) { const w = trip.st[c0.i].dep - trip.st[c0.i].arr, left = trip.st[c0.i].dep - S.t; if (left > 0) r = Math.max(r, w / 2.6 * S.rate); }
  if (S.play && !S.scrub) { const n = Math.min(trip.t1, S.t + r * dt); S.t = c0.stop && c0.i < trip.st.length - 1 && S.t < trip.st[c0.i].dep ? Math.min(n, trip.st[c0.i].dep + 1e-3) : n; }
  const q = trip.state(S.t), p = trip.soft(q.s), f = trip.soft(q.s + .9), b = trip.soft(q.s - .9), h = Math.hypot(f[0] - b[0], f[1] - b[1]) || 1, hx = (f[0] - b[0]) / h, hz = (f[1] - b[1]) / h;
  // cards
  if (S.card && !S.card.pin && S.play && (S.card.until -= dt) < 0) { S.gone = time; hide(); } if (S.card && !S.card.pin) { const b = $('card').querySelector('.ct'); if (b) b.style.width = clamp(S.card.until / S.card.full, 0, 1) * 100 + '%'; }
  if (!S.scrub && !(S.card && (S.card.pin || !S.card.stop))) { const n = S.stories.find(k => !k.done && k.s <= q.s + .05); if (n) { n.done = true; tell(n, readTime(n)); } }
  if (q.stop && S.seen !== q.i && !S.scrub) { S.seen = q.i; if (q.i > 0 && S.trip.st[q.i].s > S.lastS - 1) stopCard(trip.st[q.i]); } if (!q.stop && S.wasStop && q.i > 0) sound.horn(m.era, m.year); S.wasStop = q.stop; S.lastS = q.s;
  if (S.t >= trip.t1 && !S.over && !S.card && !S.stories.some(k => !k.done)) { S.over = true; S.play = false; $('play').textContent = 'Ride again'; }
  // light
  const [lon, lat] = lonlat(p[0], p[1]), u = m.utc + S.t - (doy > 70 && doy < 305 && m.year > 1966 ? 60 : 0), [alt, az] = sun(lon, lat, ((u % 1440) + 1440) % 1440, doy); let k = sky(alt); if (view === 'map') k = sky(Math.max(alt, 14));
  world.light(k, view === 'map' && alt < 14 ? 300 : az, S.year, S.tone, view === 'map' ? DARK : null); world.u.uCity.value = cityLight(S.year); world.u.uYear.value = S.year; world.u.uProg.value = q.s;
  // camera
  const ahead = trip.at(q.s + 6), hd = Math.atan2(ahead[0] - p[0], -(ahead[1] - p[1])); if (Math.hypot(ahead[0] - p[0], ahead[1] - p[1]) > .5) { let a = (hd - S.az) % 6.2832; if (a > Math.PI) a -= 6.2832; if (a < -Math.PI) a += 6.2832; S.az += a * (1 - Math.exp(-dt * .9)); }
  if (view !== 'map') { const d = (phone() ? 24 : 20) * S.zoom, z = S.az + S.spin, back = d * (phone() ? .16 : 0); Object.assign(world.to, { x: p[0] - Math.sin(z) * back, z: p[1] + Math.cos(z) * back, d, az: z, tilt: 1.19 }); world.step(dt, S.scrub || calm ? 30 : 3.2); } else world.step(dt, 3);
  S.train.place(trip.soft, q.s, trip.len, view === 'map' ? world.v.d * .016 : world.v.d * .038, dt, q.mph > 3 && S.play);
  if (view === 'window') win.draw(world, { x: p[0], z: p[1], hx, hz, side: S.side, sky: k, sunAz: az, year: S.year, mph: S.play ? q.mph : 0, id: m.id, era: m.era, dt }); else { world.render(time); labels(q, p); }
  sound.run(S.play ? q.mph : 0, m.era, m.year, view === 'window');
  // board
  const c = trip.clock(S.t); set('clock', `${c.text}`); set('tzl', m.mins > 600 || c.day > 1 ? phone() ? `Day ${c.day}` : `Local time, day ${c.day}` : 'Local time'); set('mph', Math.round(q.mph)); set('elev', num(Math.round(world.low(p[0], p[1]) * 3.28084 / 50) * 50));
  const N = trip.st[Math.min(q.i + 1, trip.st.length - 1)], nm = x => D.stations[x.code]?.n || x.code; set('nx', q.stop ? `<b>${nm(trip.st[q.i])}</b>` : `Next: <b>${nm(N)}</b>`, 1); set('left', S.over ? 'Arrived' : `${num((trip.len - q.s) / trip.len * m.miles)} miles to go`);
  if (!S.scrub) $('scrub').value = S.t / trip.t1 >= 1 ? 1000 : q.s / trip.len * 1000; S.bar.style.width = q.s / trip.len * 100 + '%'; set('ryl', S.year >= 2027 ? 'Proposed' : S.year);
}
const last = {}; function set(id, v, h) { v = String(v); if (last[id] === v) return; last[id] = v; if (h) $(id).innerHTML = v; else $(id).textContent = v; }

// ---------- labels drawn over the map ----------
function clean() { const r = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; if (lc.width !== (w * r | 0) || lc.height !== (h * r | 0)) { lc.width = w * r; lc.height = h * r; } lx.setTransform(r, 0, 0, r, 0, 0); lx.clearRect(0, 0, w, h); lx.lineJoin = 'round'; }
function put(items) {
  const used = []; for (const e of items) {
    const [t, x, y, o = {}] = e, z = o.size || 13; lx.font = `${o.w || 600} ${z}px "Public Sans",sans-serif`; const w = lx.measureText(t).width, X = x + 9 + w > innerWidth - 6 ? x - 9 - w : x + 9, b = [X - 4, y - z, X + w + 4, y + z * .5]; if (y < 0 || y > innerHeight || x < 0 || x > innerWidth || used.some(u => u[0] < b[2] && u[2] > b[0] && u[1] < b[3] && u[3] > b[1])) continue; used.push(b);
    if (!o.nodot) { lx.fillStyle = '#10161e'; lx.beginPath(); lx.arc(x, y - 4, 4.6, 0, 7); lx.fill(); lx.fillStyle = o.dot || '#fff'; lx.beginPath(); lx.arc(x, y - 4, 3, 0, 7); lx.fill(); }
    lx.lineWidth = 3.5; lx.strokeStyle = 'rgba(12,17,24,.8)'; lx.strokeText(t, X, y); lx.fillStyle = o.c || '#fff'; lx.fillText(t, X, y);
  }
}
function labels(q, p) {
  clean(); const T = S.trip.st, L = [], far = view === 'map' ? 1e9 : world.v.d * 2.6, rank = i => i === q.i + 1 ? 0 : i === 0 || i === T.length - 1 ? 1 : 2; 
  T.map((s, i) => [s, i]).sort((a, b) => rank(a[1]) - rank(b[1]) || Math.abs(a[0].s - q.s) - Math.abs(b[0].s - q.s)).forEach(([s, i]) => { const a = S.trip.at(s.s); if (Math.hypot(a[0] - p[0], a[1] - p[1]) > far) return; const u = world.project(...a, .15); if (u) L.push([(D.stations[s.code]?.n || '').replace(/, [A-Z]{2}$/, ''), u[0], u[1] + 4, { size: rank(i) < 2 ? 14.5 : 12.5, w: rank(i) < 2 ? 700 : 500, dot: css(S.col) }]); }); put(L);
}
function cities() { const L = []; for (const [c, n] of CITY) { const s = D.stations[c]; if (!s) continue; const u = world.project(...s.p); if (u && (phone() || u[0] > 410)) L.push([n, u[0], u[1] + 4, { size: phone() ? 11 : 12.5 }]); } put(L); }

// ---------- race ----------
async function race(i) {
  const R = D.text.races[i], ms = await Promise.all(R.runs.map(r => load(r[0]))); leave(); B.dataset.era = 'now'; S = { R, i, t: 0, play: true, year: 2026, runs: ms.map((m, k) => ({ m, trip: new Trip(m, R.runs[k][1], R.runs[k][2]), col: COLOR[m.era] })) };
  if (S.runs.every((r, k) => k === 0 || r.col !== S.runs[k - 1].col) === false) { const seen = new Set(); for (const r of S.runs) { let c = r.col; while (seen.has(css(c))) c = c.map((v, k) => clamp(v + [90, 40, -10][k], 0, 255)); seen.add(css(c)); r.col = c; } }
  S.max = Math.max(...S.runs.map(r => r.trip.mins)); S.year = S.runs.some(r => r.m.era === 'next') ? 2030 : 2026; $('rt').textContent = R.title; $('rn').textContent = R.note; const L = $('lanes'); L.textContent = '';
  for (const r of S.runs) { const d = el('div', 'lane', `<b><span>${r.m.name.replace(/ \(.*/, '')}</span><span>${r.m.era === 'next' ? 'plan' : r.m.year}</span></b><div class="bar"><i></i></div><span class="w"></span>`); d.style.setProperty('--c', css(r.col)); L.append(d); r.bar = d.querySelector('i'); r.w = d.querySelector('.w'); }
  screen('race'); let P = []; for (const r of S.runs) P.push(...r.trip.p.filter((_, k) => { const c = r.trip.c[k >> 1]; return c >= r.trip.s0 && c <= r.trip.s1; })); world.fit(...box(P), phone() ? { t: 30, b: innerHeight * .6, l: 24, r: 90 } : { l: 440, r: 120, t: 60, b: 60 }, .35); if (calm) world.v = { ...world.to }; $('rp').textContent = 'Pause';
}
function racing(dt) {
  if (S.play) S.t = Math.min(S.max, S.t + S.max / 48 * dt); if (S.t >= S.max && S.play) { S.play = false; $('rp').textContent = 'Run again'; } set('rc', dur(S.t)); 
  world.light(sky(28), 300, 2026, 0, DARK); world.u.uYear.value = S.year; world.u.uCity.value = 1; world.u.uDim.value = .62; world.step(dt, 3); world.render(time); clean(); const L = [];
  const line = (r, a, b, w, al) => { lx.beginPath(); let on = false; const n = Math.max(2, Math.ceil((b - a) / 2.5)); for (let i = 0; i <= n; i++) { const u = world.project(...r.trip.at(a + (b - a) * i / n), .3); if (!u) continue; on ? lx.lineTo(u[0], u[1]) : lx.moveTo(u[0], u[1]); on = true; } lx.globalAlpha = al; lx.lineWidth = w; lx.strokeStyle = css(r.col); lx.stroke(); lx.globalAlpha = 1; };
  for (const r of S.runs) line(r, r.trip.s0, r.trip.s1, 2, .55);
  for (const r of S.runs) { const T = r.trip, t = Math.min(S.t, T.mins), s = T.state(T.t0 + t).s, f = clamp((s - T.s0) / (T.s1 - T.s0), 0, 1); if (s > T.s0) line(r, T.s0, s, 4.5, 1); r.bar.style.width = f * 100 + '%'; const w = t >= T.mins ? `Arrived in ${dur(T.mins)}` : `${num(f * T.m.miles * (T.s1 - T.s0) / T.len)} of ${num(T.m.miles * (T.s1 - T.s0) / T.len)} miles`; if (r.last !== w) { r.w.textContent = r.last = w; r.w.classList.toggle('won', t >= T.mins); } const u = world.project(...T.at(s), .3); if (u) { lx.fillStyle = '#10161e'; lx.beginPath(); lx.arc(u[0], u[1], 9, 0, 7); lx.fill(); lx.fillStyle = css(r.col); lx.beginPath(); lx.arc(u[0], u[1], 6.5, 0, 7); lx.fill(); } }
  const A = S.runs[0].trip, B0 = S.runs[1].trip; for (const [T, i] of [[A, A.i0], [A, A.i1], [B0, B0.i0], [B0, B0.i1]]) { const q = T.st[i], u = world.project(...T.at(q.s), .3); if (u) L.push([(D.stations[q.code]?.n || '').replace(/, [A-Z]{2}$/, ''), u[0], u[1] + 4, { size: 15, w: 700, nodot: true }]); } const N = new Set(); put(L.filter(l => !N.has(l[0]) && N.add(l[0])));
}

// ---------- years ----------
function years(y) { leave(); B.dataset.era = 'past'; S = { year: y, play: !calm && y < 2027, hold: 0 }; screen('years'); $('yrange').value = y; $('yplay').textContent = S.play ? 'Pause' : 'Play'; frameAll(.34); }
const milesAt = y => { const m = D.index.miles; if (y >= m[m.length - 1][0]) return m[m.length - 1][1]; let i = 0; while (m[i + 1][0] < y) i++; return lerp(m[i][1], m[i + 1][1], clamp((y - m[i][0]) / (m[i + 1][0] - m[i][0]), 0, 1)); };
function yearing(dt) {
  if (S.play) { S.year = Math.min(2030, S.year + dt * (S.year > 2026 ? 2 : 5)); if (S.year >= 2030) { S.play = false; $('yplay').textContent = 'Play'; } $('yrange').value = S.year; }
  const y = Math.floor(S.year), Y = D.text.years.find(k => y >= k[0] && y <= k[1]) || D.text.years.at(-1), next = y >= 2027; set('ybig', next ? 'Next' : y); set('yt', Y[2]); set('yp', Y[3]); set('ym', next ? '' : `About ${num(Math.round(milesAt(y) / (y < 1845 ? 1 : 1000)) * (y < 1845 ? 1 : 1000))} miles of railroad in use`); if (S.ye !== Y) { S.ye = Y; $('ylink').href = plate(Y[4]); $('ylink').textContent = `Open Plate ${Y[4].replace('-', '.')}`; B.dataset.era = next ? 'next' : y > 2008 ? 'now' : 'past'; }
  backdrop(dt); clean(); cities();
}
function backdrop(dt) { const dusk = sky(24); world.light(dusk, 300, S.year, clamp((1960 - S.year) / 60, 0, .8), DARK); world.u.uYear.value = S.year; world.u.uCity.value = cityLight(S.year); world.u.uDim.value = .72; world.step(dt, 2.5); world.render(time); }
function waiting(dt) { if (calm) S.year = 2026; else if (S.year < 2030) S.year += dt * 9; else if ((S.hold += dt) > 6) { S.year = 1830; S.hold = 0; } backdrop(dt); clean(); if (S.year > 1840) { lx.font = `800 ${phone() ? 34 : 54}px "Big Shoulders"`; lx.fillStyle = 'rgba(255,255,255,.88)'; lx.textAlign = 'right'; lx.fillText(S.year >= 2027 ? 'Next' : Math.floor(S.year), innerWidth - 18, phone() ? 44 : innerHeight - 26); lx.textAlign = 'left'; } }

let slow = 0;
function frame(dt) {
  time += dt; if (dt > .05) slow++; else slow = Math.max(0, slow - .5); if (slow > 45 && world.gl.getPixelRatio() > .8) { world.gl.setPixelRatio(world.gl.getPixelRatio() * .75); world.resize(); slow = 0; }
  if (mode === 'ride') ride(dt); else if (mode === 'race') racing(dt); else if (mode === 'years') yearing(dt); else if (mode === 'office') waiting(dt);
}

// ---------- controls ----------
function ui() {
  for (const b of document.querySelectorAll('.tabs button')) b.onclick = () => { tab = b.dataset.tab; counter(); history.replaceState(null, '', '#tab=' + tab); };
  $('about').onclick = () => $('real').showModal(); const home = () => { sound.on && ($('snd').setAttribute('aria-pressed', false), sound.toggle()); go('tab=' + tab); }; $('exit').onclick = $('rx').onclick = $('yx').onclick = home;
  const play = () => { if (S.card?.pin) hide(false); if (S.over) { S.over = false; S.log = []; S.recent = null; notes(); S.t = 0; S.lastS = -1; S.seen = -1; S.stories.forEach(s => s.done = false); S.play = true; } else S.play = !S.play; $('play').textContent = S.play ? 'Pause' : 'Play'; if (!S.play && !S.card && S.recent && time - S.gone < 6) show(S.recent, 5); }; $('play').onclick = play; $('notes').onclick = openNotes;
  $('rate').onclick = () => { S.rate = { 1: 2, 2: 4, 4: .5, .5: 1 }[S.rate]; $('rate').innerHTML = (S.rate === .5 ? '&frac12;' : S.rate) + '&times;'; };
  for (const b of document.querySelectorAll('.seg button')) b.onclick = () => setView(b.dataset.view); $('side').onclick = () => { S.side *= -1; }; $('snd').onclick = () => $('snd').setAttribute('aria-pressed', sound.toggle());
  $('yr').onclick = () => { const o = $('yearbox').classList.toggle('on'); $('yr').setAttribute('aria-expanded', o); sizeDesk(); if (view === 'map') fitRide(); }; $('ryear').oninput = e => { S.year = +e.target.value; };
  const sc = $('scrub'); sc.oninput = () => { S.scrub = true; S.over = false; S.t = S.trip.timeAt(sc.value / 1000 * S.trip.len); $('play').textContent = S.play ? 'Pause' : 'Play'; if (S.card) hide(false); }; sc.onchange = () => { S.scrub = false; const s = S.trip.state(S.t).s; S.lastS = s; S.stories.forEach(k => k.done = k.s < s - 1.5); const n = S.stories.find(k => Math.abs(k.s - s) < S.trip.len * .012); if (n) { n.done = true; tell(n, readTime(n)); } };
  $('rp').onclick = () => { if (S.t >= S.max) { S.t = 0; S.play = true; } else S.play = !S.play; $('rp').textContent = S.play ? 'Pause' : 'Play'; }; $('ra').onclick = () => { S.t = 0; S.play = true; $('rp').textContent = 'Pause'; };
  $('yplay').onclick = () => { if (S.year >= 2030) S.year = 1830; S.play = !S.play; $('yplay').textContent = S.play ? 'Pause' : 'Play'; }; $('yrange').oninput = e => { S.year = +e.target.value; S.play = false; $('yplay').textContent = 'Play'; };
  addEventListener('keydown', e => { if (e.target.matches('input,select,textarea,button,a') && e.key !== 'Escape' || $('real').open) return; if (e.key === ' ') { e.preventDefault(); ({ ride: $('play'), race: $('rp'), years: $('yplay') })[mode]?.click(); } if (e.key === 'Escape' && mode !== 'office') home(); if (mode === 'ride' && e.key === 'n') openNotes(); if (mode === 'ride' && '123'.includes(e.key)) setView(['follow', 'window', 'map'][e.key - 1]); });
  new ResizeObserver(sizeDesk).observe($('desk'));
  addEventListener('resize', () => { if (mode === 'office' || mode === 'years') frameAll(); if (mode === 'ride') { sizeDesk(); if (view === 'map' && !S.free) fitRide(); } });
  document.addEventListener('visibilitychange', () => { if (sound.on && sound.x) document.hidden ? sound.x.suspend() : sound.x.resume(); });
  // drag to turn (following the train) or to move the map; wheel or pinch to zoom
  const c = $('map'), P = new Map(); let gap = 0; const zoom = k => { if (mode === 'ride' && view === 'follow') S.zoom = clamp(S.zoom * k, .45, 9); else { world.to.d = clamp(world.to.d * k, 18, 3600); S.free = true; } };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
  c.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; return; } if (mode === 'ride' && view === 'follow') S.spin -= dx * .006; else { const k = world.v.d * .77 / innerHeight; world.to.x = clamp(world.to.x - dx * k, 0, 1000); world.to.z = clamp(world.to.z - dy * k, 0, 700); S.free = true; } };
  c.onpointerup = c.onpointercancel = e => { P.delete(e.pointerId); gap = 0; }; c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
}
boot().catch(e => { console.error(e); $('load').innerHTML = '<p style="padding:24px;max-width:22em;font:500 17px/1.5 Public Sans,sans-serif">The ride could not start. It needs a browser with WebGL, and it has to be opened from a website, not straight from a folder. <a href="../index.html">Back to the atlas</a></p>'; });
