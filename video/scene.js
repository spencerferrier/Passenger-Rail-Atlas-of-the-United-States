// Draws any moment of the video. draw(t) depends only on t, so the same second always gives the same picture.
(() => {
  const A = window.ATLAS, C = window.CONFIG, K = C.colors, { PI, min, max, floor, hypot, log, exp } = Math;
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { a = hex(a); b = hex(b); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t)))})`; };
  const fadeInOut = (t, a, b, d = .35) => min(ease(a, a + d, t), 1 - ease(b - d, b, t));

  /** Smooth curve through points that never overshoots (monotone cubic), so moves ease in and out by themselves. */
  function curve(pts, col, f = v => v) {
    const x = pts.map(p => p[0]), y = pts.map(p => f(p[col])), n = x.length, h = [], s = [], m = [];
    for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; s[i] = (y[i + 1] - y[i]) / h[i]; }
    m[0] = m[n - 1] = 0;
    for (let i = 1; i < n - 1; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / s[i - 1] + (h[i] + 2 * h[i - 1]) / s[i]);
    return t => {
      if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1];
      let i = 0; while (t > x[i + 1]) i++;
      const u = (t - x[i]) / h[i], v = u * u * (3 - 2 * u);
      return y[i] + (y[i + 1] - y[i]) * v + h[i] * u * (1 - u) * ((1 - u) * m[i] - u * m[i + 1]);
    };
  }
  const cam = { x: curve(C.camera, 1), y: curve(C.camera, 2), w: curve(C.camera, 3, log) }, yearAt = curve(C.years, 1);

  const prep = L => L.map(([open, gone, p]) => {
    let len = 0, a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (let i = 0; i < p.length; i += 2) { if (i) len += hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); a = min(a, p[i]); c = max(c, p[i]); b = min(b, p[i + 1]); d = max(d, p[i + 1]); }
    return { open, gone, p, len, a, b, c, d };
  });
  const G = Object.fromEntries(['rail', 'roads', 'kept', 'lost', 'added', 'now'].map(k => [k, prep(A[k])]));
  const P = Object.fromEntries(Object.entries(A.paths).map(([k, p]) => [k, prep([[0, 0, p]])[0]]));
  const base = Object.fromEntries(Object.entries(A.base).map(([k, d]) => [k, new Path2D(d)]));

  /** Adds part of a line (0 to 1 along its length) to the open path. Returns the head of the drawn part. */
  function trace(x, l, from = 0, to = 1) {
    const p = l.p; if (from <= 0 && to >= 1) { x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); return [p[p.length - 2], p[p.length - 1]]; }
    const s0 = from * l.len, s1 = to * l.len; let s = 0, on = false, hd = [p[0], p[1]];
    for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2], ay = p[i - 1], bx = p[i], by = p[i + 1], d = hypot(bx - ax, by - ay) || 1e-9, e = s + d;
      if (e >= s0 && s <= s1) {
        const u = clamp((s0 - s) / d), v = clamp((s1 - s) / d);
        if (!on) { x.moveTo(ax + (bx - ax) * u, ay + (by - ay) * u); on = true; }
        hd = [ax + (bx - ax) * v, ay + (by - ay) * v]; x.lineTo(hd[0], hd[1]);
      }
      s = e; if (s > s1) break;
    }
    return hd;
  }

  window.makeScene = (canvas, format, scale = 1) => {
    const [W, H] = C.formats[format], tall = H > W; canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    const x = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    const T = tall
      ? { cx: 540, cy: 905, span: 1080, l: 72, tw: 936, year: [300, 220], era: [374, 56], bar: 410, cap: [1420, 68, 84, 900], title: [330, 132, 128], range: [1490, 150], end: [1440, 54, 68] }
      : { cx: 1290, cy: 540, span: 1180, l: 84, tw: 610, year: [330, 220], era: [404, 48], bar: 438, cap: [560, 54, 68, 600], title: [330, 112, 112], range: [720, 124], end: [700, 41, 52] };

    function draw(t) {
      const Y = yearAt(t), w = exp(cam.w(t)), S = T.span / w, X0 = cam.x(t), Y0 = cam.y(t), hook = t < 5;
      const near = clamp((1050 / w - 1) / 3), px = v => v / S;              // near: 0 whole country, 1 close up
      const L = X0 - (T.cx + 60) / S, R = X0 + (W - T.cx + 60) / S, U = Y0 - (T.cy + 60) / S, D = Y0 + (H - T.cy + 60) / S;
      const seen = l => l.c > L && l.a < R && l.d > U && l.b < D;
      x.setTransform(scale, 0, 0, scale, 0, 0); x.globalAlpha = 1; x.fillStyle = K.night; x.fillRect(0, 0, W, H);
      x.save(); x.translate(T.cx, T.cy); x.scale(S, S); x.translate(-X0, -Y0); x.lineJoin = x.lineCap = 'round';

      // ---------- ground ----------
      x.fillStyle = K.neighbor; x.fill(base.near);
      for (const [a, b, c, d, gx, gy] of [[-2, -2, 40, 632, 1, 0], [1002, -2, -40, 632, 1, 0], [-2, -2, 1004, 40, 0, 1], [-2, 630, 1004, -40, 0, 1]]) {
        const g = x.createLinearGradient(a, b, a + c * gx, b + d * gy); g.addColorStop(0, K.night); g.addColorStop(1, K.night + '00'); x.fillStyle = g; x.fillRect(a, b, c, d);
      }
      x.fillStyle = K.land; x.fill(base.us); x.fillStyle = K.night; x.fill(base.lakes); x.strokeStyle = K.border; x.lineWidth = px(1.5); x.stroke(base.states);

      const title = max(hook ? 1 - ease(3.4, 4.6, t) : 0, ease(C.end.from - .4, C.end.from + .5, t)), dim = 1 - .4 * title;
      const paint = (col, alpha, width, dash) => { x.globalAlpha = alpha * dim; x.strokeStyle = col; x.lineWidth = px(width); x.setLineDash(dash || []); x.stroke(); };
      /** Dashes are in map units, so they stay put on the ground while the camera zooms. */
      /** Draws a set in buckets of equal look, so lines that cross do not add up. look(l) gives a bucket number or -1. */
      const layer = (set, look, styles, grow = 1.2) => {
        const B = styles.map(() => []);
        for (const l of set) { if (Y < l.open || !seen(l)) continue; const k = look(l); if (k >= 0) B[k].push(l); }
        B.forEach((b, k) => { if (!b.length) return; x.beginPath(); for (const l of b) trace(x, l, 0, clamp((Y - l.open) / grow)); paint(...styles[k]); });
      };

      // ---------- track of every era ----------
      const past = lerp(.82, .36, ease(1948, 1972, Y)), wr = 1.1 + 1.7 * near;
      const F = 5, isFresh = Y < 1920, fresh = [...Array(F)].map((_, i) => { const u = (i + .5) / F; return [mix(K.fresh, K.past, u), lerp(1, past, u), wr + (1.6 + 1.2 * near) * (1 - u)]; });
      const N = 5, dead = [...Array(N)].map((_, i) => { const u = i / (N - 1); return [mix('#ff7a45', K.gone, min(1, u * 1.6)), lerp(1, .34, u) * lerp(1, .6, ease(1965, 1990, Y)), wr * lerp(1.7, .85, u), [1.1, 1.5]]; });
      layer(G.rail, l => l.gone && Y >= l.gone ? min(N - 1, floor((Y - l.gone) / 16 * N)) : -1, dead);
      layer(G.rail, l => l.gone && Y >= l.gone ? -1 : isFresh && Y - l.open < 5 ? 1 + floor((Y - l.open) / 5 * F) : 0, [[K.past, past, wr], ...fresh]);

      // ---------- highways: bright while they are the story, then out of the way ----------
      const road = lerp(lerp(.95, .22, ease(1970.9, 1973, Y)), 0, ease(1995, 2009, Y));
      if (Y > 1956 && road > .01) layer(G.roads, () => 0, [[K.road, road, 2.2 + 3.6 * near]], 2);

      // ---------- Amtrak ----------
      if (Y >= 1971) {
        const wa = 3 + 4.2 * near, swap = ease(2009, 2012, Y), cut = Y >= 1979, u = ease(1979, 1979.8, Y);
        if (cut) layer(G.lost, () => 0, [[mix(K.now, K.dropped, u), lerp(1, 0, ease(1988, 2006, Y)), wa, [3.6, 3.6 * u]]]);
        else layer(G.lost, () => 0, [[K.now, 1, wa]], .5);
        if (swap < 1) { layer(G.kept, () => 0, [[K.now, 1, wa]], .5); layer(G.added, () => 0, [[K.now, 1, wa]], 2); }
        if (swap > 0) layer(G.now, () => 0, [[K.now, swap, wa]], 0.001);
      }

      // ---------- the lines the camera follows ----------
      const heads = [];
      const hi = (l, a, b, col, alpha, width, head) => { if (alpha <= .01 || b <= a) return; x.beginPath(); const h = trace(x, l, a, b); paint(K.night, alpha * .7, width + 7); paint(col, alpha, width); if (head) heads.push(h); };
      const wh = 5 + 4 * near;
      if (!hook && Y >= 1863 && Y < 1882) {
        const q = A.pacific, al = 1 - ease(1872, 1880, Y), go = Y < q.year;
        hi(P.pacific, 0, q.meet * clamp((Y - q.up) / (q.year - q.up)), K.text, al, wh, go);
        const c = 1 - (1 - q.meet) * clamp((Y - q.cp) / (q.year - q.cp)); hi({ ...P.pacific, p: P.pacific.p }, c, 1, K.text, al, wh);
        const f = ease(12.85, 13.05, t) * (1 - ease(13.05, 14.2, t));   // the rails meet
        if (f > 0) { x.setLineDash([]); x.globalAlpha = f; x.strokeStyle = K.text; x.lineWidth = px(5); x.beginPath(); x.arc(231.2, 219.3, px(20 + 70 * ease(12.85, 14.2, t)), 0, 2 * PI); x.stroke(); }
      }
      const ce = C.century; if (t > ce.from && t < ce.fade) { const u = (t - ce.from) / (ce.to - ce.from); hi(P.century, 0, ease(0, 1, u), K.text, 1 - ease(ce.fade - .8, ce.fade, t), wh, u < 1); }
      if (Y > 2010 && !hook) {
        x.lineCap = 'round'; x.beginPath(); trace(x, P.tampa, 0, ease(2010, 2010.8, Y)); paint(mix(K.dropped, K.gone, ease(2011, 2012, Y)), lerp(1, .7, ease(2011, 2013, Y)) * (1 - ease(50, 51.5, t)), 9, [.02, 2.3]);
      }
      if (Y > 2017) {
        const s = A.brightline.stops, a = s.WBB / s.ORB, u = a * ease(2017, 2018, Y) + (1 - a) * ease(2021.5, 2023, Y), white = hook ? 0 : 1 - ease(50, 52, t);
        hi(P.brightline, 0, u, mix(K.now, K.text, white), 1, lerp(3 + 4.2 * near, wh, white), white === 1 && u < 1 && u > 0);
      }
      for (const [hx, hy] of heads) { x.setLineDash([]); x.globalAlpha = .25; x.fillStyle = K.text; x.beginPath(); x.arc(hx, hy, px(26), 0, 7); x.fill(); x.globalAlpha = 1; x.beginPath(); x.arc(hx, hy, px(12), 0, 7); x.fill(); }
      x.restore(); x.setLineDash([]);

      // ---------- shade behind the words ----------
      const shade = (x0, y0, x1, y1, a, r) => { x.globalAlpha = a; const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, K.night); g.addColorStop(.35, K.night + 'e8'); g.addColorStop(1, K.night + '00'); x.fillStyle = g; x.fillRect(...r); };
      if (tall) {
        x.globalAlpha = 1; x.fillStyle = K.night; x.fillRect(0, 0, W, 250); x.fillRect(0, 1480, W, 440); shade(0, 250, 0, 560, 1, [0, 250, W, 310]); shade(0, 1480, 0, 1190, 1, [0, 1190, W, 290]);
      } else { x.globalAlpha = 1; x.fillStyle = K.night; x.fillRect(0, 0, 560, H); shade(560, 0, 900, 0, 1, [560, 0, 340, H]); }

      // ---------- words ----------
      const big = (s, wt = 800) => `${wt} ${s}px "Big Shoulders"`, sans = (s, wt = 700) => `${wt} ${s}px "Public Sans"`;
      const say = (s, X, y, font, col, a = 1) => { x.globalAlpha = a; x.font = font; x.fillStyle = col; x.textAlign = 'left'; x.fillText(s, X, y); };
      const wrap = (s, y, font, lh, mw, col, a) => { x.font = font; const at = m => { const o = ['']; for (const q of s.split(' ')) { const n = o.at(-1) ? o.at(-1) + ' ' + q : q; if (x.measureText(n).width > m && o.at(-1)) o.push(q); else o[o.length - 1] = n; } return o; };
        let m = mw, o = at(mw); const n = o.length; while (n > 1 && m > 200) { const k = at(m -= 10); if (k.length > n || k.some(l => x.measureText(l).width > m)) break; o = k; }   // even line lengths, no lone last word
        for (const l of o) { say(l, T.l, y, font, col, a); y += lh; } return y; };

      for (const [name, X, y, a, b, side] of C.places) {
        const o = fadeInOut(t, a, b, .3); if (o <= 0) continue; const sx = T.cx + (X - X0) * S, sy = T.cy + (y - Y0) * S, f = tall ? 42 : 36;
        x.globalAlpha = o; x.fillStyle = K.night; x.beginPath(); x.arc(sx, sy, 15, 0, 7); x.fill(); x.fillStyle = K.text; x.beginPath(); x.arc(sx, sy, 10, 0, 7); x.fill();
        x.font = sans(f); x.textAlign = { r: 'left', l: 'right', t: 'center', b: 'center' }[side]; const lx = sx + ({ r: 24, l: -24 }[side] || 0), ly = sy + { r: f * .35, l: f * .35, t: -28, b: f + 20 }[side];
        x.lineJoin = 'round'; x.lineWidth = 10; x.strokeStyle = K.night; x.strokeText(name, lx, ly); x.fillText(name, lx, ly);
      }
      if (title > 0) {
        wrap(C.title, T.title[0], big(T.title[1]), T.title[2], tall ? 800 : 700, K.title, title);
        if (hook) say(C.span, T.l, T.range[0], big(T.range[1]), K.past, title);
        else { let y = T.end[0]; for (const s of C.end.address) { say(s, T.l, y, big(T.end[1], 700), K.text, title); y += T.end[2]; } say(C.end.credit, T.l, y + 34, sans(tall ? 38 : 30, 600), K.text, title); say(C.end.note, T.l, y + (tall ? 86 : 76), sans(tall ? 32 : 26, 500), K.soft, title); }
      }
      const q = C.scenes.find(s => s.era && t >= s.from && t < s.to), sc = C.scenes.filter(s => s.era);
      const on = ease(sc[0].from - .3, sc[0].from + .3, t) * (1 - ease(C.end.from - .4, C.end.from, t));
      if (on > 0) {
        x.font = big(T.year[1]); const d = String(floor(Y + 1e-6)), dw = max(...'0123456789'.split('').map(c => x.measureText(c).width));
        x.globalAlpha = on; x.fillStyle = K.text; x.textAlign = 'left'; const cw = x.measureText(d.slice(0, 2)).width; x.fillText(d.slice(0, 2), T.l - 6, T.year[0]);
        x.textAlign = 'center'; [...d.slice(2)].forEach((c, i) => x.fillText(c, T.l - 6 + cw + dw * (i + .5), T.year[0]));   // last two digits keep their places while they run
        // timeline: one bar per era, in proportion to its years
        const E = sc.filter(s => s.first), y0 = E[0].first, y1 = E.at(-1).last + 1, X = v => T.l + (v - y0) / (y1 - y0) * T.tw;
        for (const s of E) { const a = X(s.first), b = X(s.last + 1) - 5, c = clamp(X(Y), a, b); x.globalAlpha = on * .28; x.fillStyle = K.soft; x.fillRect(a, T.bar, b - a, 7); if (c > a) { x.globalAlpha = on; x.fillStyle = K[s.color]; x.fillRect(a, T.bar, c - a, 7); } }
      }
      if (q) {
        const a = fadeInOut(t, q.from, q.to, .3); say(q.era, T.l, T.era[0], big(T.era[1], 700), K[q.color], a);
        const b = fadeInOut(t, q.from + .3, q.to, .4); wrap(q.caption, T.cap[0] + 18 * (1 - ease(q.from + .3, q.from + .8, t)), sans(T.cap[1]), T.cap[2], T.cap[3], K.text, b);
      }
      x.globalAlpha = 1;
    }
    return { draw, W, H };
  };
  window.fontsReady = () => Promise.all(['800 90px "Big Shoulders"', '700 90px "Big Shoulders"', '700 40px "Public Sans"', '600 40px "Public Sans"', '500 40px "Public Sans"'].map(f => document.fonts.load(f)));
})();
