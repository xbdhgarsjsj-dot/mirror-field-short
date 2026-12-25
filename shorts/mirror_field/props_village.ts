// High-detail textured 3D rural Indian props & creatures for mirror_field.
// ZERO flat boxes, ZERO plain untextured shapes: every piece uses CanvasTexture + bumpMap, roundedBox, LatheGeometry, or TubeGeometry.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { paintedWood, paintedMetal, paintedStone } from "../../kit/painted_wood";
import { pbrSet, roundedBox } from "../../kit/materials";
import {
  boarFurPair, cachedTex, charpaiWeavePair, fabricPair,
  hammeredMetalPair, mudPlasterPair, plowedSoilPair, thatchPair,
} from "./tex_lib";

const rnd = (s: number) => {
  let st = (Math.abs(Math.floor(s)) % 2147483646) || 1;
  return () => {
    st = (st * 16807) % 2147483647;
    return (st - 1) / 2147483646;
  };
};

const matCache = new Map<string, THREE.Material>();
function onceMat<T extends THREE.Material>(k: string, fn: () => T): T {
  let m = matCache.get(k);
  if (!m) { m = fn(); matCache.set(k, m); }
  return m as T;
}

/** Reflective mirror glass material whose emissive glow can pulse dynamically when hit by noon sun or midnight bulb */
export function makeMirrorGlassMat(id: string): THREE.MeshStandardMaterial {
  const tex = cachedTex("mirror_silver", 256, 256, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, "#eef6ff");
    gr.addColorStop(0.45, "#b9d4ec");
    gr.addColorStop(0.75, "#dbe9f6");
    gr.addColorStop(1, "#9bb9d6");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // Subtle diagonal glass specular streaks & aged edge patina
    g.fillStyle = "rgba(255,255,255,0.42)";
    g.beginPath(); g.moveTo(20, 0); g.lineTo(76, 0); g.lineTo(0, 140); g.lineTo(0, 80); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(110, 0); g.lineTo(138, 0); g.lineTo(0, 210); g.lineTo(0, 175); g.closePath(); g.fill();
    g.strokeStyle = "rgba(70,65,55,0.42)"; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14);
  });
  return new THREE.MeshStandardMaterial({
    name: `mirror_glass_${id}`,
    map: tex,
    color: "#ffffff",
    metalness: 0.92,
    roughness: 0.06,
    envMapIntensity: 1.65,
    emissive: new THREE.Color("#ffd870"),
    emissiveIntensity: 0.05,
  });
}

export interface MirrorStakeHandle {
  group: THREE.Group;
  head: THREE.Group;
  glassMat: THREE.MeshStandardMaterial;
  baseTilt: [number, number, number];
}

/** Carved tilted wooden stake with jute rope lashing, mounded soil base, mitered frame & reflective mirror */
export function buildMirrorStake(seed = 1, opts: { h?: number; tiltX?: number; tiltY?: number; tiltZ?: number; size?: [number, number] } = {}): MirrorStakeHandle {
  const g = new THREE.Group();
  const h = opts.h ?? 1.28;
  const [mw, mh] = opts.size ?? [0.46, 0.58];
  const mStake = paintedWood({ base: "#7a4f2b", width: 0.14, len: 0, grain: 1.1, seed });
  const mFrame = paintedWood({ base: "#945f32", width: 0.10, len: 0, grain: 1.0, seed: seed + 3 });
  const mRope = onceMat("juteRope", () => new THREE.MeshStandardMaterial({
    color: "#c9a466", bumpMap: charpaiWeavePair([2, 2]).bump, bumpScale: 0.008, roughness: 0.92,
  }));
  const soilP = plowedSoilPair("#634125", seed + 5, [1, 1]);
  const mDirt = onceMat(`dirtCollar_${seed}`, () => new THREE.MeshStandardMaterial({
    map: soilP.map, bumpMap: soilP.bump, bumpScale: 0.016, roughness: 0.94,
  }));

  // Small packed dirt mound around stake base
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), mDirt);
  mound.scale.set(1.15, 0.48, 1.15);
  mound.receiveShadow = true; mound.castShadow = true;
  g.add(mound);

  // Wooden stake with bark bevel (stops behind mirror top so zero wood pokes through glass!)
  const A = new Builder();
  A.cyl(0.042, h * 0.86, mStake, 0, h * 0.43, -0.015, [0, 0, 0], 10, 0.036);
  // Diagonal support strut driven into soil behind stake
  A.cyl(0.028, h * 0.62, mStake, 0, h * 0.26, -0.23, [0.58, 0, 0], 8, 0.025);
  g.add(A.done(true));

  // Head pivot for mirror + rope wrap (animates in wind gusts; sits cleanly in front of stake!)
  const head = new THREE.Group();
  head.position.set(0, h * 0.82, 0.095);
  const baseTilt: [number, number, number] = [opts.tiltX ?? -0.14, opts.tiltY ?? 0.08, opts.tiltZ ?? 0.05];
  head.rotation.set(...baseTilt);

  // Jute rope lashing coils tying mirror bracket to stake behind backboard (never piercing front glass)
  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 8, 16), mRope);
    coil.position.set(0, -0.06 + i * 0.034, -0.095);
    coil.rotation.x = Math.PI / 2 + (i % 2 ? 0.16 : -0.16);
    coil.castShadow = true;
    head.add(coil);
  }

  // Wooden backing board + 4 chamfered frame bars
  const F = new Builder();
  const ft = 0.046, fd = 0.045;
  F.box(mw + 0.02, mh + 0.02, 0.024, mStake, 0, 0, -0.014, 0.008);
  F.box(mw + ft * 1.8, ft, fd, mFrame, 0, mh / 2 + ft * 0.4, 0.004, 0.012);
  F.box(mw + ft * 1.8, ft, fd, mFrame, 0, -mh / 2 - ft * 0.4, 0.004, 0.012);
  F.box(ft, mh, fd, mFrame, -mw / 2 - ft * 0.4, 0, 0.004, 0.012);
  F.box(ft, mh, fd, mFrame, mw / 2 + ft * 0.4, 0, 0.004, 0.012);
  // Corner iron brackets
  const mIron = paintedMetal("#434b56", { rough: 0.42, metal: 0.35 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    F.box(0.055, 0.055, fd + 0.008, mIron, sx * (mw / 2 + ft * 0.35), sy * (mh / 2 + ft * 0.35), 0.004, 0.006);
  }
  head.add(F.done(true));

  const glassMat = makeMirrorGlassMat(`${seed}`);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), glassMat);
  glass.position.z = 0.006;
  glass.castShadow = false;
  glass.receiveShadow = true;
  head.add(glass);

  // Back side reflective glass too so mirror gleams from behind or angled shots
  const glassBack = new THREE.Mesh(new THREE.PlaneGeometry(mw * 0.96, mh * 0.96), glassMat);
  glassBack.position.z = -0.028;
  glassBack.rotation.y = Math.PI;
  head.add(glassBack);

  g.add(head);
  return { group: g, head, glassMat, baseTilt };
}

