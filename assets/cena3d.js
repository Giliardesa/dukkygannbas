/* Cena 3D guiada pela rolagem — Limpa Vidros ALPHA X
   Garrafa PET azul com gatilho, espelho d'água, fita de líquido, capítulo "fórmula" (moléculas e partículas),
   névoa do spray e pétalas da marca. */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
// fundo: céu azul-gelo claro que escurece para azul-noite no capítulo da fórmula
const bg = document.createElement("canvas"); bg.width = 4; bg.height = 512;
const bgx = bg.getContext("2d");
const bgTex = new THREE.CanvasTexture(bg); bgTex.colorSpace = THREE.SRGBColorSpace; scene.background = bgTex;
const LIGHT = ["#f7fbff", "#e6f0fa", "#cfe0f1"], DARK = ["#0d1c36", "#081428", "#040b18"];
const mixHex = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map(s => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k)); return `rgb(${c})`; };
let lastDark = -1;
function paintBg(k) {
  if (Math.abs(k - lastDark) < 0.004) return; lastDark = k;
  const g = bgx.createLinearGradient(0, 0, 0, 512);
  [0, 0.5, 1].forEach((s, i) => g.addColorStop(s, mixHex(LIGHT[i], DARK[i], k)));
  bgx.fillStyle = g; bgx.fillRect(0, 0, 4, 512); bgTex.needsUpdate = true;
}
paintBg(0);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture;

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
camera.position.set(0, 0.3, 16);

const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 8, 7); scene.add(key);
const fill = new THREE.DirectionalLight(0xd6e8ff, 1.3); fill.position.set(-7, 2, 4); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 2.4); rim.position.set(-2, 5, -8); scene.add(rim);
const glow = new THREE.PointLight(0x4f8dff, 0, 14); glow.position.set(0, 0.5, 2.5); scene.add(glow);

/* ================= GARRAFA ALPHA X ================= */
// perfil medido da foto (raio, altura); raio 1 = 1 unidade
const PROFILE = [[0.02,0],[0.5,0],[0.8,0.06],[0.93,0.2],[0.98,0.45],[1.0,0.8],[0.985,1.08],[0.965,1.2],[0.965,3.72],[0.99,3.86],[1.0,4.0],[0.94,4.15],[0.995,4.3],[1.0,4.52],[0.93,4.78],[0.965,4.92],[0.95,5.1],[0.84,5.3],[0.62,5.5],[0.52,5.62],[0.5,5.66],[0.5,5.8]];
const curve = new THREE.CatmullRomCurve3(PROFILE.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "centripetal");
const cpts = curve.getPoints(220);
const pts = cpts.map(v => new THREE.Vector2(Math.max(0.001, v.x), v.y));
function lathe(points, segs = 128) {
  const g = new THREE.LatheGeometry(points, segs);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { // base petaloide (5 pés)
    v.fromBufferAttribute(p, i);
    if (v.y < 0.4) { const a = Math.atan2(v.z, v.x), k = 1 - 0.09 * (1 - v.y / 0.4) * (0.5 + 0.5 * Math.cos(a * 5)); p.setXYZ(i, v.x * k, v.y + (1 - k) * 0.25, v.z * k); }
  }
  g.computeVertexNormals(); return g;
}
const bottle = new THREE.Group();

const FILL = 5.32;
const liqPts = pts.filter(p => p.y <= FILL).map(p => new THREE.Vector2(p.x * 0.955, Math.max(0.05, p.y)));
liqPts.push(new THREE.Vector2(0.001, FILL));
const liquidMat = new THREE.MeshPhysicalMaterial({ color: 0x3f7bff, roughness: 0.04, metalness: 0, transmission: 1, thickness: 1.8, ior: 1.34,
  attenuationColor: new THREE.Color(0x0a3fe0), attenuationDistance: 0.55, specularIntensity: 1, envMapIntensity: 1.2,
  emissive: 0x1d4fd8, emissiveIntensity: 0 });
bottle.add(new THREE.Mesh(lathe(liqPts), liquidMat));

const shellMat = new THREE.MeshPhysicalMaterial({ color: 0xd9e8ff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16,
  clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });
