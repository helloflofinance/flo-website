/* flo hero: "busywork, folded".
   Loose paperwork tumbles in, gets caught by the flow, folds itself into the
   paper plane from the flo mark, and leaves in formation.

   One instanced mesh for the paper, one for the light trails. Everything is a
   pure function of (uTime, seed) in the vertex shader, so there is no per-paper
   work on the CPU and any frame can be reproduced:
     __floHero.hold(6)   freeze at t = 6s
     __floHero.play()    carry on                                            */
import * as THREE from './vendor/three.module.min.js';

const hero = document.getElementById('hero');
const canvas = document.getElementById('hero-c');

/* ---------- the paperwork: eight little documents drawn once to an atlas ---------- */
function paperAtlas() {
  const W = 256, H = 358, c = document.createElement('canvas');
  c.width = W * 4; c.height = H * 2;
  const g = c.getContext('2d');
  const ink = '#1b3a78', soft = '#a9bbdb', blue = '#144FCA', cyan = '#00a5d6';
  const line = (x, y, w, col = soft, h = 8) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const title = (t) => { g.fillStyle = ink; g.font = '600 30px Poppins, sans-serif'; g.fillText(t, 24, 54); line(24, 72, 208, blue, 4); };
  const docs = [
    () => { title('Invoice'); for (let i = 0; i < 5; i++) { line(24, 104 + i * 34, 110 + (i % 3) * 14); line(190, 104 + i * 34, 42, ink); } line(24, 290, 208, soft, 3); line(150, 308, 82, blue, 18); },
    () => { title('Missed calls'); for (let i = 0; i < 5; i++) { g.fillStyle = i < 3 ? '#e2574c' : soft; g.beginPath(); g.arc(38, 116 + i * 44, 10, 0, 7); g.fill(); line(62, 104 + i * 44, 120, ink); line(62, 120 + i * 44, 80); } },
    () => { title('Intake form'); for (let i = 0; i < 4; i++) { line(24, 96 + i * 58, 70); g.strokeStyle = soft; g.lineWidth = 3; g.strokeRect(25, 112 + i * 58, 206, 28); } },
    () => { title('Schedule'); for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) { g.fillStyle = (r * 5 + q) % 7 === 3 ? cyan : (r * 3 + q) % 5 === 1 ? blue : '#d5dff0'; g.fillRect(24 + q * 43, 98 + r * 46, 36, 38); } },
    () => { title('Inbox (48)'); for (let i = 0; i < 6; i++) { line(24, 98 + i * 40, 60, ink); line(94, 98 + i * 40, 138); line(24, 114 + i * 40, 170, '#d5dff0'); } },
    () => { title('Report'); [70, 120, 92, 160, 134].forEach((h, i) => { g.fillStyle = i === 3 ? cyan : blue; g.fillRect(28 + i * 42, 300 - h, 30, h); }); line(24, 304, 208, ink, 4); },
    () => { title('To do'); for (let i = 0; i < 6; i++) { g.strokeStyle = blue; g.lineWidth = 4; g.strokeRect(26, 98 + i * 40, 20, 20); line(60, 104 + i * 40, 100 + (i * 37) % 70); } },
    () => { title('Quote'); for (let i = 0; i < 4; i++) line(24, 100 + i * 24, 206 - (i * 31) % 80); g.strokeStyle = soft; g.lineWidth = 3; g.strokeRect(25, 210, 206, 60); line(24, 300, 110, ink, 4); },
  ];
  docs.forEach((d, i) => {
    g.save(); g.translate((i % 4) * W, (i >> 2) * H);
    g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, W, H); d(); g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/* ---------- one sheet that is also one plane ----------
   Half the sheet is a fan of four triangles from the nose. The same triangles
   are the tucked corner, the two wing panels and the keel once it is folded,
   so the sheet really folds into the plane rather than cross-fading to it. */
function paperGeometry() {
  const flat = { A: [0, 0, .70], B: [.5, 0, .70], C: [.5, 0, .16], D: [.5, 0, -.70], F: [.1, 0, -.70], E: [0, 0, -.70] };
  const fold = { A: [0, 0, .92], B: [.05, -.012, .20], C: [.29, .055, .02], D: [.60, .11, -.62], F: [.045, .02, -.56], E: [0, -.25, -.60] };
  const tris = [['A', 'B', 'C'], ['A', 'C', 'D'], ['A', 'D', 'F'], ['A', 'F', 'E']];
  const p = [], q = [], uv = [], st = [];
  for (const s of [1, -1]) for (const t of tris) for (const k of s > 0 ? t : [t[0], t[2], t[1]]) {   // mirrored half, mirrored winding
    p.push(flat[k][0] * s, flat[k][1], flat[k][2]);
    q.push(fold[k][0] * s, fold[k][1], fold[k][2]);
    uv.push(flat[k][0] * s + .5, .5 - flat[k][2] / 1.4);
    st.push(k === 'B' ? 0 : 1);           // corners tuck first, then the wings
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aFold', new THREE.Float32BufferAttribute(q, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aStage', new THREE.Float32BufferAttribute(st, 1));
  return g;
}

function trailGeometry(seg) {
  const p = [], idx = [];
  for (let i = 0; i <= seg; i++) p.push(i / seg, -1, 0, i / seg, 1, 0);
  for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  return g;
}

/* ---------- the path every sheet shares ---------- */
const FLOW = /* glsl */`
  uniform float uTime, uSize, uSpread;
  uniform vec3 uP0, uP1, uP2, uP3, uPointer;
  uniform float uGust;
  attribute vec4 aSeed;                      // phase, lane, jitter, document

  float ease(float a, float b, float x){ return smoothstep(a, b, x); }
  vec3 bez(float t){ float s = 1. - t;
    return s*s*s*uP0 + 3.*s*s*t*uP1 + 3.*s*t*t*uP2 + t*t*t*uP3; }

  /* wide and unruly at the start, tight at the fold, then tidy lanes */
  vec3 flowPos(float u){
    float a = aSeed.x * 91.7 + aSeed.z * 6.283;
    float mess = 1. - ease(.12, .46, u);
    float lanes = ease(.52, .92, u);
    vec3 loose = vec3(cos(a), sin(a * 1.31), sin(a * .73)) * (.55 + aSeed.z);
    loose += .35 * vec3(sin(uTime * .31 + a), cos(uTime * .27 + a * 1.7), sin(uTime * .23 + a * .6));
    vec3 formed = vec3(-abs(aSeed.y) * .55, aSeed.y * .86, aSeed.y * -.9 + (aSeed.z - .5) * 1.2);
    vec3 p = bez(u) + loose * mix(.62, 2.3, mess) * uSpread * (1. - lanes * .75) + formed * lanes * uSpread;
    vec3 d = p - uPointer; d.z *= .4;        // the visitor's cursor is a breeze
    float g = exp(-dot(d, d) * .55) * uGust;
    return p + normalize(d + 1e-4) * g * .95;
  }
  float phase(){ return fract(aSeed.x + uTime * .034); }
`;

const paperVert = /* glsl */`
  attribute vec3 aFold; attribute float aStage;
  varying vec2 vUv; varying vec3 vView; varying float vFold, vDoc, vFade, vTone;
  ${FLOW}
  mat3 spin(vec3 k, float a){ float c = cos(a), s = sin(a), t = 1. - c;
    return mat3(t*k.x*k.x+c, t*k.x*k.y+s*k.z, t*k.x*k.z-s*k.y,
                t*k.x*k.y-s*k.z, t*k.y*k.y+c, t*k.y*k.z+s*k.x,
                t*k.x*k.z+s*k.y, t*k.y*k.z-s*k.x, t*k.z*k.z+c); }
  void main(){
    float u = phase();
    float at = .41 + (aSeed.z - .5) * .06;
    float f = mix(ease(at, at + .055, u), ease(at + .035, at + .13, u), aStage);
    vec3 v = mix(position, aFold, f);
    v.y += sin(v.z * 3.6 + uTime * 1.3 + aSeed.x * 40.) * .055 * (1. - f);   // paper, not card

    vec3 c = flowPos(u), n = flowPos(min(u + .012, 1.));
    vec3 fwd = normalize(n - c + vec3(1e-4));
    vec3 side = normalize(cross(vec3(0., 1., 0.), fwd));
    vec3 up = cross(fwd, side);
    float settle = ease(.26, .47, u);
    /* show the top of the wing to the camera: a plane edge-on is just a line */
    mat3 aim = mat3(side, up, fwd) * spin(vec3(0., 0., 1.), .62 + sin(uTime * .8 + aSeed.x * 50.) * .10);
    vec3 axis = normalize(vec3(sin(aSeed.x * 77.), cos(aSeed.z * 41.), sin(aSeed.z * 93. + 1.)));
    float ang = (aSeed.x * 6.283 + uTime * (.25 + aSeed.z * .5));
    /* loose sheets start face-on so the documents can be read as they turn */
    mat3 tumble = spin(axis, ang) * spin(vec3(1., 0., 0.), 1.35);
    vec3 r = mix(tumble * v, aim * v, settle);

    float born = ease(.0, .07, u) * (1. - ease(.93, 1., u));
    float s = uSize * (.78 + aSeed.z * .45) * mix(.86, 1.0, f) * born;
    vec4 mv = modelViewMatrix * vec4(c + r * s, 1.);
    vView = mv.xyz; vUv = uv; vFold = f; vDoc = aSeed.w; vFade = born; vTone = fract(aSeed.x * 13.7 + aSeed.z);
    gl_Position = projectionMatrix * mv;
  }`;

const paperFrag = /* glsl */`
  precision highp float;
  uniform sampler2D uAtlas; uniform vec3 uFog; uniform vec2 uFogR; uniform float uShow;
  varying vec2 vUv; varying vec3 vView; varying float vFold, vDoc, vFade, vTone;
  void main(){
    vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
    if (dot(n, vView) > 0.) n = -n;
    vec2 cell = vec2(mod(vDoc, 4.), 1. - floor(vDoc / 4.));
    vec3 doc = texture2D(uAtlas, (cell + clamp(vUv, .004, .996)) / vec2(4., 2.)).rgb;
    if (!gl_FrontFacing) doc = mix(doc, vec3(.90, .94, 1.), .82);      // blank back
    /* once folded, the sheet takes the colour of the mark */
    vec3 mark = mix(vec3(.02, .16, .62), vec3(.06, .78, 1.), clamp((1. - vUv.y) * .85 + n.y * .25 + vTone * .35 - .22, 0., 1.));
    vec3 base = mix(doc, mark, vFold * .97);
    float key = max(dot(n, normalize(vec3(-.35, .75, .55))), 0.);
    float rim = pow(1. - abs(dot(n, normalize(vView))), 2.5);
    vec3 col = base * (mix(vec3(.17, .24, .46), vec3(.30, .42, .72), n.y * .5 + .5) + vec3(1., .97, .92) * key * .66);
    col += vec3(0., .62, 1.) * rim * (.20 + .45 * vFold);
    float fog = smoothstep(uFogR.x, uFogR.y, -vView.z);
    col = mix(col, uFog, fog * .93);
    gl_FragColor = vec4(col, uShow * smoothstep(0., .35, vFade));
    #include <colorspace_fragment>
  }`;

const trailVert = /* glsl */`
  varying float vK, vE, vA; ${FLOW}
  void main(){
    float u = phase(), k = position.x;
    float w = max(u - k * .17, 0.);
    vec4 a = modelViewMatrix * vec4(flowPos(w), 1.);
    vec4 b = modelViewMatrix * vec4(flowPos(w + .008), 1.);
    vec2 d = normalize(b.xy - a.xy + 1e-5);
    a.xy += vec2(-d.y, d.x) * position.y * .026 * (1. - k * .6);
    vK = k; vE = position.y;
    vA = ease(.50, .64, u) * (1. - ease(.90, .99, u)) * ease(.42, .54, w);
    gl_Position = projectionMatrix * a;
  }`;
const trailFrag = /* glsl */`
  precision highp float; uniform float uShow; varying float vK, vE, vA;
  void main(){ float a = pow(1. - vK, 1.7) * (1. - vE * vE) * vA * 1.0 * uShow;
    gl_FragColor = vec4(mix(vec3(.45, .92, 1.), vec3(.05, .35, 1.), vK) * a, a); }`;

/* ---------- scene ---------- */
function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, .1, 60);
  cam.position.z = 10;

  const small = Math.min(innerWidth, innerHeight) < 600;
  const N = small ? 34 : 84;
  const seeds = new Float32Array(N * 4);
  let r = 7;                                                     // seeded: same picture every load
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    seeds[i * 4] = (i + rnd() * .7) / N;
    seeds[i * 4 + 1] = (i * 3 % 7) - 3;
    seeds[i * 4 + 2] = rnd();
    seeds[i * 4 + 3] = i * 5 % 8;
  }
  const seedAttr = new THREE.InstancedBufferAttribute(seeds, 4);

  const shared = {
    uTime: { value: 0 }, uSize: { value: 1 }, uSpread: { value: 1 }, uShow: { value: 0 }, uGust: { value: 0 },
    uP0: { value: new THREE.Vector3() }, uP1: { value: new THREE.Vector3() },
    uP2: { value: new THREE.Vector3() }, uP3: { value: new THREE.Vector3() },
    uPointer: { value: new THREE.Vector3(99, 99, 0) },
    uAtlas: { value: paperAtlas() }, uFog: { value: new THREE.Color(0x03103a) }, uFogR: { value: new THREE.Vector2(9, 16.5) },
  };
  const add = (geo, vertexShader, fragmentShader, extra) => {
    geo.setAttribute('aSeed', seedAttr); geo.instanceCount = N;
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: shared, vertexShader, fragmentShader, transparent: true, ...extra }));
    m.frustumCulled = false; scene.add(m); return m;
  };
  add(paperGeometry(), paperVert, paperFrag, { side: THREE.DoubleSide, depthWrite: true });
  add(trailGeometry(small ? 14 : 26), trailVert, trailFrag, { blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

  /* Landscape: the flow owns the right side and the headline the left.
     Portrait: it is a different picture, a band underneath the copy. */
  function frame() {
    const w = hero.clientWidth, h = hero.clientHeight, a = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2));
    renderer.setSize(w, h, false);
    cam.aspect = a; cam.updateProjectionMatrix();
    const Y = Math.tan(cam.fov * Math.PI / 360) * cam.position.z, X = Y * a;
    if (a > 1) {
      shared.uP0.value.set(-X * .05, -Y * 1.12, -4.2);
      shared.uP1.value.set(X * 1.12, -Y * 1.12, -.6);
      shared.uP2.value.set(X * .22, Y * .16, .4);
      shared.uP3.value.set(X * 1.30, Y * 1.22, 1.2);
      shared.uSize.value = Math.min(.74, X * .125); shared.uSpread.value = Math.min(1, X / 5.6);
    } else {
      shared.uP0.value.set(-X * 1.1, -Y * 1.12, -1.6);
      shared.uP1.value.set(X * 1.5, -Y * 1.02, -.6);
      shared.uP2.value.set(-X * .9, -Y * .46, .3);
      shared.uP3.value.set(X * 1.7, -Y * .30, .2);
      shared.uSize.value = .60; shared.uSpread.value = .46;
    }
  }
  frame();
  new ResizeObserver(frame).observe(hero);

  let held = false, visible = true, raf = 0, last = 0, t = 0, age = 0, gust = 0;
  const aim = new THREE.Vector3(99, 99, 0), eye = { x: 0, y: 0 };
  if (matchMedia('(hover: hover)').matches) hero.addEventListener('pointermove', (e) => {
    const b = hero.getBoundingClientRect();
    const nx = (e.clientX - b.left) / b.width * 2 - 1, ny = 1 - (e.clientY - b.top) / b.height * 2;
    const Y = Math.tan(cam.fov * Math.PI / 360) * cam.position.z;
    if (aim.x > 90) shared.uPointer.value.set(nx * Y * cam.aspect, ny * Y, 0);
    aim.set(nx * Y * cam.aspect, ny * Y, 0); eye.x = nx; eye.y = ny; gust = 1;
  }, { passive: true });

  const draw = () => { shared.uTime.value = t; renderer.render(scene, cam); };
  function tick(now) {
    raf = 0; if (held || !visible || document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; age += dt;
    t += dt * (1 + 5 * Math.exp(-age * 1.5));                    // arrives in a rush, settles into a drift
    shared.uShow.value = Math.min(1, age / .9);
    gust *= Math.exp(-dt * .9); shared.uGust.value += (gust - shared.uGust.value) * Math.min(1, dt * 5);
    shared.uPointer.value.lerp(aim, Math.min(1, dt * 6));
    cam.position.x += (eye.x * .28 - cam.position.x) * Math.min(1, dt * 2);
    cam.position.y += (eye.y * .18 - cam.position.y) * Math.min(1, dt * 2);
    cam.lookAt(0, 0, 0);
    draw();
    if (age > .15) hero.classList.add('hero-live');
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && !held) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible) wake(); }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); held = true; hero.classList.remove('hero-live'); });
  canvas.addEventListener('webglcontextrestored', () => { held = false; wake(); });

  window.__floHero = {
    uniforms: shared, renderer,
    hold(at = 6) { held = true; t = at; shared.uShow.value = 1; draw(); hero.classList.add('hero-live'); },
    play() { held = false; wake(); },
  };
}

/* The atlas is drawn with the page font, so wait for it (but not for long). */
const font = document.fonts ? Promise.race([document.fonts.load('600 30px Poppins'), new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
font.catch(() => {}).then(start);