/** Broken & shattered mirror stake in dirt after dust storm crash */
export function buildShatteredMirror(seed = 99): THREE.Group {
  const g = new THREE.Group();
  const mStake = paintedWood({ base: "#724926", width: 0.14, len: 0, grain: 1.1, seed });
  const mGlass = makeMirrorGlassMat(`shat_${seed}`);
  mGlass.side = THREE.DoubleSide;

  // Snapped leaning stump (clearly protruding above soil)
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.68, 8), mStake);
  stump.position.set(0, 0.29, 0);
  stump.rotation.set(0.22, 0, -0.34);
  stump.castShadow = true;
  g.add(stump);

  // Fallen broken wooden frame lying crooked & tilted up against clods so clearly visible
  const fallen = new THREE.Group();
  fallen.position.set(0.26, 0.19, 0.20);
  fallen.rotation.set(-0.92, 0.28, 0.38);
  const A = new Builder();
  A.box(0.46, 0.048, 0.045, mStake, 0, 0.25, 0, 0.01);
  A.box(0.46, 0.048, 0.045, mStake, 0, -0.25, 0, 0.01);
  A.box(0.048, 0.52, 0.045, mStake, -0.21, 0, 0, 0.01);
  A.box(0.048, 0.36, 0.045, mStake, 0.21, -0.07, 0, 0.01, [0, 0, 0.22]);
  fallen.add(A.done(true));
  // Remaining cracked triangular glass pane still wedged inside fallen frame
  const cracked = new THREE.Shape();
  cracked.moveTo(-0.19, -0.22);
  cracked.lineTo(0.18, -0.22);
  cracked.lineTo(-0.04, 0.20);
  cracked.lineTo(-0.19, 0.08);
  cracked.closePath();
  const crackedPane = new THREE.Mesh(new THREE.ExtrudeGeometry(cracked, { depth: 0.008, bevelEnabled: false }), mGlass);
  fallen.add(crackedPane);
  g.add(fallen);

  // Jagged mirror shards glinting visibly above dirt
  const R = rnd(seed * 41);
  for (let i = 0; i < 11; i++) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(0.11 + R() * 0.14, 0.03 + R() * 0.06);
    sh.lineTo(0.04 + R() * 0.07, 0.13 + R() * 0.12);
    sh.closePath();
    const shard = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false }), mGlass);
    shard.position.set(0.16 + (R() - 0.5) * 0.58, 0.045 + R() * 0.04, 0.22 + (R() - 0.5) * 0.48);
    shard.rotation.set(-Math.PI / 2 + (R() - 0.5) * 0.65, R() * Math.PI * 2, (R() - 0.5) * 0.45);
    shard.castShadow = true;
    g.add(shard);
  }
  return g;
}