const shell = new THREE.Mesh(lathe(pts), shellMat); shell.renderOrder = 2; bottle.add(shell);

// espuma na linha do líquido
const foamMat = new THREE.MeshPhysicalMaterial({ color: 0xcfe0ff, roughness: 0.05, transmission: 0.9, thickness: 0.05, ior: 1.3 });
const foamGeo = new THREE.SphereGeometry(1, 12, 12);
const foamR = cpts.find(v => v.y >= FILL).x * 0.93;
for (let i = 0; i < 70; i++) {
  const a = (i / 70) * Math.PI * 2 + Math.random() * 0.05, s = 0.035 + Math.random() * 0.03;
  const m = new THREE.Mesh(foamGeo, foamMat); m.scale.setScalar(s);
  m.position.set(Math.cos(a) * (foamR - 0.03), FILL - 0.02 + Math.random() * 0.03, Math.sin(a) * (foamR - 0.03)); bottle.add(m);
}

// rótulo envolvente: arte na frente (154°) + fundo branco no resto
const labelTex = new THREE.TextureLoader().load(canvas.dataset.rotulo || "assets/rotulo-alpha-x.jpg");
labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
const ARC = THREE.MathUtils.degToRad(154), LY0 = 1.22, LY1 = 3.7, LR = 0.975;
// CylinderGeometry: theta=0 aponta para +z; centramos o arco em +z (frente)
const lblGeo = new THREE.CylinderGeometry(LR, LR, LY1 - LY0, 128, 1, true, -ARC / 2, ARC);
const label = new THREE.Mesh(lblGeo, new THREE.MeshPhysicalMaterial({ map: labelTex, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.1, toneMapped: false }));
label.position.y = (LY0 + LY1) / 2; bottle.add(label);
const back = new THREE.Mesh(new THREE.CylinderGeometry(LR - 0.002, LR - 0.002, LY1 - LY0, 96, 1, true, ARC / 2, Math.PI * 2 - ARC),
  new THREE.MeshPhysicalMaterial({ color: 0xf4f6f8, roughness: 0.35, clearcoat: 0.5 }));
back.position.y = label.position.y; bottle.add(back);

// tampa rosqueada
const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 });
const capGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.42, 140, 3);
{ const p = capGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (Math.hypot(v.x, v.z) > 0.58) { const a = Math.atan2(v.z, v.x), k = Math.sin(a * 48) > 0 ? 1.03 : 1; p.setXYZ(i, v.x * k, v.y, v.z * k); } }
  capGeo.computeVertexNormals(); }
const cap = new THREE.Mesh(capGeo, white); cap.position.y = 5.95; bottle.add(cap);
const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.12, 64), white); collar.position.y = 6.2; bottle.add(collar);

// gatilho (perfil lateral extrudado como na foto: bico à esquerda, gatilho à direita)
const sprayer = new THREE.Group(); sprayer.position.y = 6.25; bottle.add(sprayer);
const post = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.75, 0.6, 4, 0.12), white); post.position.y = 0.36; sprayer.add(post);
const sh = new THREE.Shape();
sh.moveTo(-1.45, 0.66); sh.lineTo(-1.45, 0.92); sh.quadraticCurveTo(-1.42, 1.02, -1.2, 1.03);
sh.lineTo(0.55, 1.12); sh.quadraticCurveTo(0.95, 1.13, 0.98, 0.9); sh.lineTo(0.96, 0.62);
sh.quadraticCurveTo(0.9, 0.5, 0.6, 0.5); sh.lineTo(-0.95, 0.6); sh.quadraticCurveTo(-1.3, 0.6, -1.45, 0.66);
const shroudGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 5, curveSegments: 24 });
shroudGeo.translate(0, 0, -0.28); sprayer.add(new THREE.Mesh(shroudGeo, white));
const nozzle = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.3, 0.42, 3, 0.05), white); nozzle.position.set(-1.5, 0.8, 0); sprayer.add(nozzle);
const tg = new THREE.Shape();
tg.moveTo(0.1, 0.55); tg.quadraticCurveTo(0.55, 0.45, 0.7, 0.0); tg.quadraticCurveTo(0.85, -0.55, 1.05, -0.95);
tg.quadraticCurveTo(0.95, -1.05, 0.85, -0.95); tg.quadraticCurveTo(0.6, -0.5, 0.45, 0.0); tg.quadraticCurveTo(0.35, 0.3, 0.05, 0.38); tg.lineTo(0.1, 0.55);
const triggerGeo = new THREE.ExtrudeGeometry(tg, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4, curveSegments: 24 });
triggerGeo.translate(-0.3, 0, -0.18);
const trigger = new THREE.Mesh(triggerGeo, white); trigger.position.set(0.3, 0.5, 0); triggerGeo.translate(0, -0.5, 0); sprayer.add(trigger);
const nozzleTip = new THREE.Object3D(); nozzleTip.position.set(-1.62, 0.8, 0); sprayer.add(nozzleTip);

