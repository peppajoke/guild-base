// Low-poly geometry builder: every static prop is baked into a few big vertex-coloured meshes.
import * as THREE from 'three';

let seed = 7;
export const srand = s => { seed = s; };
export const rnd = (a = 1, b) => {
  seed = (seed * 16807) % 2147483647;
  const r = (seed - 1) / 2147483646;
  return b === undefined ? r * a : a + r * (b - a);
};

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _c = new THREE.Color();

export class Builder {
  constructor() { this.pos = []; this.col = []; this.stack = [new THREE.Matrix4()]; }

  /** Run fn with everything it adds moved to x,y,z and turned by ry. */
  at(x, y, z, ry, fn, s = 1) {
    const m = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(s, s, s));
    this.stack.push(this.stack.at(-1).clone().multiply(m));
    fn(this);
    this.stack.pop();
  }

  /** Add a geometry. opt: p position, r rotation, s scale, jit vertex wobble, ao darkening toward the base, vary per-face shade. */
  add(geo, color, opt = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const a = g.attributes.position, { p = [0, 0, 0], r = [0, 0, 0], s = 1, jit = 0, ao = 0.35, vary = 0.1 } = opt;
    const sc = Array.isArray(s) ? s : [s, s, s];
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s.set(...sc)).premultiply(this.stack.at(-1));
    const pts = [], seen = new Map();
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < a.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(a, i);
      if (jit) {
        const k = `${Math.round(v.x * 100)},${Math.round(v.y * 100)},${Math.round(v.z * 100)}`;
        if (!seen.has(k)) seen.set(k, [rnd(-jit, jit), rnd(-jit, jit), rnd(-jit, jit)]);
        const o = seen.get(k); v.x += o[0]; v.y += o[1]; v.z += o[2];
      }
      v.applyMatrix4(_m); pts.push(v); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y);
    }
    const base = new THREE.Color(color), span = Math.max(hi - lo, 0.001);
    for (let i = 0; i < pts.length; i += 3) {
      const f = 1 + rnd(-vary, vary);
      for (let k = 0; k < 3; k++) {
        const v = pts[i + k];
        const shade = f * (1 - ao + ao * Math.min(1, (v.y - lo) / span + 0.15));
        _c.copy(base).multiplyScalar(shade);
        this.pos.push(v.x, v.y, v.z); this.col.push(_c.r, _c.g, _c.b);
      }
    }
    return this;
  }

  box(w, h, d, color, x = 0, y = 0, z = 0, opt = {}) { return this.add(new THREE.BoxGeometry(w, h, d), color, { p: [x, y + h / 2, z], ...opt }); }
  cyl(r1, r2, h, n, color, x = 0, y = 0, z = 0, opt = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, n), color, { p: [x, y + h / 2, z], ...opt }); }
  cone(r, h, n, color, x = 0, y = 0, z = 0, opt = {}) { return this.add(new THREE.ConeGeometry(r, h, n), color, { p: [x, y + h / 2, z], ...opt }); }
  rock(r, color, x = 0, y = 0, z = 0, opt = {}) { return this.add(new THREE.IcosahedronGeometry(r, 1), color, { p: [x, y, z], jit: r * 0.16, vary: 0.14, r: [0, rnd(6), 0], ...opt }); }

  /** Beam between two points. */
  beam(ax, ay, az, bx, by, bz, r, color, r2 = r, n = 6) {
    const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz), d = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(r2, r, d.length(), n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    return this.add(g, color, { p: a.add(b).multiplyScalar(0.5).toArray(), ao: 0.15 });
  }

  /** Curved tapering horn/tusk through a list of points. */
  horn(pts, r, color, n = 6) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const N = 7;
    for (let i = 0; i < N; i++) {
      const a = c.getPoint(i / N), b = c.getPoint((i + 1) / N);
      this.beam(a.x, a.y, a.z, b.x, b.y, b.z, r * (1 - i / N) + 0.01, color, r * (1 - (i + 1) / N) + 0.005, n);
    }
    return this;
  }

  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, material);
  }
}
