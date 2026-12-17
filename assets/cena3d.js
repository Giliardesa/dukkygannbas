/* Cena 3D guiada pela rolagem: galão Lavanda Blue, fitas de líquido, bolhas, pétalas da marca e espelho d'água */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
// fundo claro em degradê (opaco: permite que o vidro/plástico translúcido refrate o fundo)
const bg = document.createElement("canvas"); bg.width = 4; bg.height = 512;
const bgx = bg.getContext("2d"), bgg = bgx.createLinearGradient(0, 0, 0, 512);
bgg.addColorStop(0, "#ffffff"); bgg.addColorStop(0.55, "#f1f3fb"); bgg.addColorStop(1, "#e3e8f6");
bgx.fillStyle = bgg; bgx.fillRect(0, 0, 4, 512);
const bgTex = new THREE.CanvasTexture(bg); bgTex.colorSpace = THREE.SRGBColorSpace;
scene.background = bgTex;
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 0.9;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0.2, 13);

const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(5, 7, 6); scene.add(key);
const fill = new THREE.DirectionalLight(0xdcd8ff, 1.2); fill.position.set(-6, 1, 4); scene.add(fill);
const back = new THREE.DirectionalLight(0xffffff, 2.0); back.position.set(0, 4, -8); scene.add(back);

/* ================= GALÃO ================= */
const W = 2.6, H = 3.0, D = 1.7;
const plastic = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, roughness: 0.36, metalness: 0, transmission: 0.62, thickness: 1.6, ior: 1.46,
  attenuationColor: new THREE.Color(0xf4f2ff), attenuationDistance: 3,
  clearcoat: 0.5, clearcoatRoughness: 0.25, specularIntensity: 1
});
const galao = new THREE.Group();
galao.add(new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 8, 0.32), plastic));
const shoulder = new THREE.Mesh(new RoundedBoxGeometry(W * 0.94, 0.5, D * 0.9, 6, 0.24), plastic);
shoulder.position.y = H / 2 - 0.02; galao.add(shoulder);

function rr(s, x, y, w, h, r) {
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
}
const hs = new THREE.Shape(); rr(hs, -1.22, 1.2, 1.62, 1.18, 0.5);
const hole = new THREE.Path(); rr(hole, -0.92, 1.62, 1.02, 0.46, 0.22); hs.holes.push(hole);
const handleGeo = new THREE.ExtrudeGeometry(hs, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 6, curveSegments: 32 });
handleGeo.translate(0, 0, -0.55);
galao.add(new THREE.Mesh(handleGeo, plastic));

// líquido azul-lavanda dentro do galão (visto através do plástico translúcido)
const liquidMat = new THREE.MeshPhysicalMaterial({ color: 0x8a66c6, roughness: 0.12, metalness: 0, clearcoat: 1, sheen: 0.3, sheenColor: new THREE.Color(0xd9c8ff) });
const fillH = H * 0.78;
const liquid = new THREE.Mesh(new RoundedBoxGeometry(W - 0.2, fillH, D - 0.2, 6, 0.24), liquidMat);
liquid.position.y = -H / 2 + 0.1 + fillH / 2; galao.add(liquid);

// bocal + tampa com ranhuras
const capMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, clearcoat: 0.3 });
const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.4, 48), plastic);
neck.position.set(0.72, H / 2 + 0.28, 0.28); galao.add(neck);
const capGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.46, 120, 4);
{ const p = capGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (Math.hypot(v.x, v.z) > 0.42) { const a = Math.atan2(v.z, v.x), k = Math.sin(a * 40) > 0 ? 1.035 : 1; p.setXYZ(i, v.x * k, v.y, v.z * k); } }
  capGeo.computeVertexNormals(); }
const cap = new THREE.Mesh(capGeo, capMat); cap.position.set(0.72, H / 2 + 0.68, 0.28); galao.add(cap);
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 12, 64), capMat);
ring.rotation.x = Math.PI / 2; ring.position.set(0.72, H / 2 + 0.45, 0.28); galao.add(ring);

// rótulo
const labelTex = new THREE.TextureLoader().load(canvas.dataset.rotulo || "assets/rotulo-lavanda-blue.jpg");
labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
const LW = 2.12, LH = LW * 1.25;
const labelMat = new THREE.MeshPhysicalMaterial({ map: labelTex, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false });
const label = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), labelMat);
label.position.set(0, -0.12, D / 2 + 0.006); galao.add(label);
// verso do rótulo (parte de trás)
const labelBack = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH * 0.6), new THREE.MeshPhysicalMaterial({ color: 0xa98fcb, roughness: 0.4, clearcoat: 0.5 }));
labelBack.position.set(0, -0.4, -D / 2 - 0.006); labelBack.rotation.y = Math.PI; galao.add(labelBack);