bottle.position.y = -3.6; // altura total ≈ 7.4, centrada
const hero = new THREE.Group(); hero.add(bottle); scene.add(hero);

/* ================= FITA DE LÍQUIDO ================= */
function ribbonGeometry({ turns = 1.5, r0 = 1.9, r1 = 2.2, y0 = -2.6, y1 = 2.4, width = 0.5, twist = 2.2, segs = 420, phase = 0 }) {
  const pos = [], uv = [], idx = [];
  const up = new THREE.Vector3(), tan = new THREE.Vector3(), c = new THREE.Vector3(), cn = new THREE.Vector3();
  const at = (t, o) => { const a = t * turns * Math.PI * 2 + phase, r = THREE.MathUtils.lerp(r0, r1, t) + Math.sin(t * Math.PI * 3) * 0.2;
    return o.set(Math.cos(a) * r, THREE.MathUtils.lerp(y0, y1, t) + Math.sin(t * 9) * 0.12, Math.sin(a) * r); };
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; at(t, c); at(Math.min(1, t + 1 / segs), cn); if (i < segs) tan.subVectors(cn, c).normalize();
    up.set(0, 1, 0).applyAxisAngle(tan, Math.sin(t * Math.PI * twist) * 0.9);
    const w = width * Math.pow(Math.sin(Math.PI * t), 0.6);
    pos.push(c.x - up.x * w / 2, c.y - up.y * w / 2, c.z - up.z * w / 2, c.x + up.x * w / 2, c.y + up.y * w / 2, c.z + up.z * w / 2);
    uv.push(t, 0, t, 1); if (i < segs) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); g.userData.total = idx.length; return g;
}
const ribbonMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.5, ior: 1.33,
  attenuationColor: new THREE.Color(0x8fb8ff), attenuationDistance: 1.4, side: THREE.DoubleSide, specularIntensity: 1, envMapIntensity: 1.5 });
const ribbon = new THREE.Mesh(ribbonGeometry({}), ribbonMat);
const ribbon2 = new THREE.Mesh(ribbonGeometry({ turns: 1.1, r0: 2.3, r1: 1.8, y0: 1.8, y1: -2.2, width: 0.32, twist: 3, phase: 2.2 }), ribbonMat);
const ribbons = new THREE.Group(); ribbons.add(ribbon, ribbon2); hero.add(ribbons);
const reveal = (m, k) => m.geometry.setDrawRange(0, Math.floor(m.geometry.userData.total * THREE.MathUtils.clamp(k, 0, 1) / 6) * 6);

/* ================= FÓRMULA: moléculas de vidro, bolhas e partículas brilhantes ================= */
const glassBall = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.6, ior: 1.45,
  attenuationColor: new THREE.Color(0xb8d6ff), attenuationDistance: 2, specularIntensity: 1, envMapIntensity: 2, iridescence: 0.3,
  emissive: 0x2c5cc0, emissiveIntensity: 0.28 });
const blueBall = new THREE.MeshPhysicalMaterial({ color: 0x3f7bff, roughness: 0.05, transmission: 0.85, thickness: 0.6, ior: 1.45,
  attenuationColor: new THREE.Color(0x0a3fe0), attenuationDistance: 0.5, emissive: 0x0b2a80, emissiveIntensity: 0.4 });
