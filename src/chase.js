import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { chainOf, distAhead, MODEL, PALETTE, MEGA_COLOR, nodes } from './sim.js';

const CAB = 6.4, TRAILER = 16.2, UNIT = CAB + 0.9 + TRAILER - 1.2; // ≈22.3 m tractor-trailer
const GAP = MODEL.gapRealM;

function cabParts() {
  // Side profile (x forward, y up) of a tall, bullet-nosed electric tractor (generic, no branding)
  const s = new THREE.Shape();
  s.moveTo(-3.0, 0.8); s.lineTo(2.95, 0.8); s.quadraticCurveTo(3.3, 0.85, 3.32, 1.2); s.quadraticCurveTo(3.3, 1.52, 2.95, 1.7);
  s.lineTo(0.55, 3.78); s.quadraticCurveTo(0.2, 3.98, -0.5, 3.98); s.lineTo(-2.55, 3.95); s.quadraticCurveTo(-3.0, 3.9, -3.0, 3.5); s.lineTo(-3.0, 0.8);
  const body = new THREE.ExtrudeGeometry(s, { depth: 2.0, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 4, curveSegments: 14 });
  body.translate(0, 0, -1.0);
  // wraparound windshield on the slope, pushed out to the bevelled surface
  const o = [0.18, 0.205], ni = [-0.05, -0.06]; const w = new THREE.Shape();
  w.moveTo(2.75 + o[0], 1.92 + o[1]); w.lineTo(0.75 + o[0], 3.65 + o[1]); w.lineTo(0.75 + ni[0], 3.65 + ni[1]); w.lineTo(2.75 + ni[0], 1.92 + ni[1]); w.lineTo(2.75 + o[0], 1.92 + o[1]);
  const shield = new THREE.ExtrudeGeometry(w, { depth: 2.25, bevelEnabled: false }); shield.translate(0, 0, -1.125);
  // side windows (slightly wider than the body so they show on both sides)
  const sw = new THREE.Shape(); sw.moveTo(2.2, 2.5); sw.lineTo(0.85, 3.62); sw.lineTo(-0.35, 3.62); sw.lineTo(-0.35, 2.5); sw.lineTo(2.2, 2.5);
  const side = new THREE.ExtrudeGeometry(sw, { depth: 2.53, bevelEnabled: false }); side.translate(0, 0, -1.265);
  for (const g of [body, shield, side]) g.rotateY(Math.PI / 2); // forward → -z
  return { body, shield, side };
}
export class ChaseView {
  constructor(canvas, labelsEl) {
    this.canvas = canvas; this.labelsEl = labelsEl; this.ready = false; this.mode = 'chase'; this.trucks = []; this.labels = [];
  }
  init() {
    if (this.ready) return; this.ready = true;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
    const sc = (this.scene = new THREE.Scene());
    this.skyTop = new THREE.Color('#2d6fb8'); this.skyBot = new THREE.Color('#f3c99a');
    sc.background = makeSky(); sc.fog = new THREE.Fog('#e3cfb4', 420, 3600);
    const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.55;
    this.cam = new THREE.PerspectiveCamera(50, 1, 1, 7000);
    this.controls = new OrbitControls(this.cam, this.canvas); this.controls.enableDamping = true; this.controls.maxPolarAngle = Math.PI * 0.495; this.controls.minDistance = 8; this.controls.maxDistance = 2500;
    const hemi = new THREE.HemisphereLight('#cfe6ff', '#8a6a48', 1.1); sc.add(hemi);
    const sun = (this.sun = new THREE.DirectionalLight('#fff1d6', 2.4)); sun.position.set(-60, 90, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 300 }); sc.add(sun); sc.add(sun.target);
    // ground + road
    this.groundMat = new THREE.MeshStandardMaterial({ color: '#b89a6c', roughness: 1 });
    this.groundMat.vertexColors = true; this.groundMat.flatShading = true;
    const tg = new THREE.PlaneGeometry(9000, 9000, 180, 180); tg.rotateX(-Math.PI / 2); const tp = tg.attributes.position; const tc = new Float32Array(tp.count * 3);
    for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); const away = Math.min(1, Math.max(0, (Math.abs(x + 4) - 45) / 500));
      const n = Math.sin(x * 0.004 + Math.sin(z * 0.002) * 2) * Math.cos(z * 0.0035 + x * 0.001) + 0.5 * Math.sin(x * 0.011 + z * 0.007) + 0.25 * Math.sin(z * 0.023 - x * 0.017);
      tp.setY(i, -0.3 + away * away * (n * 38 + 20)); const v = 0.86 + 0.14 * Math.sin(x * 0.05 + z * 0.031) * Math.cos(z * 0.043) + away * 0.06 * n; tc[i * 3] = tc[i * 3 + 1] = tc[i * 3 + 2] = v; }
    tg.setAttribute('color', new THREE.BufferAttribute(tc, 3)); tg.computeVertexNormals();
    const ground = new THREE.Mesh(tg, this.groundMat); ground.receiveShadow = true; sc.add(ground);
    this.roadTex = roadTexture(); this.roadTex.wrapS = this.roadTex.wrapT = THREE.RepeatWrapping; this.roadTex.repeat.set(1, 400); this.roadTex.anisotropy = 8;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(26, 8000), new THREE.MeshStandardMaterial({ map: this.roadTex, roughness: 0.9 }));
    road.rotation.x = -Math.PI / 2; road.position.set(-4, 0.02, 0); road.receiveShadow = true; sc.add(road);
    // roadside props (scroll with road)
    this.props = new THREE.Group(); sc.add(this.props); this.propSpan = 2400;
    const poleG = new THREE.CylinderGeometry(0.08, 0.08, 1.2, 5), poleM = new THREE.MeshStandardMaterial({ color: '#ddd' });
    const bushG = new THREE.IcosahedronGeometry(1, 0); this.bushM = new THREE.MeshStandardMaterial({ color: '#7b8a4a', flatShading: true, roughness: 1 });
    for (let i = 0; i < 120; i++) { const z = -this.propSpan / 2 + (i / 120) * this.propSpan; const p = new THREE.Mesh(poleG, poleM); p.position.set(10.5, 0.6, z); this.props.add(p); }
    for (let i = 0; i < 260; i++) { const b = new THREE.Mesh(bushG, this.bushM); const side = Math.random() < 0.5 ? -1 : 1; b.position.set(side > 0 ? 18 + Math.random() * 230 : -90 - Math.random() * 200, 0.2, -this.propSpan / 2 + Math.random() * this.propSpan); const k = 0.6 + Math.random() * 2.2; b.scale.set(k, k * 0.7, k); b.castShadow = true; this.props.add(b); }
    // distant mountains
    const mtnM = new THREE.MeshStandardMaterial({ color: '#8d7f8c', flatShading: true, roughness: 1 });
    this.mtns = new THREE.Group(); sc.add(this.mtns);
    for (let i = 0; i < 70; i++) { const h = 70 + Math.random() * 240; const cg = new THREE.ConeGeometry(220 + Math.random() * 420, h, 9, 3); const pa = cg.attributes.position; for (let k = 0; k < pa.count; k++) { if (pa.getY(k) > -h / 2 + 1) { pa.setX(k, pa.getX(k) * (0.75 + Math.random() * 0.5)); pa.setZ(k, pa.getZ(k) * (0.75 + Math.random() * 0.5)); pa.setY(k, pa.getY(k) * (0.85 + Math.random() * 0.2)); } } cg.computeVertexNormals(); const m = new THREE.Mesh(cg, mtnM); const a = Math.random() * Math.PI * 2, d = 2500 + Math.random() * 900; m.position.set(Math.cos(a) * d, h / 2 - 20, Math.sin(a) * d); m.rotation.y = Math.random() * 3; m.scale.z = 0.5 + Math.random(); this.mtns.add(m); }
    this.mtnM = mtnM;
    // shared truck parts
    const cp = cabParts();
    this.g = { cab: cp.body, shield: cp.shield, side: cp.side, lightbar: new THREE.BoxGeometry(2.1, 0.07, 0.06), fairing: new THREE.BoxGeometry(0.12, 1.15, 2.2), rim: new THREE.CylinderGeometry(0.3, 0.3, 0.34, 10), bumper: new THREE.BoxGeometry(2.4, 0.35, 0.3), trailer: new THREE.BoxGeometry(2.6, 2.95, TRAILER), skirt: new THREE.BoxGeometry(2.5, 0.7, 9), stripe: new THREE.BoxGeometry(2.64, 0.38, TRAILER * 0.98), wheel: new THREE.CylinderGeometry(0.52, 0.52, 0.32, 14), glass: new THREE.BoxGeometry(2.3, 1.25, 0.12), win: new THREE.BoxGeometry(2.62, 0.75, 1.9), light: new THREE.BoxGeometry(0.5, 0.12, 0.05) };
    this.m = { cab: new THREE.MeshStandardMaterial({ color: '#eef1f4', metalness: 0.25, roughness: 0.28 }), trailer: new THREE.MeshStandardMaterial({ color: '#f4f6f8', roughness: 0.55 }), skirt: new THREE.MeshStandardMaterial({ color: '#2a2f36', roughness: 0.7 }), wheel: new THREE.MeshStandardMaterial({ color: '#16181b', roughness: 0.9 }), glass: new THREE.MeshStandardMaterial({ color: '#0b141d', metalness: 0.6, roughness: 0.08 }), rim: new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 0.8, roughness: 0.3 }), head: new THREE.MeshBasicMaterial({ color: '#fffbe6' }), tail: new THREE.MeshBasicMaterial({ color: '#ff3030' }) };
    this.stripeMats = new Map();
    // air streaks
    const N = 650; this.airN = N; const pos = new Float32Array(N * 6), col = new Float32Array(N * 6);
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ag.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.air = new THREE.LineSegments(ag, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false }));
    this.air.frustumCulled = false; sc.add(this.air); this.airP = []; for (let i = 0; i < N; i++) this.airP.push({ x: 0, y: 0, z: 0, seed: Math.random() });
    this.setView('chase');
  }
  stripeMat(c) { if (!this.stripeMats.has(c)) this.stripeMats.set(c, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.4 })); return this.stripeMats.get(c); }
  makeTruck() {
    const { g, m } = this; const grp = new THREE.Group();
    const cz = -(TRAILER / 2) - CAB / 2 + 1.2;
    const cab = new THREE.Mesh(g.cab, m.cab); cab.position.z = cz; cab.castShadow = true; grp.add(cab);
    const sh = new THREE.Mesh(g.shield, m.glass); sh.position.z = cz; grp.add(sh);
    const sd = new THREE.Mesh(g.side, m.glass); sd.position.z = cz; grp.add(sd);
    const lb = new THREE.Mesh(g.lightbar, m.head); lb.position.set(0, 1.32, cz - 3.58); grp.add(lb);
    const bp = new THREE.Mesh(g.bumper, m.skirt); bp.position.set(0, 0.66, cz - 3.42); grp.add(bp);
    const tr = new THREE.Mesh(g.trailer, m.trailer); tr.position.y = 2.65; tr.castShadow = true; tr.receiveShadow = true; grp.add(tr);
    const sk = new THREE.Mesh(g.skirt, m.skirt); sk.position.set(0, 0.75, -1); grp.add(sk);
    const st = new THREE.Mesh(g.stripe, m.trailer); st.position.y = 1.6; grp.add(st); grp.userData.stripe = st;
    for (const z of [cz - 2.2, cz + 1.4, cz + 2.8, TRAILER / 2 - 2.0, TRAILER / 2 - 3.3]) for (const x of [-1.15, 1.15]) { const w = new THREE.Mesh(g.wheel, m.wheel); w.rotation.z = Math.PI / 2; w.position.set(x, 0.52, z); grp.add(w); const r = new THREE.Mesh(g.rim, m.rim); r.rotation.z = Math.PI / 2; r.position.set(x * 1.01, 0.52, z); grp.add(r); }
    for (const x of [-0.95, 0.95]) { const h = new THREE.Mesh(g.light, m.head); h.position.set(x, 1.3, cz - 3.4); h.visible = false; grp.add(h); const t = new THREE.Mesh(g.light, m.tail); t.position.set(x, 1.4, TRAILER / 2 + 0.01); grp.add(t); }
    this.scene.add(grp); return grp;
  }
  setView(v) {
    this.mode = v; if (!this.ready) return; const c = this.controls; const z = c.target.z || 0; c.target.set(0.25, 2, z);
    const asp = this.w && this.h ? this.w / this.h : 1.78; // portrait phones: pull the side camera back so the whole cab + trailer fit (desktop keeps 48 m)
    const sideD = Math.max(48, 34 / asp);
    if (v === 'chase') this.cam.position.set(-24, 13, z + 50); else if (v === 'side') this.cam.position.set(-sideD, 6, z - 6); else this.cam.position.set(-150, 190, z + 230);
    this.followZ = null;
  }
  resize(w, h) { if (!this.ready) return; this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h; }
  update(sel, dtReal, lang) {
    if (!this.ready) return;
    const chain = sel ? chainOf(sel) : [];
    // members & approaching trucks
    const list = chain.map((t, i) => ({ t, z: i * (UNIT + GAP) }));
    let tailZ = list.length ? list[list.length - 1].z : 0;
    const head = chain[0];
    if (head && head.target) { const d = distAhead(head, head.target); if (d != null) { const ahead = chainOf(head.target); const off = Math.min(900, d * 1609) - UNIT; ahead.slice(-6).reverse().forEach((t, k) => list.push({ t, z: -off - k * (UNIT + GAP) - UNIT, ghost: true, gap: k === 0 ? d : null })); } }
    if (sel && sel.target && sel !== head) { /* n/a */ }
    while (this.trucks.length < list.length) this.trucks.push(this.makeTruck());
    this.trucks.forEach((m, i) => { m.visible = i < list.length; });
    let center = 0; const lanes = 0.25;
    list.forEach((it, i) => { const m = this.trucks[i]; const col = it.t.mega ? MEGA_COLOR : it.t.pid > 0 && (it.t.lead || it.t.follower) ? PALETTE[it.t.pid % PALETTE.length] : '#9fb0c8';
      m.userData.stripe.material = this.stripeMat(col); m.position.set(lanes, 0, it.z); m.userData.t = it.t; if (it.t === sel) center = it.z; });
    // scroll road at real speed
    const v = head ? head.v : 0; const mps = (v * 0.44704); this.scroll = (this.scroll || 0) + mps * dtReal;
    this.roadTex.offset.y = (this.scroll / 20) % 1; // texture tile = 20 m
    for (const p of this.props.children) { p.position.z += mps * dtReal; if (p.position.z > this.propSpan / 2) p.position.z -= this.propSpan; }
    // biome by longitude
    if (sel) { const lon = nodes[sel.route.nodes[Math.min(sel.ei, sel.route.nodes.length - 1)]].lon; const col = lon < -110 ? '#c2a170' : lon < -100 ? '#b9a462' : lon < -90 ? '#7f9a50' : '#5f8a45'; const k = sel !== this.lastSel ? 1 : 0.02; this.lastSel = sel; this.groundMat.color.lerp(new THREE.Color(col), k); this.bushM.color.lerp(new THREE.Color(lon < -110 ? '#8a8f55' : '#3f6b33'), k); this.mtnM.color.lerp(new THREE.Color(lon < -103 ? '#b9a7a0' : '#7f9c8c'), k); const ms = lon < -103 ? 1 : 0.3; this.mtns.scale.y += (ms - this.mtns.scale.y) * k; }
    // camera follow
    const behind = Math.max(0, Math.min(3, (tailZ - center) / (UNIT + GAP)));
    const portraitSide = this.mode === 'side' && this.w < this.h; // phones: frame the selected truck itself (cab + trailer centred); desktop unchanged
    const tgtZ = portraitSide ? center - 5 : center + (this.mode === 'top' ? Math.min(tailZ / 2, 500) : this.mode === 'chase' ? behind * (UNIT + GAP) * 0.3 : behind * (UNIT + GAP) * 0.3);
    this.mtns.position.z = this.controls.target.z;
    const dz = tgtZ - this.controls.target.z; this.controls.target.z += dz * 0.08; this.cam.position.z += dz * 0.08; this.controls.target.x = lanes; 
    this.sun.position.set(-60 + lanes, 90, 40 + this.controls.target.z); this.sun.target.position.set(lanes, 0, this.controls.target.z);
    this.controls.update();
    this.updateAir(list, dtReal, mps, lanes);
    this.renderer.render(this.scene, this.cam);
    this.updateLabels(list, lang);
  }
  updateAir(list, dt, mps, lx) {
    const P = this.airP, pos = this.air.geometry.attributes.position.array, col = this.air.geometry.attributes.color.array; const flow = Math.max(12, mps) * 1.6;
    if (!list.length) { this.air.visible = false; return; } this.air.visible = true;
    const zs = list.filter((x) => !x.ghost).map((x) => x.z); const z0 = Math.min(...zs) - UNIT, z1 = Math.max(...zs) + UNIT * 0.6; const span = z1 - z0 + 60;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (!p.init || p.z > z1) { p.init = true; p.z = (p.init2 ? z0 - 40 : z0 - 40 + Math.random() * span); p.init2 = true; p.x = (Math.random() - 0.5) * 5.4; p.y = 0.5 + Math.random() * 4.6; }
      p.z += flow * dt;
      // nearest truck front ahead of/at this particle
      let shield = 1, defl = 0;
      for (const z of zs) { const front = z - UNIT / 2 - 3; const rel = p.z - front; if (rel > -14 && rel < UNIT + 2) { const inside = Math.abs(p.x) < 1.6 && p.y < 4.3; if (rel < 0 && inside) defl = Math.max(defl, (1 + rel / 14)); if (rel >= 0 && rel < UNIT && Math.abs(p.x) < 2.2) { /* along body */ }
          if (z !== zs[0] || rel > UNIT * 0.4) { if (rel > -GAP - 2 && rel < 0) shield = Math.min(shield, 0.25); } } }
      const zLead = zs[0] - UNIT / 2 - 3; const before = p.z < zLead + 1;
      const heat = before ? 1 : shield < 1 ? 0.2 : 0.55;
      const yy = p.y + defl * defl * (4.5 - p.y) * 0.35, xx = p.x + Math.sign(p.x || 1) * defl * defl * 0.6;
      const len = 1.2 + flow * 0.04; const k = i * 6;
      pos[k] = lx + xx; pos[k + 1] = yy; pos[k + 2] = p.z; pos[k + 3] = lx + xx; pos[k + 4] = yy; pos[k + 5] = p.z - len;
      const r = 0.2 + 0.8 * heat, g = 0.85 - 0.35 * heat, b = 1 - 0.85 * heat;
      col[k] = r; col[k + 1] = g; col[k + 2] = b; col[k + 3] = r * 0.5; col[k + 4] = g * 0.5; col[k + 5] = b * 0.5;
    }
    this.air.geometry.attributes.position.needsUpdate = true; this.air.geometry.attributes.color.needsUpdate = true;
  }
  updateLabels(list, lang) {
    const el = this.labelsEl; const v = new THREE.Vector3(); const cand = [];
    for (const it of list) { v.set(0.25, 6.6, it.z); v.project(this.cam); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue; cand.push({ it, x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h, d: this.cam.position.distanceTo(new THREE.Vector3(0.25, 3, it.z)) }); }
    cand.sort((a, b) => a.d - b.d); const show = cand.slice(0, this.mode === 'top' ? 8 : 12);
    while (this.labels.length < show.length) { const d = document.createElement('div'); d.className = 'tlabel'; el.appendChild(d); this.labels.push(d); }
    this.labels.forEach((d, i) => { const c = show[i]; if (!c) { d.style.display = 'none'; return; } d.style.display = ''; d.style.transform = `translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px) translate(-50%,-100%)`;
      const t = c.it.t; let txt;
      if (c.it.ghost) txt = c.it.gap != null ? `${lang === 'es' ? 'pelotón adelante' : 'platoon ahead'} · ${(c.it.gap).toFixed(1)} mi` : '';
      else txt = t.save > 0 ? `${t.role === 'lead' ? (lang === 'es' ? 'Líder' : 'Lead') : '#' + (chainOf(t).indexOf(t) + 1)} −${Math.round(t.save * 100)}%` : (lang === 'es' ? 'sin rebufo' : 'no draft');
      if (!txt) { d.style.display = 'none'; return; } d.textContent = txt; d.classList.toggle('sel', !c.it.ghost && c.it.t === this.selRef); });
  }
}
function makeSky() { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#1f5fa8'); gr.addColorStop(0.55, '#7fb2e0'); gr.addColorStop(1, '#f2d2a8'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function roadTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#3a3c40'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.06})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  // 26 m wide: [shoulder|lane|lane|shoulder] for our direction + median, other direction off to the left
  const px = (m) => (m / 26) * 256;
  g.fillStyle = '#6b7a3f'; g.fillRect(0, 0, px(6), 256); // median grass
  g.fillStyle = '#f2c94c'; g.fillRect(px(8), 0, px(0.18), 256);
  g.fillStyle = '#f4f4f4'; g.fillRect(px(19.1), 0, px(0.18), 256);
  for (let y = 0; y < 256; y += 128) { g.fillRect(px(11.7), y, px(0.18), 48); g.fillRect(px(15.4), y, px(0.18), 48); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