galao.position.y = -0.25;
const hero = new THREE.Group(); hero.add(galao); scene.add(hero);

/* ================= FITAS DE LÍQUIDO ================= */
function ribbonGeometry({ turns = 1.6, r0 = 2.2, r1 = 2.6, y0 = -2.2, y1 = 2.4, width = 0.55, twist = 2.2, segs = 420, phase = 0 }) {
  const pos = [], nor = [], uv = [], idx = [];
  const tmp = new THREE.Vector3(), up = new THREE.Vector3(), tan = new THREE.Vector3(), c = new THREE.Vector3(), cn = new THREE.Vector3();
  const centerAt = (t, out) => {
    const a = t * turns * Math.PI * 2 + phase, r = THREE.MathUtils.lerp(r0, r1, t) + Math.sin(t * Math.PI * 3) * 0.25;
    return out.set(Math.cos(a) * r, THREE.MathUtils.lerp(y0, y1, t) + Math.sin(t * 9) * 0.15, Math.sin(a) * r);
  };
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    centerAt(t, c); centerAt(Math.min(1, t + 1 / segs), cn);
    tan.subVectors(cn, c).normalize(); if (i === segs) tan.copy(tmp);
    tmp.copy(tan);
    up.set(0, 1, 0).applyAxisAngle(tan, Math.sin(t * Math.PI * twist) * 0.9);
    const w = width * Math.pow(Math.sin(Math.PI * t), 0.6);
    pos.push(c.x - up.x * w / 2, c.y - up.y * w / 2, c.z - up.z * w / 2, c.x + up.x * w / 2, c.y + up.y * w / 2, c.z + up.z * w / 2);
    uv.push(t, 0, t, 1);
    if (i < segs) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  g.userData.total = idx.length;
  return g;
}
const ribbonMatA = new THREE.MeshPhysicalMaterial({ color: 0xdcd0f5, roughness: 0.04, transmission: 1, thickness: 0.6, ior: 1.33,
  attenuationColor: new THREE.Color(0xa88ad8), attenuationDistance: 2.2, iridescence: 0.5, side: THREE.DoubleSide, specularIntensity: 1 });
const ribbonMatB = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transmission: 1, thickness: 0.4, ior: 1.33,
  attenuationColor: new THREE.Color(0xbfe0ff), attenuationDistance: 1.5, side: THREE.DoubleSide, specularIntensity: 1 });
const ribbons = new THREE.Group();
const ribA = new THREE.Mesh(ribbonGeometry({}), ribbonMatA);
const ribB = new THREE.Mesh(ribbonGeometry({ turns: 1.25, r0: 2.6, r1: 2.0, y0: 2.0, y1: -2.0, width: 0.38, twist: 3, phase: 2.4 }), ribbonMatB);
ribbons.add(ribA, ribB); hero.add(ribbons);
const setReveal = (m, k) => m.geometry.setDrawRange(0, Math.floor(m.geometry.userData.total * k / 6) * 6);

/* ================= BOLHAS / GOTAS ================= */
const dropMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 1, thickness: 0.3, ior: 1.33, specularIntensity: 1, envMapIntensity: 1.5 });
const drops = [], dGeo = new THREE.SphereGeometry(1, 32, 32);
for (let i = 0; i < 26; i++) {
  const m = new THREE.Mesh(dGeo, dropMat), s = 0.04 + Math.pow(Math.random(), 2) * 0.22;
  m.scale.setScalar(s);
  const a = Math.random() * Math.PI * 2, r = 1.9 + Math.random() * 2.2;
  m.userData = { a, r, y: (Math.random() - 0.5) * 6, sp: 0.1 + Math.random() * 0.25 };
  hero.add(m); drops.push(m);
}

/* ================= ESPELHO D'ÁGUA (capítulo Experiência) ================= */
const mirror = galao.clone(true); // reflexo (compartilha geometrias e materiais)
const waterY = galao.position.y - H / 2 - 0.02;
mirror.scale.y = -1; mirror.position.y = 2 * waterY - galao.position.y;
const reflection = new THREE.Group(); reflection.add(mirror); hero.add(reflection);
const wc = document.createElement("canvas"); wc.width = wc.height = 512;
{ const g = wc.getContext("2d"), r = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  r.addColorStop(0, "rgba(255,255,255,.30)"); r.addColorStop(0.5, "rgba(244,245,252,.55)"); r.addColorStop(1, "rgba(236,239,249,0)");
  g.fillStyle = r; g.fillRect(0, 0, 512, 512); }
