// All sound is made in the browser. Jointed rail clicks in the past, smooth welded rail now, a hum for fast trains.
export class Sound {
  constructor() { this.on = false; }
  toggle() { this.on = !this.on; if (this.on && !this.x) this.#init(); if (this.x) { this.x.resume(); this.out.gain.setTargetAtTime(this.on ? .55 : 0, this.x.currentTime, .15); } return this.on; }
  #init() {
    const x = this.x = new (window.AudioContext || window.webkitAudioContext)(); this.out = x.createGain(); this.out.gain.value = 0; this.out.connect(x.destination);
    const b = this.nb = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 9; }
    const n = x.createBufferSource(); n.buffer = b; n.loop = true; this.lp = x.createBiquadFilter(); this.lp.type = 'lowpass'; this.rg = x.createGain(); this.rg.gain.value = 0; n.connect(this.lp).connect(this.rg).connect(this.out); n.start();
    const h = this.hum = x.createOscillator(); h.type = 'triangle'; this.hg = x.createGain(); this.hg.gain.value = 0; h.connect(this.hg).connect(this.out); h.start(); this.next = 0; this.beat = 0;
  }
  /** Call every frame with the shown speed in miles an hour. */
  run(mph, era, year, inside) {
    if (!this.on) return; const x = this.x, t = x.currentTime, v = Math.min(1, mph / 90), fast = era === 'next';
    this.rg.gain.setTargetAtTime(v * (fast ? .28 : .5) * (inside ? .7 : 1), t, .3); this.lp.frequency.setTargetAtTime(160 + mph * (fast ? 5 : 3.4), t, .3); this.hum.frequency.setTargetAtTime(60 + mph * 1.6, t, .3); this.hg.gain.setTargetAtTime(fast ? v * .05 : 0, t, .3);
    if (era === 'past' && year < 1960 && mph > 4) { if (this.next < t) this.next = t + .05; while (this.next < t + .15) { const p = this.beat++ % 4; this.#clack(this.next, [1, .7, .85, .6][p]); this.next += [.13, .5, .13, .9][p] * Math.max(.42, 34 / mph); } }
  }
  #clack(t, g) { const x = this.x, n = x.createBufferSource(), f = x.createBiquadFilter(), a = x.createGain(); n.buffer = this.nb; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.6; a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(.8 * g, t + .006); a.gain.exponentialRampToValueAtTime(.001, t + .09); n.connect(f).connect(a).connect(this.out); n.start(t, Math.random()); n.stop(t + .12); }
  horn(era, year) {
    if (!this.on) return; const x = this.x, steam = era === 'past' && year < 1940 && year !== 1937, f = era === 'next' ? [523, 784] : steam ? [370, 440, 554, 659] : [311, 370, 415, 494, 622];
    const blow = (t, d) => f.forEach((q, i) => { const o = x.createOscillator(), a = x.createGain(), l = x.createBiquadFilter(); o.type = era === 'next' ? 'sine' : steam ? 'triangle' : 'sawtooth'; o.frequency.setValueAtTime(q * (steam ? .94 : 1), t); o.frequency.linearRampToValueAtTime(q, t + .12); if (steam) o.frequency.linearRampToValueAtTime(q * .95, t + d); l.type = 'lowpass'; l.frequency.value = 1500; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.055, t + .08); a.gain.setValueAtTime(.055, t + d - .1); a.gain.linearRampToValueAtTime(0, t + d + .15); o.connect(l).connect(a).connect(this.out); o.start(t); o.stop(t + d + .2); });
    const t = x.currentTime + .02; if (era === 'next') blow(t, .5); else { blow(t, .9); blow(t + 1.25, .9); }
  }
}
