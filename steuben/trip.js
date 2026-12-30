// Turns the timetable into a place, a speed, and a clock.
export class Trip {
  constructor(content, data) { // stops are placed in miles by tools/build_data.py. Without a timetable the minutes come from an assumed speed.
    let clock = 0; const st = content.stops.map((s, i) => { const mile = data.stops[i]; if (!content.timed) clock += i ? (mile - data.stops[i - 1]) / content.speed * 60 + (i < content.stops.length - 1 ? .6 : 0) : 0; return { ...s, mile, minute: content.timed ? s.minute : clock }; }); this.timed = content.timed;
    const r = data.route, n = r.length / 2; this.r = r; this.n = n; this.step = data.step; this.len = data.step * (n - 1); this.grade = data.grade; this.MI = 1609.344;
    // The timetable gives leaving times. A stop of about half a minute before each one is assumed.
    this.stops = st.map((s, i, a) => ({ ...s, s: s.mile * this.MI, dep: s.minute, arr: i === 0 ? 0 : i === a.length - 1 ? s.minute : s.minute - .6 })); this.end = this.stops.at(-1).arr;
    const [h, m] = (content.start ?? '0:0').split(':').map(Number); this.t0 = h * 60 + m;
  }
  /** Map point [x, z] at s meters along the line. */
  at(s) { const u = Math.min(Math.max(s / this.step, 0), this.n - 1.0001), i = u | 0, f = u - i, r = this.r; return [r[i * 2] + (r[i * 2 + 2] - r[i * 2]) * f, r[i * 2 + 1] + (r[i * 2 + 3] - r[i * 2 + 1]) * f]; }
  /** Height of the rails in meters above the sea at s. */
  high(s) { const u = Math.min(Math.max(s / this.step, 0), this.n - 1.0001), i = u | 0; return this.grade[i] + (this.grade[i + 1] - this.grade[i]) * (u - i); }
  /** Heading in radians, averaged over w meters each way. 0 is toward +z, which is south. */
  heading(s, w = 30) { const a = this.at(s - w), b = this.at(s + w); return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  /** Where the train is at minute t. */
  state(t) {
    const S = this.stops; t = Math.min(Math.max(t, 0), this.end); let i = 0; while (i < S.length - 2 && S[i + 1].arr <= t) i++;
    if (t >= S[i + 1].arr) return { s: S[i + 1].s, mph: 0, i: i + 1, stop: true }; if (t <= S[i].dep) return { s: S[i].s, mph: 0, i, stop: true };
    const D = S[i + 1].arr - S[i].dep, L = S[i + 1].s - S[i].s, u = (t - S[i].dep) / D, a = Math.min(.3, 1.1 / D), v = 1 / (1 - a);
    const x = u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) ** 2 / (2 * a) : v * (u - a / 2), k = u < a ? v * u / a : u > 1 - a ? v * (1 - u) / a : v;
    return { s: S[i].s + L * x, mph: k * L / D * 60 / this.MI, i, stop: false };
  }
  clock(t) { const m = Math.floor(this.t0 + t + 1e-6), h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')}`; }
}
