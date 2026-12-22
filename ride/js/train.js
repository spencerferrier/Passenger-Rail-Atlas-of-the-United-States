// The train on the 3D map: a locomotive and cars built from simple shapes, plus smoke for steam engines.
import * as T from '../vendor/three.min.js';
const LOOK = {
  steam1869: { cars: 5, body: [0x7b2f22, 0x8a5a24], roof: 0x3a2c22, engine: 'steam', color: 0x20242a, trim: 0xc9973f, tone: .9 },
  steam1938: { cars: 8, body: [0x6d747c, 0x7d858d], roof: 0x454b52, engine: 'steam', color: 0x5d6670, trim: 0xb9c3cc, tone: .45 },
  hiawatha: { cars: 6, body: [0xd9772c, 0xd9772c], roof: 0x5a5f66, engine: 'steam', color: 0x6e767e, trim: 0xe08a3a, tone: .5 },
  chief: { cars: 8, body: [0xc9d0d6, 0xbfc7cd], roof: 0x9aa3ab, engine: 'nose', color: 0xb8322a, trim: 0xe5c04a, tone: .4 },
  amtrak: { cars: 8, body: [0xc6ccd2, 0xc6ccd2], roof: 0x8b949c, engine: 'nose', color: 0x23507e, trim: 0xc2413a, tone: 0 },
  high: { cars: 8, body: [0xeef3f5, 0xeef3f5], roof: 0xb8c6cb, engine: 'wedge', color: 0xf4f8f9, trim: 0x23a77c, tone: 0 }
};
export const lookFor = m => m.era === 'next' ? 'high' : m.id.startsWith('overland') ? 'steam1869' : m.id.startsWith('century') ? 'steam1938' : m.id.startsWith('hiawatha-1935') ? 'hiawatha' : m.id.startsWith('super') ? 'chief' : /^(acela|brightline)/.test(m.id) ? 'high' : 'amtrak';
export const toneFor = m => LOOK[lookFor(m)].tone * (m.era === 'past' && m.year > 1970 ? 0 : 1) + (m.era === 'past' && m.year > 1970 ? .28 : 0);
function shape(parts) {
  const P = [], N = [], C = [], I = []; let o = 0; const c = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Vector3();
  for (const [g, x, y, z, sx, sy, sz, col, rx = 0] of parts) {
    m.compose(new T.Vector3(x, y, z), q.setFromAxisAngle(e.set(1, 0, 0), rx), new T.Vector3(sx, sy, sz)); const k = g.clone().applyMatrix4(m); c.set(col);
    P.push(...k.attributes.position.array); N.push(...k.attributes.normal.array); for (let i = 0; i < k.attributes.position.count; i++) C.push(c.r, c.g, c.b); for (const i of k.index.array) I.push(i + o); o += k.attributes.position.count;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); return g;
}
const box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(.5, .5, 1, 14), cone = new T.CylinderGeometry(.5, .28, 1, 12);
function wedge(col, trim) { // sloped nose, points along -z
  const g = new T.BufferGeometry(), v = [[-.5, 0, .5], [.5, 0, .5], [.5, 1, .5], [-.5, 1, .5], [-.32, 0, -.5], [.32, 0, -.5], [.3, .34, -.42], [-.3, .34, -.42]], f = [[0, 1, 2, 3], [5, 4, 7, 6], [3, 2, 6, 7], [1, 5, 6, 2], [4, 0, 3, 7], [4, 5, 1, 0]], p = [];
  for (const [a, b, c, d] of f) for (const i of [a, b, c, a, c, d]) p.push(...v[i]);
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex([...Array(36).keys()]); g.computeVertexNormals(); return [g, col, trim];
}
export class Train {
  constructor(world, look) {
    const L = this.L = LOOK[look]; this.w = world; this.group = new T.Group(); this.steam = L.engine === 'steam';
    const mat = this.mat = new T.ShaderMaterial({ uniforms: world.u, vertexShader: `attribute vec3 color;varying vec3 vC,vN;varying float vY;void main(){vC=color;vN=normalize(mat3(modelMatrix)*normal);vY=position.y;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 vC,vN;varying float vY;uniform vec3 uSun,uL,uTop;uniform float uA,uNight;void main(){vec3 n=normalize(vN);float d=max(dot(n,normalize(uSun)),0.);vec3 c=vC*(uL*d*1.1+uA*1.5);float w=step(.5,vY)*step(vY,.74)*step(abs(n.y),.3);c=mix(c,mix(c*.45,vec3(1.,.82,.5),uNight),w);gl_FragColor=vec4(c,1.);}` });
    const car = i => shape([[box, 0, .5, 0, .62, .8, .94, L.body[i % 2]], [box, 0, .93, 0, .5, .12, .92, L.roof], [box, 0, .1, 0, .5, .16, .8, 0x23272c]]);
    let e;
    if (L.engine === 'steam') e = shape([[cyl, 0, .52, -.12, .5, .84, .5, L.color, Math.PI / 2], [box, 0, .58, .36, .62, .86, .26, L.color], [cone, 0, .92, -.42, .24, .34, .24, L.color], [cyl, 0, .84, -.08, .2, .2, .2, L.trim], [box, 0, .14, -.02, .56, .22, .92, 0x15181c], [box, 0, .1, -.58, .5, .14, .16, L.trim]]);
    else { const [g, c, t] = wedge(L.color, L.trim); e = shape([[g, 0, .06, -.18, .64, .92, .62, c], [box, 0, .5, .31, .64, .86, .38, c], [box, 0, .32, .06, .66, .1, .86, t], [box, 0, .07, .06, .52, .14, .8, 0x1b1f24]]); }
    this.cars = [new T.Mesh(e, mat)]; const c0 = car(0), c1 = car(1); for (let i = 0; i < L.cars; i++) this.cars.push(new T.Mesh(i % 2 ? c1 : c0, mat));
    for (const c of this.cars) { c.frustumCulled = false; c.matrixAutoUpdate = false; c.renderOrder = 5; this.group.add(c); }
    world.scene.add(this.group);
    const n = this.n = 70, g = this.pg = new T.BufferGeometry(); this.pp = new Float32Array(n * 3).fill(-999); this.pa = new Float32Array(n * 2); g.setAttribute('position', new T.BufferAttribute(this.pp, 3)); g.setAttribute('aA', new T.BufferAttribute(this.pa, 2)); this.pi = 0; this.pt = 0;
    this.smoke = new T.Points(g, new T.ShaderMaterial({ uniforms: world.u, transparent: true, depthWrite: false, vertexShader: `attribute vec2 aA;varying float vA;uniform vec2 uRes;void main(){vA=aA.x;vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(aA.y*uRes.y/-v.z,uRes.y*.2);}`,
      fragmentShader: `varying float vA;uniform vec3 uFog;uniform float uNight;void main(){float d=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.1,1.,d))*vA;gl_FragColor=vec4(mix(vec3(.93),uFog*.8+.12,.35+uNight*.4),a);}` }));
    this.smoke.frustumCulled = false; this.smoke.renderOrder = 6; if (this.steam) world.scene.add(this.smoke);
  }
  /** at(s) gives [x, z] at distance s along the route. size is one car length in map units. */
  place(at, s, len, size, dt, moving) {
    const m = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), w = this.w;
    this.cars.forEach((c, i) => {
      const f = s - i * size * 1.04, a = at(f + size * .45), b = at(f - size * .45), ya = w.y(a[0], a[1]), yb = w.y(b[0], b[1]);
      Z.set(b[0] - a[0], yb - ya, b[1] - a[1]); if (Z.lengthSq() < 1e-10) Z.set(1e-3, 0, 1e-3); Z.normalize(); X.set(Z.z, 0, -Z.x).normalize(); Y.crossVectors(Z, X);
      const g = size * .52; m.makeBasis(X.clone().multiplyScalar(g), Y.clone().multiplyScalar(g), Z.clone().multiplyScalar(size)); m.setPosition((a[0] + b[0]) / 2, (ya + yb) / 2 + .13, (a[1] + b[1]) / 2); c.matrix.copy(m); c.matrixWorldNeedsUpdate = true; c.visible = f > -size * .2;
    });
    if (!this.steam) return; this.pt += dt;
    for (let i = 0; i < this.n; i++) { this.pa[i * 2] *= Math.exp(-dt * .9); this.pa[i * 2 + 1] += dt * size * 1.1; this.pp[i * 3 + 1] += dt * size * .7; }
    if (moving && this.pt > .07) { this.pt = 0; const i = this.pi++ % this.n, p = at(s + size * .4); this.pp.set([p[0] + (Math.random() - .5) * size * .1, w.y(p[0], p[1]) + size * .72, p[1] + (Math.random() - .5) * size * .1], i * 3); this.pa[i * 2] = .62; this.pa[i * 2 + 1] = size * .5; }
    this.pg.attributes.position.needsUpdate = this.pg.attributes.aA.needsUpdate = true;
  }
  dispose() { this.w.scene.remove(this.group, this.smoke); }
}
