// The 3D map: terrain, track of every era, the route line, the train and its smoke.
import * as T from '../vendor/three.min.js';
import { W, H, M, clamp, lerp } from './geo.js';
T.ColorManagement.enabled = false;
export const EX = 6;                       // vertical exaggeration
const GX = 500, GY = 314;                  // terrain mesh
const KIND = { rail: 0, gone: 1, road: 2, amtrak: 3, dropped: 4, proposed: 5, route: 6 };

const HEAD = `uniform sampler2D uH;const vec2 F=vec2(${W}.,${H}.);float hgt(vec2 p){return texture(uH,p/F).r;}`;
const FOG = `uniform vec3 uFog;uniform float uFar;vec3 fog(vec3 c,float d){float f=1.-exp(-pow(d/uFar,1.7));return mix(c,uFog,f);}`;

export class World {
  constructor(canvas, data) {
    this.canvas = canvas; this.data = data;
    this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(42, 1, 0.3, 4000);
    // camera state: target point, distance, azimuth (0 looks north), tilt from straight down
    this.v = { x: 500, z: 330, d: 640, az: 0, tilt: 0.55 }; this.to = { ...this.v };
    const h = data.height; this.h = h;
    // mesh-resolution heights, shared by terrain and lines so track sits on the ground
    const g = new Float32Array(GX * GY);
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) g[j * GX + i] = this.sample((i + .5) * W / GX, (j + .5) * H / GY) / M * EX;
    const half = a => { const o = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = T.DataUtils.toHalfFloat(a[i]); return o; };
    const tex = (a, w, hh) => { const t = new T.DataTexture(half(a), w, hh, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
    this.hMesh = tex(g, GX, GY);
    const f = new Float32Array(h.length); for (let i = 0; i < h.length; i++) f[i] = h[i] / M * EX; this.hFine = tex(f, W, H);
    const img = (im) => { const t = new T.Texture(im); t.flipY = false; t.colorSpace = ''; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
    this.u = {
      uH: { value: this.hMesh }, uHf: { value: this.hFine }, uG: { value: img(data.ground) }, uN: { value: img(data.night) }, uW: { value: img(data.water) },
      uSun: { value: new T.Vector3(.5, .6, .3) }, uL: { value: new T.Vector3(1, 1, 1) }, uA: { value: .5 }, uNight: { value: 0 }, uCity: { value: 1 },
      uFog: { value: new T.Vector3(.7, .8, .9) }, uTop: { value: new T.Vector3(.3, .5, .8) }, uFar: { value: 900 }, uTone: { value: 0 },
      uYear: { value: 2026 }, uRes: { value: new T.Vector2(1, 1) }, uPx: { value: 1 }, uZoom: { value: 1 }, uProg: { value: 0 }, uTime: { value: 0 }, uRoute: { value: new T.Vector3(.3, .6, 1) }, uDim: { value: 1 }
    };
    this.#sky(); this.#terrain(); this.lines = this.#lines(this.#tracks()); this.scene.add(this.lines);
    this.resize(); addEventListener('resize', () => this.resize());
  }
  /** Ground height in meters at a map point. */
  sample(x, y) {
    const h = this.h, u = clamp(x - .5, 0, W - 1.001), v = clamp(y - .5, 0, H - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * W + i;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + W] * (1 - a) + h[k + W + 1] * a) * b;
  }
  /** Approximate track height in meters: the lowest ground nearby, since railroads follow the valleys. */
  low(x, y) { let m = 1e9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) m = Math.min(m, this.sample(x + i, y + j)); return m; }
  y(x, z) { return this.sample(x, z) / M * EX; }
  #sky() {
    const m = new T.ShaderMaterial({ uniforms: this.u, depthWrite: false, depthTest: false,
      vertexShader: `varying vec3 vD;uniform mat4 uInv;void main(){vec4 p=vec4(position.xy,1.,1.);vec4 w=uInv*p;vD=w.xyz/w.w-cameraPosition;gl_Position=p;}`,
      fragmentShader: `varying vec3 vD;uniform vec3 uFog,uTop,uSun,uL;uniform float uNight,uTime;
      float hash(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453);}
      void main(){vec3 d=normalize(vD);float e=max(d.y,0.);vec3 c=mix(uFog,uTop,1.-exp(-e*4.));
      float s=max(dot(d,normalize(uSun)),0.);c+=uL*(pow(s,900.)*1.2+pow(s,24.)*.16)*step(0.,uSun.y+.05);
      vec3 g=floor(d*170.);float st=step(.9965,hash(g))*smoothstep(.02,.3,d.y)*smoothstep(.55,1.,uNight);c+=st*(.35+.4*hash(g+3.));gl_FragColor=vec4(c,1.);}` });
    m.uniforms = { ...this.u, uInv: { value: new T.Matrix4() } }; this.skyM = m;
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = -10; this.scene.add(q);
  }
  #terrain() {
    const n = GX * GY, p = new Float32Array(n * 3), ix = new Uint32Array((GX - 1) * (GY - 1) * 6); let k = 0;
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const q = (j * GX + i) * 3; p[q] = (i + .5) * W / GX; p[q + 2] = (j + .5) * H / GY; }
    for (let j = 0; j < GY - 1; j++) for (let i = 0; i < GX - 1; i++) { const a = j * GX + i, b = a + 1, c = a + GX, d = c + 1; ix[k++] = a; ix[k++] = c; ix[k++] = b; ix[k++] = b; ix[k++] = c; ix[k++] = d; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(ix, 1));
    const m = new T.ShaderMaterial({ uniforms: this.u,
      vertexShader: `${HEAD}varying vec2 vP;varying float vZ;void main(){vP=position.xz;vec3 p=position;p.y=hgt(vP);vec4 v=viewMatrix*vec4(p,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 vP;varying float vZ;uniform sampler2D uHf,uG,uN,uW;uniform vec3 uSun,uL,uTop;uniform float uA,uNight,uCity,uTone,uDim;${FOG}
      const vec2 F=vec2(${W}.,${H}.);
      float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.35);return fract(p.x*p.y);}
      float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
      float ridge(vec2 p){float a=0.,w=.55;for(int i=0;i<4;i++){a+=w*(1.-abs(2.*ns(p)-1.));p=p*2.13+7.7;w*=.5;}return a;}
      void main(){vec2 t=vP/F;float e=1.;float hx=texture2D(uHf,(vP+vec2(e,0.))/F).r-texture2D(uHf,(vP-vec2(e,0.))/F).r,hz=texture2D(uHf,(vP+vec2(0.,e))/F).r-texture2D(uHf,(vP-vec2(0.,e))/F).r;
      vec3 n=normalize(vec3(-hx*.8,2.*e,-hz*.8));float w=smoothstep(.35,.65,texture2D(uW,t).r);n=mix(n,vec3(0.,1.,0.),w);
      vec3 s=normalize(uSun);vec3 c=pow(texture2D(uG,t).rgb,vec3(.86));
      float near=(1.-smoothstep(14.,75.,vZ))*(1.-w);if(near>.01){ // illustrated detail: ridges where it is steep, mile-square fields where it is flat
        float ro=smoothstep(.05,.55,length(vec2(hx,hz)));vec2 q=vP*.9;float r0=ridge(q),rx=ridge(q+vec2(.05,0.))-r0,rz=ridge(q+vec2(0.,.05))-r0;
        n=normalize(n+vec3(-rx,0.,-rz)*mix(.6,6.5,ro)*near);c*=1.+near*(mix(.10,.55,ro)*(r0-.52));
        float mi=.3295,gr=smoothstep(.02,.09,c.g-c.b)*(1.-ro);vec2 cl=vP/mi;vec2 id=floor(cl);float qh=h2(id),hf=h2(floor(cl*2.)+9.);vec2 e2=abs(fract(cl)-.5);float rd=smoothstep(.485-.012*vZ*.05,.5,max(e2.x,e2.y));
        vec3 fc=c*(.88+.24*mix(qh,hf,.5));fc=mix(fc,fc*vec3(.92,1.04,.86),step(.55,hf));fc=mix(fc,c*1.12,rd*.5);c=mix(c,fc,gr*near*(1.-smoothstep(16.,42.,vZ))*.85);}
      float d=max((dot(n,s)+.22)/1.22,0.);
      float l=dot(c,vec3(.3,.5,.2));c=mix(c,l*vec3(1.16,1.0,.74)+vec3(.03,.02,0.),uTone*.62);
      vec3 sea=mix(vec3(.13,.24,.36),vec3(.30,.31,.27),uTone*.5);c=mix(c,sea,w);
      vec3 o=c*(uL*d*1.12+mix(vec3(uA),uTop+.18,.35)*uA*1.35);
      o=o*1.12/(1.+o*o*.32);o+=c*vec3(.10,.15,.26)*uNight;float ct=texture2D(uN,t).r,city=pow(ct,1.5)*uCity*(1.-w);
      float nr=1.-smoothstep(12.,60.,vZ);if(nr>.01&&uNight>.01){vec2 lp=vP*7.;vec2 li=floor(lp),lf=fract(lp)-.5-(vec2(h2(li),h2(li+5.))-.5)*.6;float on=step(1.-ct*ct*1.1*uCity,h2(li+31.));city=mix(city,city*.22+on*smoothstep(.20,.04,length(lf))*1.3*(1.-w),nr);}
      o+=vec3(1.,.74,.42)*city*uNight*1.25;
      o=mix(uFog,o,uDim);
      vec2 b=min(vP,F-vP);float edge=smoothstep(0.,16.,min(b.x,b.y));o=fog(o,vZ);gl_FragColor=vec4(mix(uFog,o,edge),1.);}` });
    const q = new T.Mesh(g, m); q.frustumCulled = false; this.scene.add(q);
  }
  /** Reads tracks.bin into line segments: ax, ay, bx, by, open, gone, kind, distance */
  #tracks() {
    const b = this.data.tracks, dv = new DataView(b), n = dv.getUint32(0, true), out = []; let o = 4;
    for (let i = 0; i < n; i++) {
      const k = dv.getUint16(o, true), a = dv.getUint16(o + 2, true), g = dv.getUint16(o + 4, true), c = dv.getUint16(o + 6, true); o += 8;
      let px, py; for (let j = 0; j < c; j++, o += 4) { const x = dv.getUint16(o, true) / 50, y = dv.getUint16(o + 2, true) / 50; if (j) this.#split(out, px, py, x, y, a, g, k, 0); px = x; py = y; }
    }
    for (const r of this.data.index.proposed) for (let i = 2; i < r.pts.length; i += 2) this.#split(out, r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1], 2027, 0, KIND.proposed, 0);
    return out;
  }
  #split(out, ax, ay, bx, by, open, gone, kind, s) {
    const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 2.5));
    for (let i = 0; i < n; i++) out.push(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, ax + (bx - ax) * (i + 1) / n, ay + (by - ay) * (i + 1) / n, open, gone, kind, s + L * i / n);
  }
  #lines(a) {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    const ib = new T.InstancedInterleavedBuffer(new Float32Array(a), 8); g.setAttribute('iP', new T.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('iQ', new T.InterleavedBufferAttribute(ib, 4, 4)); g.instanceCount = a.length / 8;
    const m = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: `${HEAD}attribute vec4 iP,iQ;uniform float uYear,uPx,uZoom,uProg,uNight;uniform vec2 uRes;uniform vec3 uRoute;varying vec4 vC;varying float vS,vDash,vZ;varying float vE;
      void main(){vec2 p=mix(iP.xy,iP.zw,position.x);float op=iQ.x,gn=iQ.y,k=iQ.z;vS=iQ.w+position.x*distance(iP.xy,iP.zw);vDash=0.;vC=vec4(0.);float w=1.;
      float age=uYear-op;float vis=step(0.,age);float fresh=exp(-max(age,0.)/5.)*step(uYear,1920.);float z=clamp(uZoom,.0,1.);
      if(k<.5){vC=vec4(mix(mix(vec3(.55,.42,.26),vec3(.80,.66,.44),uNight),vec3(1.,.80,.34),fresh),mix(.50,.86,z));w=mix(.9,1.35,z)+fresh*1.1;}
      else if(k<1.5){float dead=smoothstep(gn-3.,gn+3.,uYear);vC=vec4(mix(mix(mix(vec3(.55,.42,.26),vec3(.80,.66,.44),uNight),vec3(1.,.80,.34),fresh),vec3(.82,.30,.16),dead),mix(mix(.50,.86,z),mix(.26,.62,z),dead));w=mix(.9,1.35,z)+fresh*1.1;vDash=dead;}
      else if(k<2.5){vC=vec4(.62,.66,.72,.62);w=mix(1.1,2.2,z);}
      else if(k<3.5){vC=vec4(.33,.66,1.,.95);w=mix(1.7,2.6,z);}
      else if(k<4.5){float dead=step(gn+1.,uYear);vC=vec4(1.,.55,.25,mix(.95,.6,dead));w=mix(1.7,2.4,z);vDash=dead;}
      else if(k<5.5){vC=vec4(.30,.92,.66,1.);w=mix(2.2,3.2,z);vDash=2.;}
      else {float done=step(vS,uProg);vis=1.;vC=vec4(mix(mix(uRoute,vec3(1.),.30),uRoute,done),mix(.62,1.,done));w=mix(2.6,3.6,z)+done*1.4;}
      if(vis<.5||vC.a<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
      float lift=.10+k*.012;vec4 a=viewMatrix*vec4(iP.x,hgt(iP.xy)+lift,iP.y,1.),b=viewMatrix*vec4(iP.z,hgt(iP.zw)+lift,iP.w,1.);
      if(a.z>-.35&&b.z>-.35){gl_Position=vec4(2.,2.,2.,1.);return;}
      if(a.z>-.35)a=mix(b,a,(-.35-b.z)/(a.z-b.z));if(b.z>-.35)b=mix(a,b,(-.35-a.z)/(b.z-a.z));
      vec4 A=projectionMatrix*a,B=projectionMatrix*b;vec2 sa=A.xy/A.w*uRes*.5,sb=B.xy/B.w*uRes*.5;vec2 d=sb-sa;float L=length(d);d=L<1e-4?vec2(1.,0.):d/L;vec2 nn=vec2(-d.y,d.x);
      vec4 q=mix(A,B,position.x);vZ=q.w;float near=clamp(60./q.w,1.,2.2);w*=near*uPx;float hw=w*.5+.6;vE=position.y*hw/max(w*.5,.5);
      vec2 off=nn*position.y*hw+d*(position.x*2.-1.)*w*.25;q.xy+=off/(uRes*.5)*q.w;q.z-=(.0011+.0002*k)*q.w;gl_Position=q;}`,
      fragmentShader: `varying vec4 vC;varying float vS,vDash,vZ,vE;uniform float uZoom,uNight,uDim;${FOG}
      void main(){float a=vC.a*(1.-smoothstep(.75,1.3,abs(vE)));if(vDash>.5){float p=vDash>1.5?3.2:1.5;p*=mix(1.6,.6,clamp(uZoom,0.,1.));if(fract(vS/p)>.6)discard;}
      a*=mix(1.,.0,1.-exp(-pow(vZ/uFar,1.7)))*mix(1.,uDim,step(vC.a,.9));gl_FragColor=vec4(vC.rgb*mix(1.,.82,uNight*step(vC.a,.8)),a);}` });
    const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 2; return q;
  }
  /** Draws the ride's own line on top. pts is a flat list of map points. */
  setRoute(pts, color) {
    if (this.route) { this.scene.remove(this.route); this.route.geometry.dispose(); this.route = null; }
    if (!pts) return;
    const a = []; let s = 0; for (let i = 2; i < pts.length; i += 2) { this.#split(a, pts[i - 2], pts[i - 1], pts[i], pts[i + 1], 0, 0, KIND.route, s); s += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); }
    this.u.uRoute.value.set(...color.map(v => v / 255)); this.route = this.#lines(a); this.route.renderOrder = 3; this.scene.add(this.route);
  }
  light(s, az, year, tone, back) {
    const D = Math.PI / 180, u = this.u, al = Math.max(s.alt, -4) * D; u.uSun.value.set(Math.sin(az * D) * Math.cos(al), Math.sin(al), -Math.cos(az * D) * Math.cos(al));
    if (s.alt < -4) u.uSun.value.set(-.4, .75, -.5); // moonlight, so relief still reads at night
    const f = (v, c) => v.value.set(c[0] / 255, c[1] / 255, c[2] / 255); f(u.uFog, back || s.hor); f(u.uTop, back || s.top); u.uL.value.set(...s.light.map(v => v / 255 * s.k)); u.uA.value = s.amb; u.uNight.value = s.night; u.uTone.value = tone;
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; this.w = w; this.hh = h; this.gl.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const r = this.gl.getPixelRatio(); this.u.uRes.value.set(w * r, h * r); this.u.uPx.value = r;
  }
  /** Fits a box of map points on the part of the screen not covered by panels. pad is {l,r,t,b} in pixels. */
  fit(x0, y0, x1, y1, pad = {}, tilt = .5) {
    const { l = 0, r = 0, t = 0, b = 0 } = pad, w = Math.max(80, this.w - l - r), h = Math.max(80, this.hh - t - b), k = 2 * Math.tan(this.cam.fov * Math.PI / 360);
    const bw = Math.max(x1 - x0, 12) * 1.12, bh = Math.max(y1 - y0, 8) * 1.18 * Math.cos(tilt * .8), d = Math.max(bw / w, bh / h) * this.hh / k;
    const px = d * k / this.hh; Object.assign(this.to, { x: (x0 + x1) / 2 - (l - r) / 2 * px, z: (y0 + y1) / 2 + (b - t) / 2 * px / Math.cos(tilt), d: clamp(d, 24, 3600), az: 0, tilt });
  }
  /** Moves the camera toward its goal. ease is per second. */
  step(dt, ease = 3) {
    const k = 1 - Math.exp(-dt * ease), v = this.v, t = this.to; for (const n of ['x', 'z', 'tilt']) v[n] = lerp(v[n], t[n], k);
    v.d = Math.exp(lerp(Math.log(v.d), Math.log(t.d), k)); let a = (t.az - v.az) % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; v.az += a * k;
  }
  render(time) {
    const v = this.v, gy = this.y(v.x, v.z), s = Math.sin(v.tilt), c = Math.cos(v.tilt);
    let x = v.x - Math.sin(v.az) * s * v.d, z = v.z + Math.cos(v.az) * s * v.d, y = gy + c * v.d; y = Math.max(y, this.y(x, z) + 1.2);
    this.cam.position.set(x, y, z); this.cam.up.set(Math.sin(v.az) * c, s, -Math.cos(v.az) * c); this.cam.lookAt(v.x, gy + Math.min(1.5, v.d * .02), v.z); this.cam.near = Math.max(.3, v.d * .02); this.cam.far = 7000; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    this.skyM.uniforms.uInv.value.multiplyMatrices(this.cam.matrixWorld, this.cam.projectionMatrixInverse);
    this.u.uZoom.value = clamp(1.25 - Math.log2(Math.max(v.d, 20) / 40) / 4, 0, 1); this.u.uFar.value = 260 + v.d * 2.6; this.u.uTime.value = time;
    this.gl.render(this.scene, this.cam);
  }
  /** Map point to screen pixels, or null when behind the camera. */
  project(x, z, up = .3) {
    const p = new T.Vector3(x, this.y(x, z) + up, z).project(this.cam); return p.z > 1 || p.z < -1 ? null : [(p.x + 1) / 2 * this.w, (1 - p.y) / 2 * this.hh, p.z];
  }
  /** Screen pixels to a map point on flat ground. */
  unproject(sx, sy) {
    const p = new T.Vector3(sx / this.w * 2 - 1, 1 - sy / this.hh * 2, .5).unproject(this.cam).sub(this.cam.position), t = (this.y(this.v.x, this.v.z) - this.cam.position.y) / p.y;
    return t > 0 ? [this.cam.position.x + p.x * t, this.cam.position.z + p.z * t] : null;
  }
}