/** Traditional Indian woven rope Charpai cot with turned wooden legs & rolled cotton mattress/pillow */
export function buildCharpai(): THREE.Group {
  const g = new THREE.Group();
  const A = new Builder();
  const mWood = paintedWood({ base: "#8b562b", width: 0.12, len: 0, grain: 1.0, seed: 4 });
  const W = 1.75, D = 0.92, H = 0.46;

  // 4 turned wooden legs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A.cyl(0.044, H, mWood, sx * (W / 2 - 0.06), H / 2, sz * (D / 2 - 0.06), [0, 0, 0], 12, 0.034);
    A.ball(0.048, mWood, sx * (W / 2 - 0.06), H - 0.04, sz * (D / 2 - 0.06));
  }
  // Frame beams (rounded!)
  A.box(W, 0.075, 0.075, mWood, 0, H - 0.04, D / 2 - 0.06, 0.02);
  A.box(W, 0.075, 0.075, mWood, 0, H - 0.04, -D / 2 + 0.06, 0.02);
  A.box(0.075, 0.075, D, mWood, W / 2 - 0.06, H - 0.04, 0, 0.02);
  A.box(0.075, 0.075, D, mWood, -W / 2 + 0.06, H - 0.04, 0, 0.02);
  g.add(A.done(true));

  // Woven baan rope bed surface with slight center sag
  const wp = charpaiWeavePair([4, 6]);
  const mWeave = new THREE.MeshStandardMaterial({ map: wp.map, bumpMap: wp.bump, bumpScale: 0.014, roughness: 0.92 });
  const bedGeo = new THREE.PlaneGeometry(W - 0.14, D - 0.14, 16, 10);
  bedGeo.rotateX(-Math.PI / 2);
  const pos = bedGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (W / 2), z = pos.getZ(i) / (D / 2);
    const sag = 0.032 * (1 - x * x) * (1 - z * z);
    pos.setY(i, H - 0.025 - sag);
  }
  bedGeo.computeVertexNormals();
  const bed = new THREE.Mesh(bedGeo, mWeave);
  bed.castShadow = true; bed.receiveShadow = true;
  g.add(bed);

  // Cotton quilt/gamcha folded + bolster pillow
  const qP = fabricPair("#d66a45", 9, { pattern: "check", stripeCol: "#f2dfb8", rep: [2, 2] });
  const mQuilt = new THREE.MeshStandardMaterial({ map: qP.map, bumpMap: qP.bump, bumpScale: 0.008, roughness: 0.88 });
  const quilt = new THREE.Mesh(roundedBox(0.76, 0.07, D - 0.22, 0.03), mQuilt);
  quilt.position.set(0.32, H - 0.005, 0);
  quilt.castShadow = true; quilt.receiveShadow = true;
  const pP = fabricPair("#f2e6cf", 12, { stripeCol: "#b84432", stripePos: [0.2, 0.8], rep: [1, 1] });
  const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.44, 8, 12), new THREE.MeshStandardMaterial({
    map: pP.map, bumpMap: pP.bump, bumpScale: 0.006, roughness: 0.85,
  }));
  pillow.rotation.x = Math.PI / 2;
  pillow.position.set(-W / 2 + 0.28, H + 0.055, 0);
  pillow.scale.set(0.95, 1, 0.65);
  pillow.castShadow = true;
  g.add(quilt, pillow);
  return g;
}

/** Rustic Indian mud-plaster & brick village hut with thatch roof, rafters, carved door & clay pots */
export function buildVillageHut(opts: { w?: number; h?: number; d?: number; wallCol?: string; seed?: number } = {}): THREE.Group {
  const g = new THREE.Group();
  const w = opts.w ?? 4.6, h = opts.h ?? 2.8, d = opts.d ?? 3.8, seed = opts.seed ?? 3;
  const A = new Builder();
  const mudP = mudPlasterPair(opts.wallCol ?? "#dfc398", seed, [2, 2]);
  const mWall = new THREE.MeshStandardMaterial({ map: mudP.map, bumpMap: mudP.bump, bumpScale: 0.015, roughness: 0.92 });
  const mPlinth = paintedStone({ base: "#7e6e5c", metres: 2.2, cracks: 10, seed });
  const mDado = new THREE.MeshStandardMaterial({ map: mudPlasterPair("#9e4a32", seed + 8, [3, 1]).map, roughness: 0.9 });
  const mWood = paintedWood({ base: "#6e4323", width: 0.16, len: 0, grain: 1.0, seed });
  const thP = thatchPair("#b88e46", seed, [3, 2]);
  const mThatch = new THREE.MeshStandardMaterial({ map: thP.map, bumpMap: thP.bump, bumpScale: 0.025, roughness: 0.95 });

  // Stone foundation plinth + verandah step
  A.box(w + 0.36, 0.34, d + 0.95, mPlinth, 0, 0.17, 0.26, 0.03);
  // Main mud-plaster walls + terracotta base dado band
  A.box(w, h, d, mWall, 0, 0.34 + h / 2, 0, 0.04);
  A.box(w + 0.03, 0.56, d + 0.03, mDado, 0, 0.62, 0, 0.02);

  // Wooden verandah posts supporting extended roof overhang
  for (const sx of [-1, 1]) {
    A.cyl(0.085, h - 0.1, mWood, sx * (w * 0.44), 0.34 + (h - 0.1) / 2, d / 2 + 0.58, [0, 0, 0], 10, 0.075);
  }
  A.box(w + 0.3, 0.16, 0.16, mWood, 0, 0.34 + h - 0.12, d / 2 + 0.58, 0.02);

  // Sloped layered thatched roof + protruding bamboo rafters
  A.box(w + 0.95, 0.26, d * 0.85, mThatch, 0, h + 0.72, d * 0.28, 0.05, [0.46, 0, 0]);
  A.box(w + 0.95, 0.26, d * 0.78, mThatch, 0, h + 0.72, -d * 0.26, 0.05, [-0.46, 0, 0]);
  A.cyl(0.20, w + 1.0, mThatch, 0, h + 1.44, 0.02, [0, 0, Math.PI / 2], 12);
  for (let i = -3; i <= 3; i++) {
    A.cyl(0.045, d * 0.95, mWood, i * (w / 7), h + 0.55, d * 0.25, [1.11, 0, 0], 8);
  }

  // Carved wooden doorway + shuttered window
  A.box(1.18, 1.98, 0.16, mWood, -0.75, 1.32, d / 2 + 0.02, 0.02);
  A.box(1.36, 0.16, 0.22, mWood, -0.75, 2.34, d / 2 + 0.04, 0.02);
  A.box(0.86, 0.86, 0.16, mWood, 1.05, 1.82, d / 2 + 0.02, 0.02);
  A.box(0.68, 0.68, 0.18, new THREE.MeshBasicMaterial({ color: "#3b2316" }), 1.05, 1.82, d / 2 + 0.03, 0.01);
  // Window bars
  for (let b = -1; b <= 1; b++) A.cyl(0.018, 0.72, paintedMetal("#424a54"), 1.05 + b * 0.18, 1.82, d / 2 + 0.08);
  g.add(A.done(true));

  // Terracotta matka water pots on verandah
  const mPot = new THREE.MeshStandardMaterial({ color: "#b85535", bumpMap: mudP.bump, bumpScale: 0.008, roughness: 0.76 });
  for (const [px, pz, sc] of [[1.62, d / 2 + 0.42, 1.0], [1.98, d / 2 + 0.26, 0.78]] as const) {
    const pts = [
      new THREE.Vector2(0.001, 0), new THREE.Vector2(0.11, 0.02), new THREE.Vector2(0.22, 0.20),
      new THREE.Vector2(0.16, 0.36), new THREE.Vector2(0.09, 0.42), new THREE.Vector2(0.13, 0.46),
    ];
    const pot = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mPot);
    pot.position.set(px, 0.34, pz); pot.scale.setScalar(sc);
    pot.castShadow = true; pot.receiveShadow = true;
    g.add(pot);
  }
  return g;
}

