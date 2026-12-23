/* Aweltia Consulting – 3D príbeh v úvode stránky.
   Úvod: časti značky a rozhádzané čiary sa vznášajú (chaos).
   Krok 2: všetko sa zoradí do stĺpcového grafu, mosadzný stĺpec je hlavná príčina.
   Krok 3: časti sa po jednej poskladajú do značky Aweltia, mosadzná priečka zapadne posledná.
   Ťahy značky sú tmavomodrý smalt, priečka brúsená mosadz.
   Bez WebGL alebo pri obmedzení pohybu v systéme sa zobrazí pokojná verzia (trieda .anim chýba). */
import * as THREE from "./three.module.min.js";

const root = document.documentElement;
const sec = document.getElementById("pribeh");
const cv = document.getElementById("hs-canvas");
if (root.classList.contains("anim") && sec && cv) {
  try { start(); } catch (err) { root.classList.remove("anim"); }
}

function start() {
  /* ---------- pomocné funkcie ---------- */
  const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  const eio = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const back = (x) => { x = cl(x); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const lp = (a, b, t) => a + (b - a) * t;
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const W = (x, y) => [x - 60, 52 - y]; // súradnice loga (SVG) -> svet

  const stage = sec.querySelector(".hs-stage");
  const art = document.getElementById("hs-art");
  const panels = sec.querySelectorAll(".hs-panel");
  const dots = sec.querySelectorAll(".hs-dots li");
  const dotsBox = sec.querySelector(".hs-dots");
  const label = document.getElementById("hs-label");
  const word = document.getElementById("hs-word");
  const hint = document.getElementById("hs-hint");
  const wash = document.getElementById("hs-wash");

  /* ---------- renderer, kamera, svetlo ---------- */
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.08;
  const S = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(26, 1, 40, 4000);

  { // mäkké štúdio do odleskov
    const e = new THREE.Scene();
    e.background = new THREE.Color(0x565c6c);
    const box = (c, k, x, y, z, w, h) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m);
    };
    box("#ffffff", 5, 0, 7, 6, 7, 2.5);
    box("#fff1dc", 3, -7, 2, 4, 2.5, 7);
    box("#dfe8ff", 2.4, 7, 1, 3, 2.5, 7);
    box("#ffffff", 1.2, 0, -6, 5, 12, 2);
    box("#ffe6c2", 2, 4, 3, -7, 6, 3);
    box("#fff0d8", 1.5, -2, 2, 8, 7, 4); // mäkký panel spredu, aby mosadz svietila aj pri pohľade spredu
    box("#ffffff", 1.1, 3, -2, 8, 4, 3);
    const pm = new THREE.PMREMGenerator(R);
    S.environment = pm.fromScene(e, 0.03).texture;
  }
  const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-160, 220, 300); S.add(key);
  S.add(new THREE.HemisphereLight(0xffffff, 0x2a3a66, 0.35));
  const sweep = new THREE.PointLight(0xfff0d6, 0, 260, 1.6); S.add(sweep);

  const enamel = new THREE.MeshPhysicalMaterial({ color: 0xeef1f8, roughness: .32, metalness: .04, clearcoat: .7, clearcoatRoughness: .18, envMapIntensity: .75 });
  const brass = new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#e2bf7e"), metalness: 1, roughness: .34, envMapIntensity: 1.35 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x9fb0dd, roughness: .42, metalness: .15, clearcoat: .5, clearcoatRoughness: .3 });
  const C = { light: new THREE.Color(0xeef1f8), blue: new THREE.Color("#1b2f6e"), soft: new THREE.Color(0x9fb0dd) };

  const G = new THREE.Group(); S.add(G);

  /* ---------- hranol so zrazenými hranami z ľubovoľného štvoruholníka ---------- */
  const TRIS = 28;
  function inset(q, d) {
    const n = [], e = [];
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      e.push([dx / L, dy / L]); n.push([-dy / L, dx / L]);
    }
    const out = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 3) % 4; // predchádzajúca hrana
      const p1 = [q[i][0] + n[j][0] * d[j], q[i][1] + n[j][1] * d[j]], d1 = e[j];
      const p2 = [q[i][0] + n[i][0] * d[i], q[i][1] + n[i][1] * d[i]], d2 = e[i];
      const cr = d1[0] * d2[1] - d1[1] * d2[0];
      let x, y;
      if (Math.abs(cr) < 1e-6) { x = p2[0]; y = p2[1]; }
      else { const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / cr; x = p1[0] + d1[0] * t; y = p1[1] + d1[1] * t; }
      const mx = x - q[i][0], my = y - q[i][1], ml = Math.hypot(mx, my), lim = Math.max(d[i], d[j]) * 3.2;
      if (ml > lim) { x = q[i][0] + mx / ml * lim; y = q[i][1] + my / ml * lim; }
      out.push([x, y]);
    }
    return out;
  }
  function fillPrism(arr, q, depth, bev, flat) {
    const h = depth / 2, hb = h - bev;
    const d = [0, 1, 2, 3].map((i) => (flat & (1 << i) ? 0 : bev));
    const I = inset(q, d);
    let k = 0;
    const v = (p, z) => { arr[k++] = p[0]; arr[k++] = p[1]; arr[k++] = z; };
    const tri = (a, za, b, zb, c, zc) => { v(a, za); v(b, zb); v(c, zc); };
    tri(I[0], h, I[1], h, I[2], h); tri(I[0], h, I[2], h, I[3], h);
    tri(I[0], -h, I[2], -h, I[1], -h); tri(I[0], -h, I[3], -h, I[2], -h);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      tri(I[i], h, q[j], hb, I[j], h); tri(I[i], h, q[i], hb, q[j], hb);
      tri(q[i], hb, q[j], -hb, q[j], hb); tri(q[i], hb, q[i], -hb, q[j], -hb);
      tri(I[i], -h, I[j], -h, q[j], -hb); tri(I[i], -h, q[j], -hb, q[i], -hb);
    }
  }
  const area = (q) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

  /* ---------- časti značky ---------- */
  const LOGO = [
    { k: "p1", pts: [[0.75, 8], [11.25, 8], [39.54, 96], [29.04, 96]], a: -17.8, z: 0 },
    { k: "p2", pts: [[119.25, 8], [108.75, 8], [80.46, 96], [90.96, 96]], a: 17.8, z: 0 },
    { k: "p3", pts: [[60, 17.49], [60, 42.51], [36.71, 96], [25.81, 96]], a: 20.3, z: .35 },
    { k: "p4", pts: [[60, 17.49], [94.19, 96], [83.29, 96], [60, 42.51]], a: -20.3, z: .35 },
    { k: "bar", pts: [[42.6, 66.5], [77.4, 66.5], [77.4, 73.5], [42.6, 73.5]], a: 90, z: 2.2 }
  ];
  const CHAOS = {
    p1: { x: -96, y: 40, z: -40, rx: .6, ry: -.9, rz: -.9, s: .8 },
    p2: { x: 92, y: -34, z: 30, rx: -.5, ry: .7, rz: 1.1, s: .75 },
    p3: { x: 40, y: 56, z: -70, rx: .9, ry: .4, rz: 1.9, s: .8 },
    p4: { x: -58, y: -48, z: 20, rx: -.7, ry: -.5, rz: -1.3, s: .75 },
    bar: { x: 70, y: 30, z: 50, rx: .4, ry: .9, rz: .5, s: 1.1 }
  };
  const pieces = [];
  LOGO.forEach((L) => {
    let svg = L.pts.slice();
    let w = svg.map((p) => W(p[0], p[1]));
    if (area(w) < 0) { svg.reverse(); w.reverse(); }
    let flat = 0;
    for (let i = 0; i < 4; i++) { const a = svg[i], b = svg[(i + 1) % 4]; if (Math.abs(a[0] - 60) < .01 && Math.abs(b[0] - 60) < .01) flat |= 1 << i; }
    const ch = CHAOS[L.k];
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(TRIS * 9);
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const mesh = new THREE.Mesh(geo, L.k === "bar" ? brass : enamel);
    mesh.frustumCulled = false; G.add(mesh);
    pieces.push({ logo: true, isBar: L.k === "bar", svg, A: w, flat, depth: 9, bev: 1.1, a: L.a, zf: L.z, ch, mesh, geo, arr,
      delay: L.k === "bar" ? .055 : { p1: 0, p2: .012, p3: .024, p4: .036 }[L.k] });
  });
  for (let i = 0; i < 12; i++) {
    const L = 24 + rnd() * 44;
    const geo = new THREE.BufferGeometry(), arr = new Float32Array(TRIS * 9);
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const mesh = new THREE.Mesh(geo, steel); mesh.frustumCulled = false; G.add(mesh);
    const ang = rnd() * Math.PI;
    pieces.push({ logo: false, isBar: false, len: L, flat: 0, depth: 3.2, bev: .55, mesh, geo, arr, delay: rnd() * .05,
      ch: { x: -120 + rnd() * 240, y: -66 + rnd() * 132, z: -110 + rnd() * 150, rx: rnd() * 2 - 1, ry: rnd() * 2 - 1, rz: ang, s: 1 } });
  }
  pieces.forEach((p) => { p.ph = rnd() * 6.283; p.fr = .25 + rnd() * .35; });

  /* ---------- Paretov graf: mosadz je najvyšší stĺpec ---------- */
  const order = pieces.slice().sort((a, b) => (b.isBar - a.isBar) || (b.logo - a.logo) || ((b.len || 0) - (a.len || 0)));
  const n = order.length, x0 = -32, gap = 184 / (n - 1), BW = 7.6, BASE = 104;
  order.forEach((p, idx) => {
    const h = 88 * Math.pow(.8, idx) + 6, X = x0 + idx * gap;
    const rect = { l: X - BW / 2, r: X + BW / 2, t: BASE - h, b: BASE };
    if (p.logo) {
      const c = p.svg.reduce((s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4], [0, 0]);
      const ang = -p.a * Math.PI / 180, co = Math.cos(ang), si = Math.sin(ang);
      const rot = p.svg.map((q) => { const dx = q[0] - c[0], dy = q[1] - c[1]; return [dx * co - dy * si, dx * si + dy * co]; });
      const ix = [0, 1, 2, 3].sort((i, j) => rot[i][1] - rot[j][1]);
      const top = ix.slice(0, 2).sort((i, j) => rot[i][0] - rot[j][0]), bot = ix.slice(2).sort((i, j) => rot[i][0] - rot[j][0]);
      const t = []; t[top[0]] = [rect.l, rect.t]; t[top[1]] = [rect.r, rect.t]; t[bot[0]] = [rect.l, rect.b]; t[bot[1]] = [rect.r, rect.b];
      p.B = t.map((q) => W(q[0], q[1]));
      if (area(p.B) < 0) p.badB = true;
    } else {
      p.B = [[rect.l, rect.b], [rect.r, rect.b], [rect.r, rect.t], [rect.l, rect.t]].map((q) => W(q[0], q[1]));
      const cx = (rect.l + rect.r) / 2, cy = (rect.t + rect.b) / 2, hl = p.len / 2;
      p.A = [[cx - 1.6, cy + hl], [cx + 1.6, cy + hl], [cx + 1.6, cy - hl], [cx - 1.6, cy - hl]].map((q) => W(q[0], q[1]));
    }
    p.chartTop = W(X, BASE - h);
  });
  // os grafu
  const axis = new THREE.Mesh(new THREE.BoxGeometry(200, .7, .7), new THREE.MeshBasicMaterial({ color: 0x8e9cc8, transparent: true, opacity: .6 }));
  axis.position.set(W(60, BASE + .8)[0] + 0, W(60, BASE + .8)[1], 0); G.add(axis);
  const barPiece = pieces.find((p) => p.isBar);

  /* ---------- rozmer a kamera ---------- */
  let Wd = 1, Hd = 1, narrow = false, ppu = 1;
  function size() {
    const r = stage.getBoundingClientRect();
    Wd = Math.max(1, r.width); Hd = Math.max(1, r.height);
    narrow = Wd < 900;
    R.setSize(Wd, Hd, false);
    let ax, ay, aw, ah;
    if (narrow) { ax = 0; ay = 0; aw = Wd; ah = Hd * .52; }
    else { const a = art.getBoundingClientRect(); ax = a.left - r.left; ay = 0; aw = Math.max(200, a.width + 60); ah = Hd; ax -= 30; }
    const upp = Math.max(236 / aw, 190 / ah);
    const visH = Hd * upp;
    const dist = visH / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    cam.aspect = Wd / Hd;
    cam.position.set(0, 0, dist);
    cam.lookAt(0, 0, 0);
    cam.setViewOffset(Wd, Hd, Wd / 2 - (ax + aw / 2), Hd / 2 - (ay + ah / 2), Wd, Hd);
    cam.updateProjectionMatrix();
    ppu = 1 / upp;
  }

  /* ---------- farby pozadia ---------- */
  const BG = { royal: [27, 47, 110], deep: [19, 32, 77], cream: [250, 247, 240] };
  const mixc = (a, b, t) => a.map((v, i) => Math.round(lp(v, b[i], t)));
  const v3 = new THREE.Vector3();
  function toScreen(x, y, z) {
    v3.set(x, y, z); G.localToWorld(v3); v3.project(cam);
    return [(v3.x + 1) / 2 * Wd, (1 - v3.y) / 2 * Hd];
  }

  /* ---------- kreslenie ---------- */
  let mx = 0, my = 0, tmx = 0, tmy = 0, lastStep = -1;
  const shape = [[0, 0], [0, 0], [0, 0], [0, 0]], local = [[0, 0], [0, 0], [0, 0], [0, 0]];
  function progress() {
    const r = sec.getBoundingClientRect(), span = r.height - innerHeight;
    return span > 0 ? cl(-r.top / span) : 0;
  }
  function draw(time) {
    const p = progress(), t = time / 1000;
    mx = lp(mx, tmx, .05); my = lp(my, tmy, .05);
    let e2avg = 0;
    for (const q of pieces) {
      const e1 = eio((p - .30 - q.delay) / .16);
      const lin2 = (p - .58 - q.delay) / .17;
      const e2 = q.isBar ? back(lin2) : eio(lin2);
      const e2c = cl(e2);
      e2avg += e2c / pieces.length;
      const u = q.logo ? e1 * (1 - e2c) : e1;
      let cx = 0, cy = 0;
      for (let i = 0; i < 4; i++) { const x = lp(q.A[i][0], q.B[i][0], u), y = lp(q.A[i][1], q.B[i][1], u); shape[i][0] = x; shape[i][1] = y; cx += x / 4; cy += y / 4; }
      for (let i = 0; i < 4; i++) { local[i][0] = shape[i][0] - cx; local[i][1] = shape[i][1] - cy; }
      fillPrism(q.arr, local, q.depth, q.bev, q.flat);
      q.geo.attributes.position.needsUpdate = true;
      q.geo.computeVertexNormals();
      const k = 1 - e1, ch = q.ch, ph = t * q.fr + q.ph;
      const hero = 1 - sm((p - .05) / .2); // v úvode sa časti vznášajú pokojnejšie
      const dx = Math.sin(ph) * 5 * k, dy = Math.cos(ph * .8) * 4 * k;
      // pri zapadnutí priečky prekmit cez cieľ (back easing)
      let ox = (ch.x - (q.logo ? cxLogo(q) : cx)) * k + dx;
      let oy = (ch.y - (q.logo ? cyLogo(q) : cy)) * k + dy;
      let oz = lp(ch.z, 0, e1);
      if (q.logo) oz += lp(0, q.zf, e2c);
      if (q.isBar && e2 > 1) oz += (e2 - 1) * 60;
      if (!q.logo) { ox = lp(ox, -cx * .6, e2c); oy = lp(oy, -cy * .6, e2c); }
      q.mesh.position.set(cx + ox, cy + oy, oz);
      q.mesh.rotation.set((ch.rx + Math.sin(ph * .7) * .35) * k, (ch.ry + Math.cos(ph * .6) * .4) * k, (ch.rz + Math.sin(ph * .5) * .25 * (1 + hero)) * k);
      const s = lp(ch.s, 1, e1) * (q.logo ? 1 : (1 - e2c) * (1 - e2c));
      q.mesh.scale.setScalar(Math.max(.0001, s));
      q.mesh.visible = s > .002;
    }
    // farby materiálu: svetlý smalt na tmavom pozadí, kráľovská modrá na svetlom
    const tc = sm((p - .66) / .14);
    enamel.color.lerpColors(C.light, C.blue, tc);
    enamel.envMapIntensity = lp(.75, .45, tc);
    steel.color.lerpColors(C.soft, C.blue, tc);
    // celok: pomalé otáčanie v chaose, natočenie pri skladaní (odlesk prebehne po mosadzi), myš
    const chaosK = 1 - eio((p - .3) / .16);
    const turn = -.42 * sm((p - .5) / .08) * (1 - eio((p - .62) / .24));
    G.rotation.y = Math.sin(t * .12) * .25 * chaosK + turn + mx * .14;
    G.rotation.x = Math.sin(t * .1) * .08 * chaosK + my * .07;
    sweep.intensity = 2.4 * Math.sin(Math.PI * cl((p - .76) / .16)) * 4000;
    sweep.position.set(lp(-160, 160, cl((p - .76) / .16)), 70, 120);
    axis.scale.x = Math.max(.001, eio((p - .36) / .12) * (1 - eio((p - .58) / .1)));
    axis.material.opacity = .6 * axis.scale.x;
    R.render(S, cam);

    // HTML vrstvy
    const bg = mixc(BG.royal, BG.deep, sm((p - .1) / .14));
    sec.style.backgroundColor = "rgb(" + bg.join(",") + ")";
    // svetlé pozadie sa odhalí v kruhu od stredu značky
    const wr = eio((p - .66) / .11);
    if (wr > 0) { const c0 = toScreen(0, 0, 0); wash.style.clipPath = "circle(" + (wr * Math.hypot(Wd, Hd)).toFixed(1) + "px at " + c0[0].toFixed(1) + "px " + c0[1].toFixed(1) + "px)"; }
    else wash.style.clipPath = "circle(0px at 50% 50%)";
    const step = p < .13 ? 0 : p < .42 ? 1 : p < .645 ? 2 : p < .735 ? -1 : 3;
    if (step !== lastStep) {
      panels.forEach((el, i) => el.classList.toggle("on", i === step));
      dots.forEach((el, i) => el.classList.toggle("on", i === step - 1));
      dotsBox.style.opacity = step <= 0 ? 0 : 1;
      dotsBox.style.color = step === 3 ? "#1b2f6e" : "#ffffff";
      if (step > 0) { const pa = panels[step]; dotsBox.style.transform = "translateY(" + Math.max(0, pa.offsetTop - 30) + "px)"; }
      lastStep = step;
    }
    cv.style.opacity = narrow && step === 0 ? .3 : 1;
    hint.style.opacity = 1 - sm(p / .04);
    // popis hlavnej príčiny
    const lb = eio((p - .42) / .05) * (1 - eio((p - .57) / .04));
    if (lb > .001) {
      const pt = barPiece.chartTop, sp = toScreen(pt[0], pt[1] + 5, 4);
      label.style.transform = "translate(" + (sp[0] - 8).toFixed(1) + "px," + (sp[1] - 34).toFixed(1) + "px)";
    }
    label.style.opacity = lb.toFixed(3);
    // nápis pod značkou
    const wo = sm((p - .8) / .08);
    if (wo > .001) {
      const sp = toScreen(0, -62, 0), fs = Math.max(13, ppu * 12.5);
      word.style.fontSize = fs.toFixed(1) + "px";
      word.style.transform = "translate(-50%,0) translate(" + sp[0].toFixed(1) + "px," + (sp[1] + (1 - wo) * 10).toFixed(1) + "px)";
    }
    word.style.opacity = wo.toFixed(3);
  }
  const cxLogo = (q) => q.A.reduce((s, v) => s + v[0] / 4, 0);
  const cyLogo = (q) => q.A.reduce((s, v) => s + v[1] / 4, 0);

  /* ---------- slučka ---------- */
  let running = false, raf = 0;
  const loop = (tm) => { draw(tm); raf = running ? requestAnimationFrame(loop) : 0; };
  const io = new IntersectionObserver((en) => { running = en[0].isIntersecting; if (running && !raf) raf = requestAnimationFrame(loop); });
  io.observe(sec);
  const ro = new ResizeObserver(() => { size(); draw(performance.now()); });
  ro.observe(stage);
  addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; tmx = e.clientX / innerWidth * 2 - 1; tmy = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  size(); draw(0);
  window.__hs = { draw, pieces };
}
