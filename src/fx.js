import * as THREE from 'three';
import { crest, rankColor } from './ranks.js';

// Filled in by world.js. Fire/glow/ember palette index: 0 orange, 1 spirit teal, 2 fel violet, 3 sickly green.
export const fires = [], glows = [], embers = [], mists = [], banners = [];
const PAL = [['#fff0b0', '#ff8a1c', '#d1290a'], ['#eafffb', '#3fe0cf', '#0f6f8f'], ['#f7e2ff', '#b25cff', '#5a16b8'], ['#f6ffd0', '#9dff3c', '#2f7a12']];

/** Original guild mark: a lightning bolt splitting a spiked drum ring. Not a Blizzard emblem. */
export function emblem(g, r, ring, bolt) {
  g.lineWidth = r * 0.17; g.strokeStyle = ring; g.fillStyle = ring;
  g.beginPath(); g.arc(0, 0, r * 0.72, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * Math.PI * 2 + Math.PI / 8); g.beginPath(); g.moveTo(-r * 0.13, -r * 0.76); g.lineTo(0, -r * 1.06); g.lineTo(r * 0.13, -r * 0.76); g.fill(); g.restore(); }
  g.fillStyle = bolt; g.beginPath();
  [[0.2, -0.98], [-0.42, 0.1], [-0.06, 0.1], [-0.24, 0.98], [0.44, -0.2], [0.06, -0.2]].forEach(([x, y], i) => i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r));
  g.closePath(); g.fill();
}

function quads(list, stride) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => f.slice(0, 4))), 4));
  const cols = i => new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => new THREE.Color(PAL[f[4]][i]).toArray())), 3);
  g.setAttribute('c0', cols(0)); g.setAttribute('c1', cols(1)); g.setAttribute('c2', cols(2));
  g.instanceCount = list.length;
  return g;
}

const BILL = `attribute vec4 at; attribute vec3 c0,c1,c2; varying vec2 u; varying vec3 v0,v1,v2; varying float ph; uniform float t;`;