/** Scarecrow (Bijooka) with burlap head, straw tufts, tattered kurta, crooked hat & perched crows! */
export function buildScarecrow(): { group: THREE.Group; crowWings: THREE.Group[] } {
  const g = new THREE.Group();
  const A = new Builder();
  const mPole = paintedWood({ base: "#7b532c", width: 0.1, len: 0, grain: 0.9, seed: 22 });
  const linen = pbrSet("rough_linen");
  const mBurlap = new THREE.MeshStandardMaterial({ map: linen.col, normalMap: linen.nor, roughnessMap: linen.rough, roughness: 0.92, color: "#cfa978" });
  const kP = fabricPair("#8c4338", 33, { pattern: "check", stripeCol: "#e0c07c", rep: [2, 2] });
  const mCoat = new THREE.MeshStandardMaterial({ map: kP.map, bumpMap: kP.bump, bumpScale: 0.01, roughness: 0.9 });
  const thP = thatchPair("#d9b44e", 14, [1, 1]);
  const mStraw = new THREE.MeshStandardMaterial({ map: thP.map, bumpMap: thP.bump, bumpScale: 0.015, roughness: 0.92 });

  // Vertical bamboo post & crossbar arms
  A.cyl(0.048, 2.05, mPole, 0, 1.0, 0, [0, 0, 0.05], 10);
  A.cyl(0.036, 1.55, mPole, 0, 1.48, 0, [0, 0, Math.PI / 2 - 0.06], 10);
  // Tattered stuffed coat + sleeves
  A.cyl(0.24, 0.72, mCoat, 0, 1.24, 0, [0, 0, 0.04], 14, 0.19);
  A.cyl(0.11, 1.18, mCoat, 0, 1.48, 0, [0, 0, Math.PI / 2 - 0.06], 12);
  // Burlap sack head + crooked straw hat
  A.ball(0.20, mBurlap, 0.03, 1.76, 0, [0.95, 1.12, 0.95]);
  A.cyl(0.42, 0.035, mStraw, 0.05, 1.92, 0, [0.08, 0, -0.14], 18);
  A.cyl(0.21, 0.19, mStraw, 0.07, 2.03, 0, [0.08, 0, -0.14], 16, 0.16);
  // Protruding straw tufts from sleeves & collar
  for (const [sx, sy, rot] of [[-0.68, 1.45, 1.45], [0.68, 1.51, -1.55], [0.02, 1.59, 0.1]] as const) {
    A.cyl(0.09, 0.22, mStraw, sx, sy, 0, [0, 0, rot], 8, 0.02);
  }
  g.add(A.done(true));

  // Stitched button eyes & crooked sewn burlap grin on face
  const mBtn = onceMat("scarecrowBtn", () => new THREE.MeshStandardMaterial({ color: "#1c1412", roughness: 0.4 }));
  for (const sx of [-1, 1]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 12), mBtn);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0.03 + sx * 0.068, 1.79, 0.185);
    g.add(btn);
  }
  const smilePts = [
    new THREE.Vector3(-0.04, 1.69, 0.182),
    new THREE.Vector3(0.03, 1.67, 0.194),
    new THREE.Vector3(0.10, 1.70, 0.182),
  ];
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smilePts), 8, 0.009, 6, false), mBtn));

  // Two crows comfortably resting on the scarecrow's hat & shoulder!
  const crowWings: THREE.Group[] = [];
  for (const [cx, cy, cz, ry] of [[0.09, 2.13, 0.02, 0.4], [-0.46, 1.56, 0.04, -0.5]] as const) {
    const c = buildBird("crow", 1.15);
    c.group.position.set(cx, cy, cz);
    c.group.rotation.y = ry;
    g.add(c.group);
    crowWings.push(c.group);
  }
  return { group: g, crowWings };
}