const waterMat = new THREE.MeshPhysicalMaterial({ map: new THREE.CanvasTexture(wc), transparent: true, roughness: 0.08, clearcoat: 1, depthWrite: false });
const water = new THREE.Mesh(new THREE.CircleGeometry(9, 96), waterMat);
water.rotation.x = -Math.PI / 2; water.position.y = waterY; hero.add(water);
const ripples = [];
for (let i = 0; i < 4; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 128), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = waterY + 0.01; m.userData.off = i / 4; hero.add(m); ripples.push(m);
}
// sombra de contato (quando não há água)
const sc = document.createElement("canvas"); sc.width = sc.height = 256;
{ const g = sc.getContext("2d"), grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(60,55,140,.30)"); grd.addColorStop(1, "rgba(60,55,140,0)"); g.fillStyle = grd; g.fillRect(0, 0, 256, 256); }
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = waterY + 0.02; hero.add(shadow);

/* ================= PÉTALAS CAINDO (folhinhas do logo) ================= */
const ps = new THREE.Shape();
ps.moveTo(0, 0); ps.bezierCurveTo(0.42, 0.3, 0.42, 1.0, 0, 1.45); ps.bezierCurveTo(-0.42, 1.0, -0.42, 0.3, 0, 0);
const petalGeo = new THREE.ExtrudeGeometry(ps, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 24 });
petalGeo.center();
// leve curvatura da pétala
{ const p = petalGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.pow(p.getX(i), 2) * 0.35); petalGeo.computeVertexNormals(); }
const petalBlue = new THREE.MeshPhysicalMaterial({ color: 0x5fa9ea, roughness: 0.35, sheen: 0.8, sheenColor: new THREE.Color(0xd8eeff), clearcoat: 0.6, transmission: 0.15, thickness: 0.1, side: THREE.DoubleSide });
const petalGreen = new THREE.MeshPhysicalMaterial({ color: 0x9fcb4b, roughness: 0.35, sheen: 0.8, sheenColor: new THREE.Color(0xf0ffd0), clearcoat: 0.6, transmission: 0.15, thickness: 0.1, side: THREE.DoubleSide });
const petals = [];
for (let i = 0; i < 30; i++) {
  const m = new THREE.Mesh(petalGeo, i % 2 ? petalBlue : petalGreen);
  m.userData = { x: 0, y: 0, z: -4 + Math.random() * 6, s: 0.16 + Math.random() * 0.22, f: 0.6 + Math.random() * 0.9, ph: Math.random() * 6.28, vy: 0.35 + Math.random() * 0.45, sway: 0.4 + Math.random() * 0.8 };
  m.scale.setScalar(m.userData.s); scene.add(m); petals.push(m);
}

/* ================= LAYOUT E ROLAGEM ================= */
let visW = 10, visH = 6, mobile = false;
function resize() {
  const w = innerWidth, h = innerHeight; mobile = w < 900;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z; visW = visH * camera.aspect;
}
addEventListener("resize", resize); resize();
petals.forEach(p => { p.userData.x = (Math.random() - 0.5) * visW * 1.1; p.userData.y = (Math.random() - 0.5) * visH * 1.2; });

// keyframes por capítulo: x/y em fração da tela, rotações, fitas, água
const K = {
  topo:        { x: 0.21, y: -0.02, s: 1.0, ry: -0.35, rz: 0.0,  rx: 0.05, rib: 0.0, ribRot: 0,   water: 0, drops: 0.4 },
  origem:      { x: 0.20, y: 0.0,   s: 1.0, ry: 0.7,   rz: -0.38, rx: 0.1, rib: 0.75, ribRot: 0.6, water: 0, drops: 0.8 },
  pureza:      { x: 0.17, y: 0.0,   s: 1.05, ry: 2.3,  rz: 0.1,  rx: -0.05, rib: 1.0, ribRot: 1.6, water: 0, drops: 1 },
  experiencia: { x: 0.2,  y: -0.06, s: 0.92, ry: 6.0,  rz: 0.0,  rx: 0.12, rib: 0.55, ribRot: 3.2, water: 1, drops: 0.3 },
};
const KM = { // celular: produto centralizado abaixo do texto
  topo:        { x: 0, y: -0.2, s: 0.62 }, origem: { x: 0.05, y: -0.2, s: 0.6 }, pureza: { x: 0, y: -0.2, s: 0.62 }, experiencia: { x: 0, y: -0.2, s: 0.58 }
};
const chapters = [...document.querySelectorAll("[data-cena]")];
const lerp = THREE.MathUtils.lerp, ease = t => t * t * (3 - 2 * t);
const state = { ...K.topo };
function target() {
  const mid = scrollY + innerHeight * 0.5;
  const pts = chapters.map(el => ({ k: el.dataset.cena, c: el.offsetTop + el.offsetHeight * 0.5 }));
  let a = pts[0], b = pts[0], t = 0;
  if (mid <= pts[0].c) { a = b = pts[0]; }
  else if (mid >= pts[pts.length - 1].c) { a = b = pts[pts.length - 1]; }
  else for (let i = 0; i < pts.length - 1; i++) if (mid >= pts[i].c && mid <= pts[i + 1].c) { a = pts[i]; b = pts[i + 1]; t = ease((mid - a.c) / (b.c - a.c)); break; }
  const A = { ...K[a.k], ...(mobile ? KM[a.k] : {}) }, B = { ...K[b.k], ...(mobile ? KM[b.k] : {}) }, out = {};
  for (const k in A) out[k] = lerp(A[k], B[k], t);
  return out;
}