const stickMat = new THREE.MeshPhysicalMaterial({ color: 0xe8f0ff, roughness: 0.1, metalness: 0.3, clearcoat: 1, emissive: 0x16306e, emissiveIntensity: 0.3 });
const sphere = new THREE.SphereGeometry(1, 40, 40), cyl = new THREE.CylinderGeometry(1, 1, 1, 16);
function molecule(seed) {
  const g = new THREE.Group(), atoms = [new THREE.Vector3()];
  let s = seed * 9301; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280) * 2 - 1;
  for (let i = 1; i < 7; i++) {
    const from = atoms[Math.floor(((rnd() + 1) / 2) * atoms.length)];
    const p = from.clone().add(new THREE.Vector3(rnd(), rnd(), rnd()).normalize().multiplyScalar(0.8)); atoms.push(p);
    const st = new THREE.Mesh(cyl, stickMat), d = p.distanceTo(from);
    st.scale.set(0.035, d, 0.035); st.position.copy(p).add(from).multiplyScalar(0.5);
    st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(p).normalize()); g.add(st);
  }
  atoms.forEach((p, i) => { const m = new THREE.Mesh(sphere, i % 3 === 0 ? blueBall : glassBall); m.scale.setScalar(i === 0 ? 0.28 : 0.15 + (i % 2) * 0.06); m.position.copy(p); g.add(m); });
  return g;
}
const formula = new THREE.Group(); hero.add(formula);
const mols = [[-2.7, 1.7, 0.6], [2.6, 0.5, -0.3], [-2.2, -1.9, 0.9], [2.3, 2.7, -1.2], [2.4, -2.3, 0.4]].map((p, i) => {
  const m = molecule(i + 3); m.position.set(...p); m.userData.base = new THREE.Vector3(...p); formula.add(m); return m; });