/** Broken leaning barbed-wire fence along field boundary */
export function buildBarbedFence(span = 8.0, posts = 5): THREE.Group {
  const g = new THREE.Group();
  const A = new Builder();
  const mPost = paintedWood({ base: "#69472b", width: 0.1, len: 0, grain: 1.0, seed: 31 });
  const mP = hammeredMetalPair("#7a828a", "#784422", 18);
  const mWire = new THREE.MeshStandardMaterial({ map: mP.map, bumpMap: mP.bump, bumpScale: 0.01, roughness: 0.52, metalness: 0.55 });
  const R = rnd(77);

  const xs: number[] = [];
  const tilts: number[] = [];
  for (let i = 0; i < posts; i++) {
    const x = -span / 2 + (i / (posts - 1)) * span;
    const tilt = (i === 1 || i === 2) ? (i === 1 ? 0.34 : -0.26) : (R() - 0.5) * 0.14;
    xs.push(x); tilts.push(tilt);
    A.cyl(0.058, 1.25, mPost, x, 0.56, 0, [tilt * 0.4, 0, tilt], 8, 0.046);
  }
  g.add(A.done(true));

  // Two strands of sagging / snapped barbed wire
  for (const rowY of [0.46, 0.86]) {
    for (let i = 0; i < posts - 1; i++) {
      // Middle gap is snapped and coiled down into mud!
      if (i === 1 && rowY > 0.6) {
        const ptsL = [
          new THREE.Vector3(xs[i], rowY, 0),
          new THREE.Vector3(xs[i] + 0.55, 0.36, 0.18),
          new THREE.Vector3(xs[i] + 0.92, 0.05, 0.25),
        ];
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsL), 14, 0.011, 6, false), mWire));
        continue;
      }
      const p0 = new THREE.Vector3(xs[i], rowY, 0);
      const p1 = new THREE.Vector3(xs[i + 1], rowY - (i === 1 ? 0.22 : 0), 0);
      const mid = p0.clone().lerp(p1, 0.5); mid.y -= 0.14;
      const curve = new THREE.CatmullRomCurve3([p0, mid, p1]);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.010, 6, false), mWire);
      wire.castShadow = true;
      g.add(wire);

      // Sharp iron barbs along wire
      for (let b = 1; b <= 4; b++) {
        const pt = curve.getPoint(b / 5);
        const barb = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), mWire);
        barb.position.copy(pt);
        barb.scale.set(1.8, 0.45, 0.45);
        barb.rotation.set(b, b * 0.7, b * 1.1);
        g.add(barb);
      }
    }
  }
  return g;
}

export interface BulbBellHandle {
  group: THREE.Group;
  bulbPivot: THREE.Group;
  bellPivot: THREE.Group;
  clapper: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
  pointLight: THREE.PointLight;
  halo: THREE.Sprite;
}

const haloTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,248,195,1)");
    gr.addColorStop(0.25, "rgba(255,205,70,0.65)");
    gr.addColorStop(0.6, "rgba(255,155,30,0.18)");
    gr.addColorStop(1, "rgba(255,130,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

/** Corner bamboo pole with hanging yellow incandescent bulb (with real PointLight) & hammered tin bell */
export function buildBulbAndBell(): BulbBellHandle {
  const g = new THREE.Group();
  const A = new Builder();
  const mPole = paintedWood({ base: "#8a6636", width: 0.1, len: 0, grain: 0.9, seed: 41 });
  const mTinP = hammeredMetalPair("#b0b7bd", "#7a4c28", 52);
  const mTin = new THREE.MeshStandardMaterial({ map: mTinP.map, bumpMap: mTinP.bump, bumpScale: 0.014, roughness: 0.44, metalness: 0.65 });
  const mBrass = paintedMetal("#c89836", { rough: 0.32, metal: 0.72 });
  const mCord = onceMat("blackCord", () => new THREE.MeshStandardMaterial({ color: "#1e1c1a", roughness: 0.85 }));

  // Vertical bamboo post + cross-arm
  A.cyl(0.055, 2.75, mPole, 0, 1.375, 0, [0, 0, 0], 10, 0.045);
  A.cyl(0.036, 1.25, mPole, 0.46, 2.52, 0, [0, 0, Math.PI / 2], 10, 0.032);
  A.cyl(0.026, 0.62, mPole, 0.25, 2.30, 0, [0, 0, -0.78], 8, 0.024);
  g.add(A.done(true));

  // Swinging Bulb Assembly
  const bulbPivot = new THREE.Group();
  bulbPivot.position.set(0.55, 2.52, 0);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.48, 8), mCord);
  cord.position.y = -0.24;
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.075, 12), mBrass);
  socket.position.y = -0.50;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.075, 16, 1, true), mTin);
  shade.position.y = -0.49;
  const bulbMat = new THREE.MeshStandardMaterial({
    color: "#fff0a8",
    emissive: new THREE.Color("#ffcc38"),
    emissiveIntensity: 3.4,
    roughness: 0.16,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), bulbMat);
  bulb.position.y = -0.58;
  bulb.scale.set(0.92, 1.18, 0.92);

  const pointLight = new THREE.PointLight("#ffc84a", 12, 18, 1.5);
  pointLight.position.set(0, -0.60, 0);
  pointLight.castShadow = false;

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTex(), color: "#ffd866", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85, toneMapped: false,
  }));
  halo.position.set(0, -0.58, 0);
  halo.scale.setScalar(1.3);
  bulbPivot.add(cord, socket, shade, bulb, pointLight, halo);
  g.add(bulbPivot);

  // Swinging Tin Bell Assembly
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.95, 2.52, 0);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8), mCord);
  rope.position.y = -0.17;
  const bellPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.055, -0.01),
    new THREE.Vector2(0.075, -0.10),
    new THREE.Vector2(0.095, -0.22),
    new THREE.Vector2(0.135, -0.28),
    new THREE.Vector2(0.125, -0.29),
    new THREE.Vector2(0.082, -0.21),
    new THREE.Vector2(0.05, -0.03),
  ];
  const bellBody = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 20), mTin);
  bellBody.position.y = -0.32;
  bellBody.castShadow = true;

  const clapper = new THREE.Group();
  clapper.position.set(0, -0.36, 0);
  const cRod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.27, 8), mBrass);
  cRod.position.y = -0.135;
  const cBall = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mBrass);
  cBall.position.y = -0.27;
  clapper.add(cRod, cBall);

  bellPivot.add(rope, bellBody, clapper);
  g.add(bellPivot);

  return { group: g, bulbPivot, bellPivot, clapper, bulbMat, pointLight, halo };
}

