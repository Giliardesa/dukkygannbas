/* Cena 3D da página inicial: galão com o rótulo real, pétalas da marca e bolhas */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const canvas = document.getElementById("scene");
const hero = canvas.parentElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(0, 0.3, 12);

const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0xbfe3ff, 1.6); rim.position.set(-6, 2, -4); scene.add(rim);
scene.add(new THREE.AmbientLight(0xffffff, 0.35));

/* ---------- galão ---------- */
const W = 2.6, H = 3.0, D = 1.7;
const plastic = new THREE.MeshPhysicalMaterial({
  color: 0xf6f8fa, roughness: 0.4, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35,
  sheen: 0.4, sheenColor: new THREE.Color(0xffffff), envMapIntensity: 0.9
});
const galao = new THREE.Group();

const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 8, 0.32), plastic);
galao.add(body);

// ombro superior (suaviza a transição para alça e bocal)
const shoulder = new THREE.Mesh(new RoundedBoxGeometry(W * 0.94, 0.5, D * 0.9, 6, 0.24), plastic);
shoulder.position.y = H / 2 - 0.02;
galao.add(shoulder);

// alça com furo
function rr(s, x, y, w, h, r) {
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
}
const hs = new THREE.Shape(); rr(hs, -1.22, 1.2, 1.62, 1.18, 0.5);
const hole = new THREE.Path(); rr(hole, -0.92, 1.62, 1.02, 0.46, 0.22); hs.holes.push(hole);
const handleGeo = new THREE.ExtrudeGeometry(hs, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 6, curveSegments: 32 });
handleGeo.translate(0, 0, -0.35 - 0.2);
galao.add(new THREE.Mesh(handleGeo, plastic));

// bocal + tampa com ranhuras
const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.4, 48), plastic);
neck.position.set(0.72, H / 2 + 0.28, 0.28);
galao.add(neck);
const capGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.46, 120, 4);
const pos = capGeo.attributes.position, v = new THREE.Vector3();
for (let i = 0; i < pos.count; i++) {
  v.fromBufferAttribute(pos, i);
  const rad = Math.hypot(v.x, v.z);
  if (rad > 0.42) { const a = Math.atan2(v.z, v.x), k = 1 + (Math.sin(a * 40) > 0 ? 0.035 : 0); pos.setXYZ(i, v.x * k, v.y, v.z * k); }
}
capGeo.computeVertexNormals();
const capMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, clearcoat: 0.2 });
const cap = new THREE.Mesh(capGeo, capMat);
cap.position.set(0.72, H / 2 + 0.68, 0.28);
galao.add(cap);
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 12, 64), capMat);
ring.rotation.x = Math.PI / 2; ring.position.set(0.72, H / 2 + 0.45, 0.28);
galao.add(ring);

// rótulo (imagem gerada do PDF)
const tex = new THREE.TextureLoader().load("assets/rotulo-flor-do-nilo.jpg");
tex.colorSpace = THREE.SRGBColorSpace;
tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
const LW = 2.12, LH = LW * 1.25;
const label = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH),
  new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false, envMapIntensity: 0.4 }));
label.position.set(0, -0.12, D / 2 + 0.004);
galao.add(label);

galao.position.y = -0.35;
const holder = new THREE.Group(); holder.add(galao); scene.add(holder);

// sombra de contato
const sc = document.createElement("canvas"); sc.width = sc.height = 256;
const g = sc.getContext("2d"), grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
grd.addColorStop(0, "rgba(31,80,130,.35)"); grd.addColorStop(1, "rgba(31,80,130,0)");
g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.05;
holder.add(shadow);

/* ---------- pétalas da marca ---------- */
const ps = new THREE.Shape();
ps.moveTo(0, 0); ps.bezierCurveTo(0.42, 0.3, 0.42, 1.0, 0, 1.45); ps.bezierCurveTo(-0.42, 1.0, -0.42, 0.3, 0, 0);
const petalGeo = new THREE.ExtrudeGeometry(ps, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 24 });
petalGeo.center();
const blue = new THREE.MeshPhysicalMaterial({ color: 0x5aaee8, roughness: 0.3, clearcoat: 1, sheen: 0.5, sheenColor: new THREE.Color(0xcfeaff) });
const green = new THREE.MeshPhysicalMaterial({ color: 0xa6cf55, roughness: 0.3, clearcoat: 1, sheen: 0.5, sheenColor: new THREE.Color(0xeaffc8) });
const petals = [];
for (let i = 0; i < 16; i++) {
  const m = new THREE.Mesh(petalGeo, i % 2 ? blue : green);
  m.scale.setScalar(0.25 + Math.random() * 0.35);
  m.userData = { r: 2.6 + Math.random() * 2.2, a: Math.random() * Math.PI * 2, y: (Math.random() - 0.5) * 6, sp: 0.08 + Math.random() * 0.12, rot: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(0.02), z: -1.6 - Math.random() * 2 };
  m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  scene.add(m); petals.push(m);
}