export function buildFx(scene) {
  const time = { value: 0 };
  const flame = new THREE.Mesh(quads(fires), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: time },
    vertexShader: `${BILL}
      void main(){ u=position.xy+.5; v0=c0; v1=c1; v2=c2; ph=at.x*3.1+at.z*1.7;
        vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
        vec3 w=at.xyz+right*position.x*at.w*.95+vec3(0.,(position.y+.12)*at.w*1.5,0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec2 u; varying vec3 v0,v1,v2; varying float ph; uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 p=u; float s=t*1.9+ph;
        float w=n(vec2(p.x*3.5+ph,p.y*3.-s))*.65+n(vec2(p.x*8.,p.y*6.-s*1.8))*.35;
        p.x+=(w-.5)*.42*p.y; float d=abs(p.x-.5)*2.;
        float shape=(1.-p.y)*smoothstep(0.,.12,p.y); float f=smoothstep(.0,.55,shape*1.35+(w-.55)*.75-d*d*1.15);
        vec3 c=mix(v2,v1,smoothstep(.1,.6,f)); c=mix(c,v0,smoothstep(.65,1.,f*(1.15-p.y)));
        gl_FragColor=vec4(c*f*1.25,f); }`,
  }));
  const halo = new THREE.Mesh(quads(glows), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: time },
    vertexShader: `${BILL}
      void main(){ u=position.xy*2.; v1=c1; ph=1.+.09*sin(t*7.+at.x*5.)+.06*sin(t*13.+at.z*3.);
        vec4 m=viewMatrix*vec4(at.xyz,1.); m.xy+=position.xy*at.w; m.z+=.4; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec2 u; varying vec3 v1; varying float ph; void main(){ float d=max(0.,1.-length(u)); gl_FragColor=vec4(v1*d*d*.5*ph,1.); }`,
  }));
  // low fog that never quite holds still
  const mist = new THREE.Mesh(quads(mists), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: time },
    vertexShader: `${BILL}
      void main(){ u=position.xy*2.; v1=c1; ph=at.x*1.3+at.z; vec4 m=viewMatrix*vec4(at.xyz+vec3(sin(t*.23+ph)*.5,0.,0.),1.); m.xy+=position.xy*vec2(at.w*1.35,at.w*.5); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec2 u; varying vec3 v1; varying float ph; uniform float t; void main(){ float d=max(0.,1.-length(u)); float n=.72+.28*sin(u.x*5.+t*.7+ph)*cos(u.y*4.-t*.5+u.x*2.); gl_FragColor=vec4(mix(vec3(.78,.86,.7),v1,.25),min(.8,d*1.25)*d*n*.85); }`,
  }));
  // embers
  const N = 26, pos = [], col = [], ph = [];
  for (const [x, y, z, s, k] of embers) for (let i = 0; i < N; i++) { pos.push(x, y, z); col.push(...new THREE.Color(PAL[k][1]).toArray()); ph.push(Math.random() * 10, s, Math.random() * 6.28); }
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); eg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); eg.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 3));
  const ember = new THREE.Points(eg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: time },
    vertexShader: `attribute vec3 ph,color; varying vec4 c; uniform float t;
      void main(){ float l=fract(t*.16+ph.x); vec3 p=position; float r=ph.y*(.35+l*1.5);
        p+=vec3(cos(ph.z+l*4.+t*.3)*r,l*5.5*(.6+ph.y*.5),sin(ph.z+l*5.)*r);
        vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(46./-m.z,1.5,6.); c=vec4(color*1.3,(1.-l)*smoothstep(0.,.08,l)); }`,
    fragmentShader: `varying vec4 c; void main(){ float d=length(gl_PointCoord-.5); if(d>.5)discard; gl_FragColor=vec4(c.rgb,c.a*(1.-d*1.6)); }`,
  }));
  for (const m of [flame, halo, ember, mist]) { m.frustumCulled = false; scene.add(m); }
  flame.renderOrder = 4; halo.renderOrder = 5; ember.renderOrder = 6; mist.renderOrder = 3;

  // banners: one mesh per design (guild mark, or a rank's crest), cloth sway in the vertex shader
  for (const rank of new Set(banners.map(q => q.rank))) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 480; const g = c.getContext('2d');
  g.fillStyle = rank ? '#' + new THREE.Color(rankColor(rank)).lerp(new THREE.Color('#0d0607'), 0.9).getHexString() : '#8d1a14'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 400); g.lineTo(213, 470); g.lineTo(170, 405); g.lineTo(128, 480); g.lineTo(86, 405); g.lineTo(43, 470); g.lineTo(0, 400); g.fill();
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 900; i++) { g.globalAlpha = 0.1; g.fillStyle = i % 2 ? '#000' : '#ff7a5a'; g.fillRect(Math.random() * 256, Math.random() * 480, 2, 14); }
  g.globalAlpha = 1; g.strokeStyle = '#2a0b08'; g.lineWidth = 22; g.strokeRect(0, -20, 256, 560); g.strokeStyle = rank === undefined ? '#d9a441' : rankColor(rank); g.lineWidth = 4; g.strokeRect(17, 12, 222, 540);
  g.translate(128, 205); if (rank === undefined) emblem(g, 88, '#1b0b09', '#f0c260'); else crest(g, 104, rank);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const P = [], U = [], I = [], NM = [];
  for (const q of banners.filter(q => q.rank === rank)) {
    const base = P.length / 3, cx = Math.cos(q.ry), sx = Math.sin(q.ry);
    for (let y = 0; y <= 6; y++) for (let x = 0; x <= 3; x++) { const lx = (x / 3 - 0.5) * q.w; P.push(q.x + lx * cx, q.y - y / 6 * q.h, q.z - lx * sx); U.push(x / 3, 1 - y / 6); NM.push(sx, 0.25, cx); }
    for (let y = 0; y < 6; y++) for (let x = 0; x < 3; x++) { const a = base + y * 4 + x; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
  }
  const bg = new THREE.BufferGeometry(); bg.setIndex(I);
  bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(NM, 3));
  const bm = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  bm.onBeforeCompile = s => { s.uniforms.t = time; s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position; float k=(1.-uv.y); transformed+=normal*(sin(t*1.7+position.x*.7+uv.y*4.)*.13+.1)*k; transformed.x+=sin(t*1.1+position.z)*.05*k;`); };
  const cloth = new THREE.Mesh(bg, bm); cloth.castShadow = true; scene.add(cloth);
  }
  return time;
}

let rune;
export function runeDecal(scene, x, z, r) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256);
  g.strokeStyle = g.fillStyle = '#c78bff'; g.shadowColor = '#9a3cff'; g.shadowBlur = 16;
  for (const [R, w] of [[238, 5], [196, 3], [104, 3]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); }
  g.lineWidth = 4; for (const o of [0, Math.PI]) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = o + i / 3 * Math.PI * 2; g.lineTo(Math.cos(a) * 196, Math.sin(a) * 196); } g.stroke(); }
  for (let i = 0; i < 16; i++) { g.save(); g.rotate(i / 16 * Math.PI * 2); g.translate(0, -217); g.lineWidth = 4; g.beginPath(); g.moveTo(-7, 11); g.lineTo(0, -11); g.lineTo(i % 3 ? 8 : 2, 4 - i % 5 * 2); if (i % 2) { g.moveTo(-8, -3); g.lineTo(8, -5); } g.stroke(); g.restore(); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, 0.03, z); scene.add(m); rune = m;
}
export function tickRune(t) { if (rune) { rune.rotation.y = t * 0.12; rune.material.opacity = 0.62 + Math.sin(t * 1.3) * 0.2; } }