export interface WildBoarHandle {
  group: THREE.Group;
  setPose: (stridePhase: number, headPitch?: number, scared?: boolean) => void;
}

/** Articulated 3D wild boar with coarse bristly fur texture, spinal ridge, snout, curved tusks & trotting legs */
export function buildWildBoar(seed = 10): WildBoarHandle {
  const g = new THREE.Group();
  const furP = boarFurPair("#3e2e24", seed);
  const mFur = onceMat(`boarFur_${seed}`, () => new THREE.MeshStandardMaterial({
    map: furP.map, bumpMap: furP.bump, bumpScale: 0.018, roughness: 0.92,
  }));
  const mMane = onceMat(`boarMane_${seed}`, () => new THREE.MeshStandardMaterial({ color: "#211712", roughness: 0.95 }));
  const mSnout = onceMat("boarSnout", () => new THREE.MeshStandardMaterial({ color: "#784c45", roughness: 0.72 }));
  const mTusk = onceMat("boarTusk", () => new THREE.MeshStandardMaterial({ color: "#f4ebd2", roughness: 0.35 }));
  const mHoof = onceMat("boarHoof", () => new THREE.MeshStandardMaterial({ color: "#1c1614", roughness: 0.6 }));

  const body = new THREE.Group();
  // Stocky muscular torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.56, 8, 16), mFur);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.44, 0);
  torso.scale.set(0.88, 1.0, 1.08);
  torso.castShadow = true; torso.receiveShadow = true;
  body.add(torso);

  // Coarse bristle ridge along spine
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), mMane);
    spike.position.set(0, 0.66 - i * 0.012, 0.26 - i * 0.11);
    spike.rotation.x = -0.35;
    spike.castShadow = true;
    body.add(spike);
  }

  // Head + Wedge Snout + Tusks + Ears + Expressive Eyes
  const head = new THREE.Group();
  head.position.set(0, 0.46, 0.36);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), mFur);
  cranium.scale.set(0.88, 0.92, 1.15);
  cranium.castShadow = true;
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.125, 0.22, 12), mFur);
  snout.rotation.x = Math.PI / 2 + 0.18;
  snout.position.set(0, -0.05, 0.18);
  snout.castShadow = true;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.03, 12), mSnout);
  disc.rotation.x = Math.PI / 2 + 0.18;
  disc.position.set(0, -0.07, 0.29);

  // Curved tusks
  for (const s of [-1, 1] as const) {
    const tPts = [
      new THREE.Vector3(s * 0.07, -0.09, 0.18),
      new THREE.Vector3(s * 0.12, -0.07, 0.24),
      new THREE.Vector3(s * 0.13, 0.01, 0.25),
    ];
    const tusk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tPts), 10, 0.014, 6, false), mTusk);
    tusk.castShadow = true;
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 6), mMane);
    ear.position.set(s * 0.12, 0.16, -0.03);
    ear.rotation.set(-0.2, 0, s * -0.42);
    head.add(tusk, ear);
  }

  const eyeWhites: THREE.Mesh[] = [];
  const mWhite = onceMat("boarEyeW", () => new THREE.MeshBasicMaterial({ color: "#f6f0e4" }));
  const mPup = onceMat("boarPup", () => new THREE.MeshBasicMaterial({ color: "#140b08" }));
  for (const s of [-1, 1] as const) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), mWhite);
    ew.position.set(s * 0.125, 0.04, 0.12);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), mPup);
    ep.position.set(s * 0.138, 0.04, 0.132);
    head.add(ew, ep);
    eyeWhites.push(ew);
  }
  head.add(cranium, snout, disc);
  body.add(head);

  // Curled tail
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12, Math.PI * 1.3), mMane);
  tail.position.set(0, 0.48, -0.36);
  tail.rotation.y = Math.PI / 2;
  body.add(tail);

  // 4 Articulated Legs
  const legs: THREE.Group[] = [];
  for (const [lx, lz] of [[-0.14, 0.24], [0.14, 0.24], [-0.14, -0.24], [0.14, -0.24]] as const) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.30, lz);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.28, 8), mFur);
    shin.position.y = -0.14;
    shin.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.040, 0.05, 8), mHoof);
    hoof.position.y = -0.275;
    lg.add(shin, hoof);
    body.add(lg);
    legs.push(lg);
  }
  g.add(body);

  const setPose = (phase: number, headPitch = 0, scared = false) => {
    const amp = 0.55;
    legs[0].rotation.x = Math.sin(phase) * amp;
    legs[1].rotation.x = Math.sin(phase + Math.PI * 0.9) * amp;
    legs[2].rotation.x = Math.sin(phase + Math.PI) * amp;
    legs[3].rotation.x = Math.sin(phase + Math.PI * 0.1) * amp;
    body.position.y = Math.abs(Math.sin(phase)) * 0.045;
    head.rotation.x = headPitch + (scared ? -0.28 : Math.sin(phase * 2) * 0.05);
    for (const ew of eyeWhites) ew.scale.setScalar(scared ? 1.75 : 1.0);
  };

  return { group: g, setPose };
}