/* ---------- bolhas ---------- */
const bubbleMat = new THREE.MeshPhysicalMaterial({ color: 0xdff1ff, roughness: 0, metalness: 0.1, iridescence: 1, iridescenceIOR: 1.3,
  iridescenceThicknessRange: [200, 700], transparent: true, opacity: 0.35, depthWrite: false, envMapIntensity: 2.5, clearcoat: 1 });
const bubbles = [], bGeo = new THREE.SphereGeometry(1, 40, 40);
for (let i = 0; i < 18; i++) {
  const b = new THREE.Mesh(bGeo, bubbleMat), s = 0.1 + Math.random() * 0.35;
  b.scale.setScalar(s);
  b.position.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 4 - 1);
  b.userData = { v: 0.004 + Math.random() * 0.008, ph: Math.random() * 6.28 };
  scene.add(b); bubbles.push(b);
}

/* ---------- layout ---------- */
let mobile = false, visW = 10, visH = 6;
function resize() {
  const w = hero.clientWidth, h = hero.clientHeight;
  mobile = w < 900;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z; visW = visH * camera.aspect;
}
new ResizeObserver(resize).observe(hero); resize();

/* ---------- interação: arrastar para girar ---------- */
let dragging = false, lastX = 0, spin = 0, userRot = 0, idle = 0;
canvas.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; idle = 0; });
addEventListener("pointerup", () => dragging = false);
addEventListener("pointermove", e => {
  mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5;
  if (dragging) { const dx = e.clientX - lastX; lastX = e.clientX; spin = dx * 0.006; userRot += spin; idle = 0; }
});
const mouse = { x: 0, y: 0 };

let visible = true;
new IntersectionObserver(([en]) => visible = en.isIntersecting).observe(hero);

const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  const sp = Math.min(1, scrollY / innerHeight);

  // posição/escala responsiva
  const tx = mobile ? 0 : visW * 0.22, ty = mobile ? -visH * 0.2 : 0;
  const s = mobile ? Math.min(0.75, visW / 4.6) : Math.min(1.12, visH / 6.2);
  holder.position.x += (tx - holder.position.x) * 0.1;
  holder.position.y = ty + Math.sin(t * 1.1) * 0.08 + sp * 1.2;
  holder.scale.setScalar(s);

  // rotação: inércia do arraste + balanço suave quando parado
  if (!dragging) { spin *= 0.94; userRot += spin; idle += dt; }
  if (idle > 2.5) userRot += (0 - userRot) * 0.01;
  galao.rotation.y = userRot + Math.sin(t * 0.6) * 0.45 - 0.25 + mouse.x * 0.3 + sp * 0.8;
  galao.rotation.x = 0.06 + mouse.y * 0.12;

  petals.forEach(p => {
    const u = p.userData; u.a += u.sp * dt;
    p.position.set(holder.position.x + Math.cos(u.a) * u.r, u.y + Math.sin(t * 0.7 + u.a) * 0.4, u.z + Math.sin(u.a) * 0.8);
    p.rotation.x += u.rot.x; p.rotation.y += u.rot.y; p.rotation.z += u.rot.z;
  });
  bubbles.forEach(b => {
    b.position.y += b.userData.v; b.position.x += Math.sin(t + b.userData.ph) * 0.003;
    if (b.position.y > 5) b.position.y = -5;
  });
  camera.position.x += (mouse.x * 0.8 - camera.position.x) * 0.04;
  camera.position.y += (0.3 - mouse.y * 0.5 - camera.position.y) * 0.04;
  camera.lookAt(holder.position.x * 0.15, 0, 0);
  renderer.render(scene, camera);
}
tick();