const bigBubbles = [];
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(sphere, glassBall), s = 0.12 + Math.random() * 0.45; m.scale.setScalar(s);
  m.userData = { a: Math.random() * 6.28, r: 2.4 + Math.random() * 2.6, y: (Math.random() - 0.5) * 7, sp: 0.1 + Math.random() * 0.2, s };
  formula.add(m); bigBubbles.push(m);
}
// partículas brilhantes (como o pó dourado da referência, aqui em azul)
const SPK = 700, spkPos = new Float32Array(SPK * 3), spkSeed = new Float32Array(SPK * 4);
for (let i = 0; i < SPK; i++) { spkSeed.set([Math.random() * 6.28, 1.2 + Math.random() * 4.2, (Math.random() - 0.5) * 8, 0.05 + Math.random() * 0.3], i * 4); }
const spkGeo = new THREE.BufferGeometry(); spkGeo.setAttribute("position", new THREE.BufferAttribute(spkPos, 3));
const spark = document.createElement("canvas"); spark.width = spark.height = 64;
{ const g = spark.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(140,190,255,.9)"); r.addColorStop(1, "rgba(60,120,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
const spkMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(spark), size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
const sparkles = new THREE.Points(spkGeo, spkMat); sparkles.frustumCulled = false; formula.add(sparkles);

/* ================= NÉVOA DO SPRAY ================= */
const MIST = 1200;
const mistGeo = new THREE.BufferGeometry();
const mPos = new Float32Array(MIST * 3).fill(-999), mVel = new Float32Array(MIST * 3), mLife = new Float32Array(MIST).fill(-1);
mistGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
const dot = document.createElement("canvas"); dot.width = dot.height = 64;
{ const g = dot.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(40,110,240,1)"); r.addColorStop(0.4, "rgba(90,150,250,.55)"); r.addColorStop(1, "rgba(160,200,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
const mistMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 0.12, transparent: true, depthWrite: false, opacity: 0.95 });
const mist = new THREE.Points(mistGeo, mistMat); mist.frustumCulled = false; scene.add(mist);
let sprayT = -1, nextSpray = 0.8, head = 0;
const tipW = new THREE.Vector3(), dirW = new THREE.Vector3(), q = new THREE.Quaternion();
function emit(n) {
  nozzleTip.getWorldPosition(tipW); sprayer.getWorldQuaternion(q);
  for (let k = 0; k < n; k++) {
    const i = head; head = (head + 1) % MIST;
    dirW.set(-1, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5).normalize().applyQuaternion(q);
    const sp = 3 + Math.random() * 4;
    mPos.set([tipW.x, tipW.y, tipW.z], i * 3); mVel.set([dirW.x * sp, dirW.y * sp, dirW.z * sp], i * 3); mLife[i] = 0;
  }
}

/* ================= ESPELHO D'ÁGUA ================= */
const BOTTOM = bottle.position.y;
const mirror = bottle.clone(true); mirror.scale.y = -1; mirror.position.y = 2 * BOTTOM - bottle.position.y; hero.add(mirror);
const wc = document.createElement("canvas"); wc.width = wc.height = 512;
{ const g = wc.getContext("2d"), r = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  r.addColorStop(0, "rgba(236,244,252,.35)"); r.addColorStop(0.5, "rgba(222,235,248,.6)"); r.addColorStop(1, "rgba(207,224,241,0)");
  g.fillStyle = r; g.fillRect(0, 0, 512, 512); }
const waterMat = new THREE.MeshPhysicalMaterial({ map: new THREE.CanvasTexture(wc), transparent: true, roughness: 0.05, clearcoat: 1, depthWrite: false });
const water = new THREE.Mesh(new THREE.CircleGeometry(10, 96), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = BOTTOM + 0.01; hero.add(water);
const ripples = [];
for (let i = 0; i < 5; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 160), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = BOTTOM + 0.02; m.userData.off = i / 5; hero.add(m); ripples.push(m);
}
const shc = document.createElement("canvas"); shc.width = shc.height = 256;
{ const g = shc.getContext("2d"), grd = g.createRadialGradient(128, 128, 0, 128, 128, 128); grd.addColorStop(0, "rgba(10,50,140,.32)"); grd.addColorStop(1, "rgba(10,50,140,0)"); g.fillStyle = grd; g.fillRect(0, 0, 256, 256); }
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shc), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = BOTTOM + 0.015; hero.add(shadow);

/* ================= PÉTALAS DA MARCA ================= */
const ps = new THREE.Shape();
ps.moveTo(0, 0); ps.bezierCurveTo(0.42, 0.3, 0.42, 1.0, 0, 1.45); ps.bezierCurveTo(-0.42, 1.0, -0.42, 0.3, 0, 0);
const petalGeo = new THREE.ExtrudeGeometry(ps, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 24 });
petalGeo.center();
{ const p = petalGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 * 0.35); petalGeo.computeVertexNormals(); }
const petalBlue = new THREE.MeshPhysicalMaterial({ color: 0x5fa9ea, roughness: 0.35, sheen: 0.8, sheenColor: new THREE.Color(0xd8eeff), clearcoat: 0.6, side: THREE.DoubleSide });
const petalGreen = new THREE.MeshPhysicalMaterial({ color: 0x9fcb4b, roughness: 0.35, sheen: 0.8, sheenColor: new THREE.Color(0xf0ffd0), clearcoat: 0.6, side: THREE.DoubleSide });
const petals = [];
for (let i = 0; i < 22; i++) {
  const m = new THREE.Mesh(petalGeo, i % 2 ? petalBlue : petalGreen);
  m.userData = { x: 0, y: 0, z: -5 + Math.random() * 6, s: 0.2 + Math.random() * 0.25, f: 0.6 + Math.random() * 0.9, ph: Math.random() * 6.28, vy: 0.4 + Math.random() * 0.45, sway: 0.4 + Math.random() * 0.8 };
  m.scale.setScalar(m.userData.s); scene.add(m); petals.push(m);
}

/* ================= LAYOUT, CAPÍTULOS E ROLAGEM ================= */
let visW = 10, visH = 6, mobile = false;
function resize() {
  const w = innerWidth, h = innerHeight; mobile = w < 900;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z; visW = visH * camera.aspect;
}
addEventListener("resize", resize); resize();
petals.forEach(p => { p.userData.x = (Math.random() - 0.5) * visW * 1.1; p.userData.y = (Math.random() - 0.5) * visH * 1.2; });