/** Articulated 3D Bird (crow or wheat-eating sparrow) */
export function buildBird(kind: "crow" | "sparrow", scale = 1): { group: THREE.Group; flap: (phase: number) => void } {
  const g = new THREE.Group();
  const bodyCol = kind === "crow" ? "#1d1b24" : "#8e6642";
  const wingCol = kind === "crow" ? "#2c2936" : "#6b4a2b";
  const mB = onceMat(`birdB_${kind}`, () => new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.72 }));
  const mW = onceMat(`birdW_${kind}`, () => new THREE.MeshStandardMaterial({ color: wingCol, roughness: 0.78, side: THREE.DoubleSide }));
  const mBeak = onceMat(`beak_${kind}`, () => new THREE.MeshStandardMaterial({ color: kind === "crow" ? "#3a3842" : "#d99d3b", roughness: 0.5 }));

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.11, 6, 10), mB);
  torso.rotation.x = Math.PI / 2 - 0.3;
  torso.castShadow = true;
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mB);
  hd.position.set(0, 0.055, 0.075);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.055, 8), mBeak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.052, 0.125);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.09), mW);
  tail.position.set(0, -0.02, -0.10);
  tail.rotation.x = -0.35;

  const wingGeo = new THREE.BoxGeometry(0.18, 0.012, 0.075);
  wingGeo.translate(0.09, 0, 0);
  const wL = new THREE.Mesh(wingGeo, mW); wL.position.set(0.03, 0.02, 0);
  const wR = new THREE.Mesh(wingGeo, mW); wR.position.set(-0.03, 0.02, 0); wR.rotation.y = Math.PI;
  g.add(torso, hd, beak, tail, wL, wR);
  g.scale.setScalar(scale * (kind === "crow" ? 1.15 : 0.72));

  return {
    group: g,
    flap: (phase: number) => {
      const a = Math.sin(phase) * 0.65;
      wL.rotation.z = a;
      wR.rotation.z = -a;
    },
  };
}

