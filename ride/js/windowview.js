// The view from a seat by the window. The skyline is traced from real elevation on that side of the train;
// ground color, water and city lights come from the map. Trees, buildings and poles close to the track are illustrative.
import { W, H, M, clamp, lerp, smooth, cityLight, rgb } from './geo.js';
const KM = 1000 / M, ER = 6371000 * 2, FOV = 76 * Math.PI / 180;
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const n1 = x => { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f)); };
const n2 = (x, y) => { const j = Math.floor(y), f = y - j; return lerp(n1(x + j * 57.3), n1(x + (j + 1) * 57.3), f * f * (3 - 2 * f)); };
const fbm = (x, y) => n2(x, y) * .5 + n2(x * 2.1, y * 2.1) * .27 + n2(x * 4.3, y * 4.3) * .15 + n2(x * 9, y * 9) * .08;
const ELECTRIC = /^(acela|northeast-regional|keystone|california-hsr|brightline-west|texas-hsr|cascadia-hsr)/;

export class WindowView {
  constructor(canvas, data) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.scroll = 0; this.wf = 0; this.gc = [120, 120, 90]; this.urban = 0;
    const px = (im, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
    this.ground = px(data.ground, 500, 314); this.night = px(data.night, 500, 314); this.water = px(data.water, W, H);
  }
  pick(a, x, y, w, h, ch = 0) { const i = clamp(x * w / W | 0, 0, w - 1), j = clamp(y * h / H | 0, 0, h - 1); return a[(j * w + i) * 4 + ch]; }
  /** st: x, z (map), hx, hz (unit heading), side (+1 right, -1 left), sky, sunAz, year, mph, id, era, dt */
  draw(world, st) {
    const cv = this.c, r = Math.min(devicePixelRatio || 1, 1.75), Wd = Math.round(cv.clientWidth * r), Hd = Math.round(cv.clientHeight * r); if (!Wd) return; if (cv.width !== Wd || cv.height !== Hd) { cv.width = Wd; cv.height = Hd; }
    const g = this.g, S = st.sky, k = Wd / 900, hor = Hd * .5, foc = Math.max(Wd, Hd * 1.1) / 2 / Math.tan(FOV / 2);
    this.scroll += st.mph * st.dt * st.side * 6;
    const px = -st.hz * st.side, pz = st.hx * st.side; // to the side of travel
    const sky = g.createLinearGradient(0, 0, 0, hor); sky.addColorStop(0, rgb(S.top)); sky.addColorStop(1, rgb(S.hor)); g.fillStyle = sky; g.fillRect(0, 0, Wd, Hd);
    const view = (Math.atan2(px, -pz) * 180 / Math.PI + 360) % 360;
    if (S.night > .5) { g.fillStyle = `rgba(255,255,255,${(S.night - .5) * 1.5})`; for (let i = 0; i < 130; i++) { const X = ((hash(i) * 2 - view / 90) % 2 + 2) % 2 * Wd; if (X < Wd) g.fillRect(X, hash(i + 500) ** 1.5 * hor * .95, 1.4 * k + hash(i + 9), 1.4 * k + hash(i + 9)); } }
    const da = ((st.sunAz - view + 540) % 360) - 180; if (Math.abs(da) < 55 && S.alt > -3 && S.alt < 40) { const X = Wd / 2 + Math.tan(da * Math.PI / 180) * foc, Y = hor - Math.tan(S.alt * Math.PI / 180) * foc, R = 26 * k, q = g.createRadialGradient(X, Y, 0, X, Y, R * 9); q.addColorStop(0, rgb([255, 246, 220], .95)); q.addColorStop(.09, rgb([255, 232, 180], .8)); q.addColorStop(.12, rgb(S.light, .32)); q.addColorStop(1, rgb(S.light, 0)); g.fillStyle = q; g.fillRect(0, 0, Wd, hor + R); }
    // skyline, far to near
    const N = 150, h0 = world.sample(st.x, st.z), dim = clamp(S.k * .92 + S.amb * .42, .12, 1.12), bands = [[55, 170, 13, .80], [20, 55, 11, .55], [5, 20, 9, .30]];
    let wet = 0, wn = 0, gr = [0, 0, 0], gn = 0, cn = 0, city = 0;
    bands.forEach(([d0, d1, n, haze], b) => {
      g.beginPath(); g.moveTo(0, Hd); const lights = [];
      for (let i = 0; i <= N; i++) {
        const an = (i / N - .5) * FOV, ca = Math.cos(an), sa = Math.sin(an);let e = -.05, bd = d0, bx = 0, bz = 0;
        const ex = px * ca - st.hx * sa * st.side, ez = pz * ca - st.hz * sa * st.side;
        for (let j = 0; j < n; j++) { const d = d0 * (d1 / d0) ** ((j + .5) / n), x = st.x + ex * d * KM, z = st.z + ez * d * KM, m = d * 1000, v = (world.sample(x, z) - h0 - m * m / ER * .87) / m * ca; if (v > e) { e = v; bd = d; bx = x; bz = z; } }
        const x = st.x + ex * bd * KM, z = st.z + ez * bd * KM, rel = clamp(e * 14 + .16, .05, 1);
        const y = hor - (e * 2.3 + (fbm(x * [1.4, 3.2, 8][b], z * [1.4, 3.2, 8][b]) - .45) * rel * [.045, .055, .06][b]) * foc; g.lineTo(i / N * Wd, Math.min(y, hor + 6 * k));
        if (b > 0 && i % 5 === 0) { if (this.pick(this.water, x, z, W, H) < 100) { gr[0] += this.pick(this.ground, x, z, 500, 314, 0); gr[1] += this.pick(this.ground, x, z, 500, 314, 1); gr[2] += this.pick(this.ground, x, z, 500, 314, 2); gn++; } cn++; const c = this.pick(this.night, x, z, 500, 314) / 255; city += c; if (c > .2) lights.push([i / N * Wd, y, c]); }
        if (b === 2 && i % 3 === 0) for (const d of [2.5, 6, 11, 17]) { wet += this.pick(this.water, st.x + ex * d * KM, st.z + ez * d * KM, W, H) > 140 ? 1 : 0; wn++; }
      }
      g.lineTo(Wd, Hd); g.closePath(); const c = this.gc.map((v, i) => lerp(v * dim * [1, .96, .9][b] * (.72 + .28 * S.light[i] / 255), S.hor[i], haze)); g.fillStyle = rgb(c); g.fill();
      if (S.night > .25) { const on = cityLight(st.year) * S.night; for (const [X, Y, c] of lights) for (let q = 0; q < 9 * c; q++) { g.fillStyle = `rgba(255,${190 + hash(X + q) * 40 | 0},120,${on * (.35 + hash(q * 3 + X) * .6)})`; g.fillRect(X + (hash(X * 3 + q) - .5) * Wd / N * 6, Math.min(Y + 2 * k + hash(q + X * 7) * 13 * k, hor + 14 * k), 1.7 * k, 1.7 * k); } }
    });
    const ez = 1 - Math.exp(-st.dt * 1.5); this.gc = this.gc.map((v, i) => gn ? lerp(v, gr[i] / gn, ez) : v); this.wf = lerp(this.wf, wet / wn, ez); this.urban = lerp(this.urban, clamp(city / cn * 1.6, 0, 1) * lerp(.12, 1, cityLight(st.year)), ez);
    const near = this.gc.map((v, i) => v * dim * (.70 + .30 * S.light[i] / 255)), green = clamp((this.gc[1] - this.gc[0]) / 22 + .55, 0, 1), dry = clamp((this.gc[0] - this.gc[1]) / 14, 0, 1);
    // water beyond the near bank
    const wl = smooth(.3, .62, this.wf), top = hor + 2 * k, bank = lerp(top, Hd * .70, wl);
    if (wl > .02) { const q = g.createLinearGradient(0, top, 0, bank); q.addColorStop(0, rgb(S.hor.map((v, i) => lerp(v, [70, 110, 140][i] * dim, .35)))); q.addColorStop(1, rgb([44, 82, 112].map((v, i) => lerp(v * dim, S.top[i], .4)))); g.fillStyle = q; g.fillRect(0, top, Wd, bank - top); g.fillStyle = rgb(S.light, .10 + .12 * S.k); for (let i = 0; i < 46; i++) { const Y = top + (bank - top) * hash(i + 3) ** .8, X = ((hash(i) * 1.3 * Wd - this.scroll * .02 * (Y - top) / 60) % (Wd * 1.2) + Wd * 1.2) % (Wd * 1.2) - Wd * .1; g.fillRect(X, Y, (18 + 50 * hash(i + 7)) * k, 1.2 * k); } }
    const gd = g.createLinearGradient(0, bank, 0, Hd); gd.addColorStop(0, rgb(near.map((v, i) => lerp(v, S.hor[i], .22)))); gd.addColorStop(.4, rgb(near)); gd.addColorStop(1, rgb(near.map(v => v * .62))); g.fillStyle = gd; g.fillRect(0, bank, Wd, Hd - bank);
    // field bands and texture streaming past
    for (let L = 0; L < 7; L++) { const t = (L + .6) / 7, Y = bank + (Hd - bank) * t ** 1.9, sp = .05 + t ** 2.4 * 1.5, h = (3 + 26 * t * t) * k; g.fillStyle = rgb(near.map(v => v * (L % 2 ? .86 : 1.10)), .5); g.beginPath(); g.moveTo(-10, Y); for (let X = -10; X <= Wd + 20; X += 24 * k) g.lineTo(X, Y + (n1((X / k + this.scroll * sp) / 90 + L * 40) - .5) * h); g.lineTo(Wd + 20, Y + h * 1.3); g.lineTo(-10, Y + h * 1.3); g.fill(); }
    // things beside the line
    const lit = S.night * cityLight(st.year);
    for (let L = 0; L < 4; L++) {
      const sp = [.10, .24, .55, 1.15][L], base = lerp(bank, Hd, [.05, .16, .36, .72][L]), sc = [.34, .62, 1.15, 2.1][L] * k, slot = [16, 26, 46, 120][L] * k * 1.6, off = this.scroll * sp * k, i0 = Math.floor((off - slot * 2) / slot), dk = near.map((v, i) => lerp(v * [.66, .58, .48, .38][L], S.hor[i], [.26, .14, .05, 0][L]));
      for (let i = i0; i < i0 + Wd / slot + 5; i++) {
        const X = i * slot - off + hash(i * 3 + L) * slot * .8, a = hash(i * 7.7 + L * 31), s = sc * (.7 + .7 * hash(i * 1.9 + L)), urb = this.urban * (L < 3 ? 1 : .35);
        if (a < urb * .85) { const w = (22 + 34 * hash(i + L * 5)) * s, h = (16 + (st.year > 1890 ? 70 : 14) * hash(i * 5 + L) ** 2.4 * urb) * s; const tn = [[1, .72, .6], [.95, .9, .82], [.8, .84, .9], [.9, .8, .66]][Math.floor(hash(i * 17 + L) * 4)], wall = tn.map((v, q) => lerp(v * 150 * dim, S.hor[q], [.42, .28, .14, .05][L])); g.fillStyle = rgb(wall); g.fillRect(X, base - h, w, h); if (lit <= .15 && L > 0) { g.fillStyle = rgb(wall.map(v => v * .6)); for (let y = 5; y * s < h - 5 * s; y += 9) for (let x = 4; x * s < w - 5 * s; x += 7) g.fillRect(X + x * s, base - h + y * s, 2.8 * s, 4 * s); } if (st.year < 1950) { g.fillStyle = rgb(dk); g.beginPath(); g.moveTo(X - 2 * s, base - h); g.lineTo(X + w / 2, base - h - 9 * s); g.lineTo(X + w + 2 * s, base - h); g.fill(); } if (lit > .15) { g.fillStyle = `rgba(255,206,130,${lit * .85})`; for (let q = 0; q < w * h / (90 * s * s); q++) if (hash(i * 13 + q) > .45) g.fillRect(X + (3 + (q * 7 * s) % (w - 6 * s)), base - h + (4 + Math.floor(q * 7 * s / (w - 6 * s)) * 9) * s, 2.6 * s, 3.6 * s); } }
        else if (a < urb * .85 + (1 - urb) * (.10 + green * .62)) { const h = (17 + 15 * hash(i + 77)) * s, pine = hash(Math.floor(i / 9) + 5) < clamp((h0 - 500) / 1500, .08, .85); g.fillStyle = rgb(dk.map((v, q) => v * [.86, 1.02, .82][q])); if (pine) { g.beginPath(); g.moveTo(X - h * .27, base); g.lineTo(X, base - h * 1.35); g.lineTo(X + h * .27, base); g.fill(); } else { g.beginPath(); g.ellipse(X, base - h * .62, h * .52, h * .44, 0, 0, 7); g.ellipse(X + h * .32, base - h * .48, h * .36, h * .32, 0, 0, 7); g.fill(); g.fillRect(X - h * .05, base - h * .3, h * .1, h * .32); } }
        else if (dry > .3 && a > .55) { g.fillStyle = rgb(dk.map(v => v * 1.08)); g.beginPath(); g.ellipse(X, base, 9 * s, 5 * s, 0, Math.PI, 0); g.fill(); }
      }
    }
    // poles by the track: telegraph lines in the past, wire masts where the line is electric
    const el = ELECTRIC.test(st.id), tele = st.era === 'past' && st.year < 1960;
    if (el || tele) { const gap = (el ? 620 : 460) * k, off = this.scroll * 2.6 * k, ph = Hd * (el ? .98 : .72), y0 = Hd * 1.02; g.strokeStyle = g.fillStyle = rgb(near.map(v => v * .3)); g.lineWidth = (el ? 9 : 7) * k; const y = y0 - ph; for (let X = -((off % gap) + gap) % gap - gap; X < Wd + gap; X += gap) { g.beginPath(); g.moveTo(X, y0); g.lineTo(X, y); g.stroke(); if (tele) { g.fillRect(X - 34 * k, y + 14 * k, 68 * k, 5 * k); g.fillRect(X - 28 * k, y + 34 * k, 56 * k, 5 * k); } else g.fillRect(X - 5 * k, y + 30 * k, 90 * k, 5 * k); } g.lineWidth = 1.3 * k; for (const dy of tele ? [14, 34] : [30]) { g.beginPath(); for (let X = -((off % gap) + gap) % gap - gap; X < Wd + gap; X += gap) { g.moveTo(X, y + dy * k); g.quadraticCurveTo(X + gap / 2, y + (dy + (tele ? 34 : 14)) * k, X + gap, y + dy * k); } g.stroke(); } }
    this.#frame(g, Wd, Hd, st, S);
    return view;
  }
  #frame(g, w, h, st, S) {
    const past = st.era === 'past', next = st.era === 'next', a = clamp(.34 + S.k * .55, .3, .95), col = (past ? st.year < 1900 ? [104, 58, 34] : [122, 92, 62] : next ? [226, 232, 233] : [172, 178, 184]).map(v => v * a + 14 * S.night), m = Math.min(w, h) * (next ? .035 : .06), r = Math.min(w, h) * (past && st.year < 1900 ? .03 : .075), b = Math.max(m, h * .055);
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.roundRect(m, m, w - 2 * m, h - m - b, r); g.clip('evenodd'); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, rgb(col.map(v => v * .8))); q.addColorStop(1, rgb(col)); g.fillStyle = q; g.fillRect(0, 0, w, h);
    if (past && st.year < 1900) { g.strokeStyle = rgb(col.map(v => v * .72), .6); g.lineWidth = 1; for (let i = 0; i < 26; i++) { g.beginPath(); const y = h * i / 26; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 7, w * .6, y - 7, w, y + 3); g.stroke(); } } g.restore();
    g.lineWidth = Math.max(2, m * .16); g.strokeStyle = past ? rgb([196, 152, 74].map(v => v * a)) : rgb(col.map(v => v * .55)); g.beginPath(); g.roundRect(m, m, w - 2 * m, h - m - b, r); g.stroke();
    if (past && st.year < 1900) { g.fillStyle = rgb(col.map(v => v * .85)); g.fillRect(w / 2 - m * .16, m, m * .32, h - m - b); }
    const gl = g.createLinearGradient(0, 0, w * .7, h); gl.addColorStop(.28, 'rgba(255,255,255,0)'); gl.addColorStop(.36, `rgba(255,255,255,${.05 + .06 * S.k})`); gl.addColorStop(.46, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(m, m, w - 2 * m, h - m - b);
  }
}