// arrastar para girar
let dragging = false, lastX = 0, spin = 0, userRot = 0, idle = 0;
const mouse = { x: 0, y: 0 };
addEventListener("pointerdown", e => { if (e.target.closest("a,button,input,textarea,summary,.collection")) return; if (e.clientY > innerHeight * 0.15) { dragging = true; lastX = e.clientX; idle = 0; } });
addEventListener("pointerup", () => dragging = false);
addEventListener("pointermove", e => {
  mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5;
  if (dragging && e.pointerType === "mouse") { const dx = e.clientX - lastX; lastX = e.clientX; spin = dx * 0.006; userRot += spin; }
});

// pausa quando nenhum capítulo 3D está visível
let active = true;
const vis = new Set();
chapters.forEach(el => { const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); active = vis.size > 0; canvas.classList.toggle("off", !active); }, { rootMargin: "10% 0px" }); io.observe(el); });

const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (!active) return;
  const T = target();
  const kk = 1 - Math.exp(-dt * 5);
  for (const k in T) state[k] += (T[k] - state[k]) * kk;

  hero.position.set(state.x * visW, state.y * visH + Math.sin(t * 1.1) * 0.06, 0);
  hero.scale.setScalar(state.s * Math.min(1.1, visH / 6.4) * (mobile ? Math.max(0.75, visW / 5) : 1));
  if (!dragging) { spin *= 0.93; userRot += spin; idle += dt; } else idle = 0;
  if (idle > 2) userRot += (Math.round(userRot / (Math.PI * 2)) * Math.PI * 2 - userRot) * 0.02;
  galao.rotation.set(state.rx + mouse.y * 0.08, state.ry + userRot + Math.sin(t * 0.5) * 0.12 + mouse.x * 0.25, state.rz);
  mirror.rotation.set(-galao.rotation.x, galao.rotation.y, -galao.rotation.z);

  ribbons.rotation.y = state.ribRot + t * 0.15;
  ribbons.rotation.z = Math.sin(t * 0.3) * 0.08;
  setReveal(ribA, Math.min(1, state.rib * 1.05)); setReveal(ribB, Math.max(0, state.rib * 1.2 - 0.2));
  ribbons.visible = state.rib > 0.01;

  drops.forEach((d, i) => {
    const u = d.userData; u.a += u.sp * dt * 0.4; u.y += u.sp * dt * 0.5; if (u.y > 3.2) u.y = -3.2;
    d.position.set(Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r);
    d.visible = i / drops.length < state.drops;
  });

  const w = state.water;
  water.visible = reflection.visible = w > 0.02;
  waterMat.opacity = w; mirror.visible = w > 0.02;
  shadow.material.opacity = 1 - w;
  ripples.forEach(r => { const k = (t * 0.25 + r.userData.off) % 1; r.scale.setScalar(1.6 + k * 5); r.material.opacity = (1 - k) * 0.7 * w; r.visible = w > 0.02; });

  petals.forEach(p => {
    const u = p.userData; u.y -= u.vy * dt; u.x += Math.sin(t * u.f + u.ph) * u.sway * dt;
    if (u.y < -visH * 0.65) { u.y = visH * 0.65; u.x = (Math.random() - 0.5) * visW * 1.1; }
    p.position.set(u.x, u.y, u.z);
    p.rotation.set(Math.sin(t * u.f + u.ph) * 0.9, t * u.f * 0.6 + u.ph, Math.cos(t * u.f * 0.8 + u.ph) * 0.7);
  });

  camera.position.x += (mouse.x * 0.6 - camera.position.x) * 0.04;
  camera.position.y += (0.2 - mouse.y * 0.35 - camera.position.y) * 0.04;
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
}
tick();