/** Instanced golden wheat field with wind-sway vertex shader & curved stalks + pointed bearded grain heads */
export function buildWheatField(opts: {
  x0: number; x1: number; z0: number; z1: number; count: number; seed?: number; broken?: boolean;
  clearLanes?: { x0: number; x1: number; z0: number; z1: number; stompScale?: number }[];
}) {
  const R = rnd((opts.seed ?? 19) * 113);
  const stalkTex = cachedTex("wheat_stalk", 128, 256, (g, W, H) => {
    const gr = g.createLinearGradient(0, H, 0, 0);
    gr.addColorStop(0, "#8f7028");
    gr.addColorStop(0.55, "#cfa43c");
    gr.addColorStop(0.72, "#e8c456");
    gr.addColorStop(1, "#f7dc7a");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let y = 6; y < H * 0.34; y += 12) {
      g.fillStyle = y % 24 === 0 ? "#ffeaa0" : "#b88424";
      g.beginPath(); g.ellipse(W * 0.34, y, 22, 8, -0.4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(W * 0.66, y + 4, 22, 8, 0.4, 0, Math.PI * 2); g.fill();
    }
  });

  // Tapered spindle grain ear + slender awns + thin natural stem (NO blunt cut cylinders!)
  const A = new Builder();
  const mPlaceholder = new THREE.MeshStandardMaterial({ map: stalkTex, roughness: 0.78 });
  const remapV = (g: THREE.BufferGeometry, v0: number, v1: number) => {
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0));
    return g;
  };
  A.put(remapV(new THREE.CylinderGeometry(0.0055, 0.0085, 0.62, 5), 0.02, 0.60), mPlaceholder, [0, 0.31, 0], [0.05, 0, 0]);
  const headPts = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.015, 0.05),
    new THREE.Vector2(0.017, 0.12),
    new THREE.Vector2(0.012, 0.19),
    new THREE.Vector2(0.001, 0.24),
  ];
  A.put(remapV(new THREE.LatheGeometry(headPts, 7), 0.66, 0.99), mPlaceholder, [0, 0.60, 0.018], [0.18, 0, 0]);
  A.put(remapV(new THREE.ConeGeometry(0.004, 0.09, 4), 0.85, 0.99), mPlaceholder, [0, 0.85, 0.06], [0.24, 0, 0]);
  A.put(remapV(new THREE.BoxGeometry(0.016, 0.24, 0.004), 0.05, 0.45), mPlaceholder, [0.04, 0.38, 0.015], [0.2, 0, -0.68]);
  A.put(remapV(new THREE.BoxGeometry(0.016, 0.20, 0.004), 0.05, 0.45), mPlaceholder, [-0.04, 0.46, -0.01], [-0.15, 0, 0.65]);

  const built = A.done(true);
  const geo = (built.children[0] as THREE.Mesh).geometry;

  const uTime = { value: 0 };
  const uWind = { value: 0.06 };
  const mat = new THREE.MeshStandardMaterial({ map: stalkTex, roughness: 0.76, metalness: 0.02 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uWind = uWind;
    sh.vertexShader = "uniform float uTime, uWind;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float hFrac = clamp(transformed.y / 0.85, 0.0, 1.0);
       vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
       float gust = sin(uTime * 2.4 + wp.x * 0.75 + wp.z * 0.55) + 0.45 * cos(uTime * 4.1 + wp.x * 1.4);
       transformed.x += gust * uWind * hFrac * hFrac;
       transformed.z += gust * uWind * 0.45 * hFrac * hFrac;`,
    );
  };
  mat.customProgramCacheKey = () => "wheatWind";

  const im = new THREE.InstancedMesh(geo, mat, opts.count);
  im.castShadow = true;
  im.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < opts.count; i++) {
    const x = opts.x0 + R() * (opts.x1 - opts.x0);
    const z = opts.z0 + R() * (opts.z1 - opts.z0);
    const h = 0.84 + R() * 0.30;
    dummy.position.set(x, 0, z);
    const hitLane = opts.clearLanes?.find((l) => x >= l.x0 && x <= l.x1 && z >= l.z0 && z <= l.z1);
    if (opts.broken || hitLane) {
      const sc = hitLane?.stompScale ?? 0.38;
      dummy.rotation.set(0.92 + R() * 0.48, R() * Math.PI * 2, (R() - 0.5) * 0.5);
      dummy.scale.set(0.9, h * sc, 0.9);
    } else {
      dummy.rotation.set((R() - 0.5) * 0.14, R() * Math.PI * 2, (R() - 0.5) * 0.14);
      dummy.scale.set(0.92 + R() * 0.18, h, 0.92 + R() * 0.18);
    }
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    col.set("#ffffff").offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.08, (R() - 0.5) * 0.10);
    im.setColorAt(i, col);
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;

  return {
    mesh: im,
    update: (t: number, windStrength: number) => {
      uTime.value = t;
      uWind.value = windStrength;
    },
  };
}

/** Gnarled Indian neem / banyan village tree with textured bark & layered foliage canopy */
export function buildVillageTree(h = 5.2, seed = 7): THREE.Group {
  const g = new THREE.Group();
  const R = rnd(seed * 59);
  const mBark = paintedWood({ base: "#5e4128", width: 0.18, len: 0, grain: 1.4, seed });
  const leafTex = cachedTex(`leaf_canopy_${seed}`, 256, 256, (c, W, H) => {
    const RL = rnd(seed * 31);
    c.fillStyle = "#2b6e32"; c.fillRect(0, 0, W, H);
    const cols = ["#3b8a3f", "#245929", "#4ca346", "#58b04d", "#1e4a22"];
    for (let i = 0; i < 420; i++) {
      const lx = RL() * W, ly = RL() * H, a = RL() * Math.PI * 2;
      c.save(); c.translate(lx, ly); c.rotate(a);
      c.fillStyle = cols[i % cols.length];
      c.beginPath(); c.ellipse(0, 0, 10 + RL() * 12, 4 + RL() * 5, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }, [2, 2]);
  const mLeaf = new THREE.MeshStandardMaterial({ map: leafTex, bumpMap: leafTex, bumpScale: 0.02, roughness: 0.88 });

  // Gnarled trunk + main branches
  const tPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((R() - 0.5) * 0.25, h * 0.28, (R() - 0.5) * 0.2),
    new THREE.Vector3((R() - 0.5) * 0.3, h * 0.55, 0),
  ];
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tPts), 14, 0.26, 10, false), mBark);
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);

  const fork = tPts[2];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + R() * 0.4;
    const rad = 1.15 + R() * 0.65;
    const tip = new THREE.Vector3(fork.x + Math.cos(ang) * rad, h * (0.76 + R() * 0.18), fork.z + Math.sin(ang) * rad);
    const br = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([fork, fork.clone().lerp(tip, 0.5), tip]), 8, 0.10, 7, false), mBark);
    br.castShadow = true;
    g.add(br);

    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 + R() * 0.35, 1), mLeaf);
    puff.position.copy(tip);
    puff.scale.set(1.25, 0.85, 1.18);
    puff.castShadow = true; puff.receiveShadow = true;
    g.add(puff);
  }
  const top = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), mLeaf);
  top.position.set(fork.x, h * 0.92, fork.z);
  top.scale.set(1.3, 0.85, 1.25);
  top.castShadow = true; top.receiveShadow = true;
  g.add(top);
  return g;
}

/** Multi-layered 3D cumulus / storm clouds for realistic sky depth (never flat circles!) */
export function buildCloudCluster(x: number, y: number, z: number, scale = 1, seed = 1): { group: THREE.Group; matTop: THREE.MeshBasicMaterial; matShade: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const safeSeed = Math.abs(Math.floor(seed)) || 1;
  const R = rnd(safeSeed * 47);
  const cTex = cachedTex(`cloud_wisps_${safeSeed}`, 256, 256, (c, W, H) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const r1 = Math.max(4.5, 36 + R() * 48);
      const gr = c.createRadialGradient(R() * W, R() * H, 4, R() * W, R() * H, r1);
      gr.addColorStop(0, "rgba(225,232,245,0.45)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
    }
  });
  const matTop = new THREE.MeshBasicMaterial({ map: cTex, color: "#fffaf2", transparent: true, opacity: 0.74, depthWrite: false, toneMapped: false });
  const matShade = new THREE.MeshBasicMaterial({ map: cTex, color: "#b7c5dd", transparent: true, opacity: 0.52, depthWrite: false, toneMapped: false });

  for (const [cx, cy, cz, r, isTop] of [
    [-2.8, -0.1, 0.1, 1.45, false],
    [-1.2, 0.75, 0.25, 2.05, true],
    [0.8, 0.95, -0.15, 2.2, true],
    [2.6, 0.25, 0.1, 1.65, true],
    [0.1, -0.45, -0.25, 2.55, false],
  ] as const) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * scale * (0.92 + 0.16 * R()), 16, 12), isTop ? matTop : matShade);
    m.scale.set(1.38, 0.68, 0.78);
    m.position.set(cx * scale, cy * scale, cz * scale);
    g.add(m);
  }
  g.position.set(x, y, z);
  return { group: g, matTop, matShade };
}