// por capítulo (data-cena no HTML): posição em fração da tela, escala, rotações e efeitos ligados
const K = {
  topo:    { x: 0.2,  y: -0.05, s: 0.93,  ry: -0.3, rz: 0.0,   rx: 0.0,  rib: 0.75, sci: 0, water: 1, spray: 0 },
  formula: { x: 0.2,  y: -0.03, s: 0.9,  ry: 0.5,  rz: -0.22, rx: 0.1,  rib: 0.0,  sci: 1, water: 0, spray: 0 },
  spray:   { x: 0.2,  y: -0.02, s: 0.95, ry: 0.0,  rz: 0.0,   rx: 0.05, rib: 0.0,  sci: 0, water: 0, spray: 1 },
  ritual:  { x: 0.2,  y: -0.03, s: 0.95, ry: 6.0,  rz: 0.0,   rx: 0.0,  rib: 1.0,  sci: 0, water: 1, spray: 0 },
};
const KM = { topo: { x: 0, y: -0.27, s: 0.58 }, formula: { x: 0, y: -0.24, s: 0.55 }, spray: { x: 0.12, y: -0.2, s: 0.58 }, ritual: { x: 0, y: -0.2, s: 0.6 } };
const chapters = [...document.querySelectorAll("[data-cena]")];
const lerp = THREE.MathUtils.lerp, ease = t => t * t * (3 - 2 * t);
const state = { ...K.topo };
function target() {
  const mid = scrollY + innerHeight * 0.5;
  const P = chapters.map(el => ({ k: el.dataset.cena, c: el.offsetTop + el.offsetHeight * 0.5 }));
  let a = P[0], b = P[0], t = 0;
  if (mid >= P[P.length - 1].c) a = b = P[P.length - 1];
  else if (mid > P[0].c) for (let i = 0; i < P.length - 1; i++) if (mid >= P[i].c && mid <= P[i + 1].c) { a = P[i]; b = P[i + 1]; t = ease((mid - a.c) / (b.c - a.c)); break; }
  const A = { ...K[a.k], ...(mobile ? KM[a.k] : {}) }, B = { ...K[b.k], ...(mobile ? KM[b.k] : {}) }, out = {};
  for (const k in A) out[k] = lerp(A[k], B[k], t);
  return out;
}

let dragging = false, lastX = 0, spin = 0, userRot = 0, idle = 0;
const mouse = { x: 0, y: 0 };
addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || e.target.closest("a,button,input,textarea,summary,.collection,nav")) return; dragging = true; lastX = e.clientX; });
addEventListener("pointerup", () => dragging = false);
addEventListener("pointermove", e => {
  mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5;
  if (dragging) { const dx = e.clientX - lastX; lastX = e.clientX; spin = dx * 0.006; userRot += spin; }
});

let active = true; const vis = new Set();
chapters.forEach(el => new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); active = vis.size > 0; canvas.classList.toggle("off", !active); }, { rootMargin: "10% 0px" }).observe(el));

