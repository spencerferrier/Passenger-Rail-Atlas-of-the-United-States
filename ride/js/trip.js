// One trip on one train: turns a timetable into a place, a speed and a clock.
import { clamp } from './geo.js';
export class Trip {
  /** m is a ride file. a and b are optional stop codes that cut the trip down to part of the line. */
  constructor(m, a, b) {
    this.m = m; const p = m.pts, n = p.length / 2; this.p = new Float32Array(p.length); this.c = new Float32Array(n);
    for (let i = 0; i < p.length; i++) this.p[i] = p[i] / 100;
    for (let i = 1; i < n; i++) this.c[i] = this.c[i - 1] + Math.hypot(this.p[i * 2] - this.p[i * 2 - 2], this.p[i * 2 + 1] - this.p[i * 2 - 1]);
    this.len = this.c[n - 1]; this.n = n; this.st = m.st.map(([code, s, arr, dep, off]) => ({ code, s: clamp(s, 0, this.len), arr, dep, off }));
    const at = (c, d) => { const i = this.st.findIndex(s => s.code === c); return i < 0 ? d : i; };
    this.i0 = a ? at(a, 0) : 0; this.i1 = b ? at(b, this.st.length - 1) : this.st.length - 1;
    this.t0 = a ? this.st[this.i0].dep : 0; this.t1 = this.st[this.i1].arr; this.s0 = this.st[this.i0].s; this.s1 = this.st[this.i1].s; this.mins = this.t1 - this.t0; this.at = this.at.bind(this); this.soft = this.soft.bind(this);
  }
  /** Map point at a distance along the line. */
  at(s) {
    s = clamp(s, 0, this.len); let a = 0, b = this.n - 1; while (b - a > 1) { const k = (a + b) >> 1; if (this.c[k] <= s) a = k; else b = k; }
    const f = (s - this.c[a]) / (this.c[b] - this.c[a] || 1), p = this.p; return [p[a * 2] + (p[b * 2] - p[a * 2]) * f, p[a * 2 + 1] + (p[b * 2 + 1] - p[a * 2 + 1]) * f];
  }
  /** The same point with small wiggles averaged out, for placing cars and the camera. */
  soft(s) { const w = Math.min(1.1, s, this.len - s); if (w < .05) return this.at(s); let x = 0, y = 0; for (let i = -3; i <= 3; i++) { const p = this.at(s + w * i / 3); x += p[0]; y += p[1]; } return [x / 7, y / 7]; }
  /** Where the train is at minute t: distance, miles an hour, stop just left, and whether it is standing. */
  state(t) {
    t = clamp(t, 0, this.st[this.st.length - 1].arr); const S = this.st; let i = 0; while (i < S.length - 2 && S[i + 1].arr <= t) i++;
    if (i < S.length - 2 || t < S[i + 1].arr) { if (t <= S[i].dep) return { s: S[i].s, mph: 0, i, stop: true }; } else return { s: S[i + 1].s, mph: 0, i: i + 1, stop: true };
    const D = S[i + 1].arr - S[i].dep, L = S[i + 1].s - S[i].s, u = (t - S[i].dep) / D, a = clamp(3.5 / D, .02, .3), v = 1 / (1 - a); // speeds up, holds, slows down
    const x = u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) ** 2 / (2 * a) : v * (u - a / 2), k = u < a ? v * u / a : u > 1 - a ? v * (1 - u) / a : v;
    return { s: S[i].s + L * x, mph: k * L / D * 60 * this.m.miles / this.len, i, stop: false };
  }
  /** Minute at which the train passes a distance. */
  timeAt(s) { let a = 0, b = this.t1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (this.state(m).s < s) a = m; else b = m; } return b; }
  /** Local clock at minute t. */
  clock(t) {
    const q = this.state(t), S = this.st, n = S[Math.min(q.i + 1, S.length - 1)], off = q.s - S[q.i].s < n.s - q.s ? S[q.i].off : n.off, l = Math.round(this.m.utc + t + off * 60), l0 = this.m.utc + S[0].off * 60;
    const d = Math.floor(l / 1440) - Math.floor(l0 / 1440) + 1, k = ((l % 1440) + 1440) % 1440, h = Math.floor(k / 60); return { day: d, text: `${h % 12 || 12}:${String(k % 60).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}` };
  }
}