const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (!active) return;
  const T = target(), kk = 1 - Math.exp(-dt * 4.5);
  for (const k in T) state[k] += (T[k] - state[k]) * kk;

  const sc = state.s * Math.min(1.05, visH / 9.2) * (mobile ? Math.max(0.8, visW / 5.5) : 1);
  hero.position.set(state.x * visW, state.y * visH + Math.sin(t) * 0.05 * (1 - state.water), 0);
  hero.scale.setScalar(sc);
  if (!dragging) { spin *= 0.93; userRot += spin; idle += dt; } else idle = 0;
  if (idle > 2) userRot += (Math.round(userRot / (Math.PI * 2)) * Math.PI * 2 - userRot) * 0.02;
  bottle.rotation.set(state.rx + mouse.y * 0.06, state.ry + userRot + Math.sin(t * 0.45) * 0.14 + mouse.x * 0.25, state.rz);
  mirror.rotation.set(-bottle.rotation.x, bottle.rotation.y, -bottle.rotation.z);

  // fundo / fórmula
  const d = state.sci; paintBg(d);
  document.documentElement.style.setProperty("--dark", d.toFixed(3));
  glow.intensity = d * 40;
  liquidMat.emissiveIntensity = d * 0.55;
  ribbons.visible = state.rib > 0.01; ribbons.rotation.y = t * 0.18;
  reveal(ribbon, state.rib * 1.05); reveal(ribbon2, state.rib * 1.25 - 0.25);
  formula.visible = d > 0.01;
  mols.forEach((m, i) => { m.scale.setScalar(d); m.position.copy(m.userData.base).multiplyScalar(0.55 + 0.45 * d); m.position.y += Math.sin(t * 0.8 + i) * 0.15; m.rotation.set(t * 0.2 + i, t * 0.3 + i * 2, 0); });
  bigBubbles.forEach(b => { const u = b.userData; u.a += u.sp * dt * 0.4; u.y += u.sp * dt * 0.6; if (u.y > 4.5) u.y = -4.5; b.position.set(Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r * 0.6); b.scale.setScalar(u.s * d); });
  for (let i = 0; i < SPK; i++) { const [a0, r, y, sp] = spkSeed.subarray(i * 4, i * 4 + 4), a = a0 + t * sp; spkPos.set([Math.cos(a) * r, y + Math.sin(t * 0.6 + a0) * 0.25, Math.sin(a) * r * 0.7], i * 3); }
  spkGeo.attributes.position.needsUpdate = true; spkMat.opacity = d; spkMat.size = 0.1 + 0.05 * Math.sin(t * 3);

  // água
  const w = state.water;
  water.visible = mirror.visible = w > 0.02; waterMat.opacity = w; shadow.material.opacity = (1 - w) * (1 - d);
  ripples.forEach(r => { const k = (t * 0.22 + r.userData.off) % 1; r.scale.setScalar(1.3 + k * 6); r.material.opacity = (1 - k) * 0.75 * w; r.visible = w > 0.02; });

  // spray: o gatilho é puxado e a névoa sai do bico
  if (state.spray > 0.6) { nextSpray -= dt; if (nextSpray <= 0) { sprayT = 0; nextSpray = 2.4; } }
  if (sprayT >= 0) { sprayT += dt; const pull = sprayT < 0.12 ? sprayT / 0.12 : Math.max(0, 1 - (sprayT - 0.12) / 0.25); trigger.rotation.z = -pull * 0.25; if (sprayT < 0.32) emit(45); if (sprayT > 0.5) sprayT = -1; }
  for (let i = 0; i < MIST; i++) {
    if (mLife[i] < 0) { mPos[i * 3 + 1] = -999; continue; }
    mLife[i] += dt; const dr = Math.exp(-dt * 2.4);
    mVel[i * 3] *= dr; mVel[i * 3 + 1] = mVel[i * 3 + 1] * dr - dt * 0.35; mVel[i * 3 + 2] *= dr;
    mPos[i * 3] += mVel[i * 3] * dt; mPos[i * 3 + 1] += mVel[i * 3 + 1] * dt; mPos[i * 3 + 2] += mVel[i * 3 + 2] * dt;
    if (mLife[i] > 2.2) mLife[i] = -1;
  }
  mistGeo.attributes.position.needsUpdate = true; mistMat.size = 0.16 * sc + 0.05;

  petals.forEach(p => {
    const u = p.userData; u.y -= u.vy * dt; u.x += Math.sin(t * u.f + u.ph) * u.sway * dt;
    if (u.y < -visH * 0.65) { u.y = visH * 0.65; u.x = (Math.random() - 0.5) * visW * 1.1; }
    p.position.set(u.x, u.y, u.z); p.rotation.set(Math.sin(t * u.f + u.ph) * 0.9, t * u.f * 0.6 + u.ph, Math.cos(t * u.f * 0.8 + u.ph) * 0.7);
    p.visible = d < 0.5;
  });

  camera.position.x += (mouse.x * 0.6 - camera.position.x) * 0.04;
  camera.position.y += (0.3 - mouse.y * 0.35 - camera.position.y) * 0.04;
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
}
tick();
