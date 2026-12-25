// Richly textured 3D sets for mirror_field (zero flat boxes, zero empty horizons).
// Places (200m apart along +X):
//   field_noon      (x =   0): Blazing noon wheat field + 12 tilted mirrors + neighbor's charpai & village huts + neem trees
//   forest_raids    (x = 200): Moonlit forest edge / dawn bird raid + broken barbed fence + crow-perched scarecrow + wild boars
//   dusk_storm      (x = 400): Dusk taunt -> dust storm -> 2 shattered mirrors -> farmer smiles & hangs yellow bulb + tin bell
//   midnight_climax (x = 600): Midnight field + swinging bulb/bell + dozens of glowing mirror eye-reflections + fleeing boars
//   morning_final   (x = 800): Morning split reveal: ravaged neighbor fields vs intact golden mirror field
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { paintedWood, paintedStone } from "../../kit/painted_wood";
import {
  buildBird, buildBulbAndBell, buildCharpai, buildCloudCluster,
  buildMirrorStake, buildScarecrow, buildShatteredMirror, buildVillageHut,
  buildVillageTree, buildWheatField, buildWildBoar, buildBarbedFence,
  type BulbBellHandle, type MirrorStakeHandle, type WildBoarHandle,
} from "./props_village";
import { plowedSoilPair } from "./tex_lib";

export type PlaceKey = "field_noon" | "forest_raids" | "dusk_storm" | "midnight_climax" | "morning_final";

export const PLACE_X: Record<PlaceKey, number> = {
  field_noon: 0,
  forest_raids: 200,
  dusk_storm: 400,
  midnight_climax: 600,
  morning_final: 800,
};

export interface SetAnimState {
  t: number;
  wind: number;          // 0.04 calm .. 0.24 storm
  stormCrash: number;    // 0 = standing, 1 = 2 mirrors shattered
  bulbOn: number;        // 0..1 visibility/glow of yellow bulb + bell
  bulbSwing: number;     // rad swing amplitude
  bellSwing: number;     // rad swing amplitude
  eyeDance: number;      // 0..1 dancing glowing mirror reflections at midnight
  boars: { pos: [number, number, number]; yaw: number; phase: number; scared: boolean; visible: boolean }[];
  birdsActive: number;   // 0..1 flock circling intensity
  dustK: number;         // 0..1 storm dust intensity
}

export interface MirrorSets {
  groups: Record<PlaceKey, THREE.Group>;
  noonMirrors: MirrorStakeHandle[];
  duskMirrors: MirrorStakeHandle[];
  duskBrokenMirrors: THREE.Group[];
  duskBulbBell: BulbBellHandle;
  midMirrors: MirrorStakeHandle[];
  midBulbBell: BulbBellHandle;
  midEyeSprites: THREE.Sprite[];
  midBoars: WildBoarHandle[];
  raidBoars: WildBoarHandle[];
  update: (place: PlaceKey, anim: SetAnimState) => void;
}

function groundPatch(w: number, d: number, base: string, seed: number, trampled = false, rep: [number, number] = [8, 8]) {
  const sp = plowedSoilPair(base, seed, rep, trampled);
  const mat = new THREE.MeshStandardMaterial({
    map: sp.map, bumpMap: sp.bump, bumpScale: trampled ? 0.024 : 0.018, roughness: 0.94,
  });
  const geo = new THREE.PlaneGeometry(w, d, 32, 32);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    // Gentle organic agricultural earth undulation (keeps character walk area around y=0..0.03)
    const distCenter = Math.hypot(x, z);
    const edgeLift = Math.max(0, (distCenter - 10) * 0.06);
    const micro = 0.015 * Math.sin(x * 0.9 + seed) * Math.cos(z * 0.8);
    pos.setY(i, edgeLift + micro);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/** Raised earthen mud bund (medh) + scattered dirt clods framing fields */
function buildFieldBunds(x0: number, x1: number, z0: number, z1: number, seed: number) {
  const g = new THREE.Group();
  const sp = plowedSoilPair("#785231", seed, [4, 1]);
  const mat = new THREE.MeshStandardMaterial({ map: sp.map, bumpMap: sp.bump, bumpScale: 0.018, roughness: 0.95 });
  const A = new Builder();
  A.cyl(0.24, x1 - x0 + 0.4, mat, (x0 + x1) / 2, 0.06, z0, [0, 0, Math.PI / 2], 10);
  A.cyl(0.24, x1 - x0 + 0.4, mat, (x0 + x1) / 2, 0.06, z1, [0, 0, Math.PI / 2], 10);
  A.cyl(0.24, z1 - z0 + 0.4, mat, x0, 0.06, (z0 + z1) / 2, [Math.PI / 2, 0, 0], 10);
  A.cyl(0.24, z1 - z0 + 0.4, mat, x1, 0.06, (z0 + z1) / 2, [Math.PI / 2, 0, 0], 10);
  g.add(A.done(true));
  return g;
}

/** Horizon backdrop: smooth rolling hills & dense distant neem/forest tree line so sky never hits a flat void */
function buildVillageHorizon(g: THREE.Group, seed: number, withHuts = true) {
  const mHill = paintedStone({ base: "#62734d", metres: 22, cracks: 2, seed });
  const mFarHill = paintedStone({ base: "#748269", metres: 28, cracks: 1, seed: seed + 3 });
  for (let i = 0; i < 9; i++) {
    const ang = -Math.PI * 0.94 + (i / 8) * Math.PI * 0.88;
    const dist = 32 + (i % 3) * 8;
    const x = Math.cos(ang) * dist * 1.18;
    const z = Math.sin(ang) * dist - 5;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      i % 2 ? mHill : mFarHill,
    );
    dome.position.set(x, -0.35, z);
    dome.rotation.y = i * 0.4;
    dome.scale.set(11.5 + (i % 3) * 3.0, 2.3 + (i % 4) * 0.65, 7.5 + (i % 2) * 2.0);
    g.add(dome);
  }

  // Perimeter trees along field edges & behind village
  const treeCoords: [number, number, number, number][] = [
    [-11.5, -13.5, 5.6, seed + 1],
    [-4.8, -15.2, 6.2, seed + 2],
    [4.6, -14.8, 5.4, seed + 3],
    [11.8, -12.6, 5.8, seed + 4],
    [-12.2, -4.5, 4.9, seed + 5],
    [12.4, -3.2, 5.2, seed + 6],
  ];
  for (const [tx, tz, th, ts] of treeCoords) {
    const tr = buildVillageTree(th, ts);
    tr.position.set(tx, 0, tz);
    g.add(tr);
  }

  if (withHuts) {
    const h1 = buildVillageHut({ w: 4.8, h: 2.7, d: 3.8, wallCol: "#e3c79b", seed: seed + 10 });
    h1.position.set(7.4, 0, -3.8);
    h1.rotation.y = -0.58;
    const h2 = buildVillageHut({ w: 4.2, h: 2.5, d: 3.4, wallCol: "#d4b387", seed: seed + 14 });
    h2.position.set(-8.6, 0, -7.8);
    h2.rotation.y = 0.48;
    g.add(h1, h2);
  }
}

const eyeGlowTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,252,210,1)");
    gr.addColorStop(0.24, "rgba(255,208,65,0.92)");
    gr.addColorStop(0.55, "rgba(255,145,24,0.32)");
    gr.addColorStop(1, "rgba(255,120,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

const dustTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, "rgba(218,176,120,0.68)");
    gr.addColorStop(0.55, "rgba(186,144,94,0.28)");
    gr.addColorStop(1, "rgba(165,125,80,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

const MIRROR_COORDS: [number, number, number, number, number][] = [
  // [x, z, tiltX, tiltY, tiltZ]
  [-0.85, -0.55, -0.14, 0.22, 0.05],
  [0.95, -0.85, -0.12, -0.25, -0.04],
  [-2.35, -1.65, -0.16, 0.34, 0.06],
  [0.10, -2.15, -0.15, 0.06, -0.05],
  [2.25, -2.45, -0.12, -0.32, 0.04],
  [-3.20, -3.50, -0.18, 0.38, 0.03],
  [-1.25, -3.85, -0.14, 0.16, -0.06],
  [1.15, -4.15, -0.16, -0.18, 0.05],
  [3.05, -4.55, -0.12, -0.40, -0.04],
  [-2.10, -5.60, -0.15, 0.25, 0.03],
  [0.45, -5.90, -0.14, -0.08, -0.05],
  [2.35, -6.20, -0.16, -0.28, 0.04],
];

export function buildAllMirrorSets(root: THREE.Group): MirrorSets {
  const groups = {} as Record<PlaceKey, THREE.Group>;
  const mk = (k: PlaceKey) => {
    const g = new THREE.Group();
    g.position.set(PLACE_X[k], 0, 0);
    root.add(g);
    groups[k] = g;
    return g;
  };

  const wheatAnimators: { update: (t: number, w: number) => void }[] = [];
  const cloudPacks: { group: THREE.Group; matTop: THREE.MeshBasicMaterial; matShade: THREE.MeshBasicMaterial; baseX: number; spd: number }[] = [];

  const addClouds = (g: THREE.Group, seed: number, topCol: string, shadeCol: string) => {
    for (const [cx, cy, cz, sc, sp] of [
      [-18, 15, -34, 1.35, 0.18],
      [-2, 18, -42, 1.65, 0.12],
      [16, 14, -36, 1.25, 0.22],
    ] as const) {
      const cl = buildCloudCluster(cx, cy, cz, sc, Math.abs(seed + Math.round(cx)) + 17);
      cl.matTop.color.set(topCol);
      cl.matShade.color.set(shadeCol);
      g.add(cl.group);
      cloudPacks.push({ ...cl, baseX: cx, spd: sp });
    }
  };

  // ==================== 1. FIELD_NOON (x = 0) ====================
  const gNoon = mk("field_noon");
  gNoon.add(groundPatch(46, 46, "#785332", 1, false, [10, 10]));
  gNoon.add(buildFieldBunds(-5.6, 3.8, -8.8, 2.2, 2));
  // Dusty village footpath on right leading to neighbor's charpai
  const pathMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 16),
    new THREE.MeshStandardMaterial({ map: plowedSoilPair("#a47f54", 4, [2, 6], true).map, roughness: 0.94 }),
  );
  pathMesh.rotation.x = -Math.PI / 2;
  pathMesh.position.set(5.6, 0.012, -1.0);
  pathMesh.receiveShadow = true;
  gNoon.add(pathMesh);

  const wheatNoon = buildWheatField({ x0: -5.3, x1: 3.5, z0: -8.5, z1: 1.8, count: 1650, seed: 11 });
  gNoon.add(wheatNoon.mesh);
  wheatAnimators.push(wheatNoon);

  const noonMirrors = MIRROR_COORDS.map(([x, z, tx, ty, tz], i) => {
    const m = buildMirrorStake(10 + i, { h: 1.32, tiltX: tx, tiltY: ty, tiltZ: tz });
    m.group.position.set(x, 0, z);
    gNoon.add(m.group);
    return m;
  });

  // Neighbor's woven charpai + shade tree + wooden crates
  const charpai = buildCharpai();
  charpai.position.set(4.5, 0, -0.8);
  charpai.rotation.y = -0.35;
  gNoon.add(charpai);
  const shadeTree = buildVillageTree(5.2, 15);
  shadeTree.position.set(6.2, 0, -2.1);
  gNoon.add(shadeTree);

  buildVillageHorizon(gNoon, 10, true);
  addClouds(gNoon, 10, "#fffdf6", "#b8cbe3");

  // ==================== 2. FOREST_RAIDS (x = 200) ====================
  const gRaid = mk("forest_raids");
  gRaid.add(groundPatch(46, 46, "#5e432a", 21, true, [10, 10]));
  gRaid.add(buildFieldBunds(-5.6, 4.2, -5.0, 3.2, 22));
  const wheatRaid = buildWheatField({
    x0: -5.2, x1: 3.8, z0: -4.6, z1: 2.8, count: 950, seed: 23,
    clearLanes: [{ x0: -2.9, x1: 2.6, z0: -4.6, z1: 2.2, stompScale: 0.22 }],
  });
  const wheatTrampled = buildWheatField({ x0: -4.6, x1: 3.2, z0: -2.2, z1: 2.4, count: 420, seed: 25, broken: true });
  gRaid.add(wheatRaid.mesh, wheatTrampled.mesh);
  wheatAnimators.push(wheatRaid, wheatTrampled);

  const fence = buildBarbedFence(10.5, 6);
  fence.position.set(-0.6, 0, -4.6);
  gRaid.add(fence);

  const scarecrow = buildScarecrow();
  scarecrow.group.position.set(-1.35, 0, -0.85);
  scarecrow.group.rotation.y = Math.PI - 0.18;
  gRaid.add(scarecrow.group);

  // Dense dark forest border behind fence
  for (let i = 0; i < 8; i++) {
    const t = buildVillageTree(5.6 + (i % 3) * 0.9, 30 + i);
    t.position.set(-9.5 + i * 2.7, 0, -8.5 - (i % 2) * 2.4);
    gRaid.add(t);
  }
  buildVillageHorizon(gRaid, 25, false);
  addClouds(gRaid, 25, "#ffebd4", "#6e7ea6");

  // 5 3D Wild Boars raiding from forest
  const raidBoars: WildBoarHandle[] = [];
  for (let i = 0; i < 5; i++) {
    const b = buildWildBoar(40 + i);
    b.group.position.set(-2.4 + i * 1.15, 0, -4.2 + (i % 2) * 1.2);
    gRaid.add(b.group);
    raidBoars.push(b);
  }

  // Flock of 24 animated sparrows swooping over wheat
  const raidBirds: { g: THREE.Group; flap: (ph: number) => void; base: [number, number, number]; rad: number; spd: number; ph: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const bd = buildBird("sparrow", 0.9 + (i % 3) * 0.18);
    const bx = -3.8 + (i % 6) * 1.45, by = 0.75 + (i % 4) * 0.48, bz = -3.2 + Math.floor(i / 6) * 1.4;
    bd.group.position.set(bx, by, bz);
    gRaid.add(bd.group);
    raidBirds.push({ g: bd.group, flap: bd.flap, base: [bx, by, bz], rad: 0.45 + (i % 3) * 0.25, spd: 3.4 + (i % 5) * 0.5, ph: i * 0.7 });
  }

  // ==================== 3. DUSK_STORM (x = 400) ====================
  const gDusk = mk("dusk_storm");
  gDusk.add(groundPatch(46, 46, "#6b492c", 41, false, [10, 10]));
  gDusk.add(buildFieldBunds(-5.6, 3.8, -8.8, 2.2, 42));
  const wheatDusk = buildWheatField({
    x0: -5.3, x1: 3.5, z0: -8.5, z1: 1.8, count: 1650, seed: 43,
    clearLanes: [{ x0: -1.65, x1: 1.55, z0: -1.85, z1: 1.85, stompScale: 0.22 }],
  });
  gDusk.add(wheatDusk.mesh);
  wheatAnimators.push(wheatDusk);

  const duskMirrors = MIRROR_COORDS.map(([x, z, tx, ty, tz], i) => {
    const m = buildMirrorStake(50 + i, { h: 1.32, tiltX: tx, tiltY: ty, tiltZ: tz });
    m.group.position.set(x, 0, z);
    gDusk.add(m.group);
    return m;
  });
  // First 2 foreground mirrors have shattered counterparts for storm crash!
  const duskBrokenMirrors = [0, 1].map((idx) => {
    const [x, z] = MIRROR_COORDS[idx];
    const br = buildShatteredMirror(90 + idx);
    br.position.set(x, 0, z);
    br.visible = false;
    gDusk.add(br);
    return br;
  });

  const duskBulbBell = buildBulbAndBell();
  duskBulbBell.group.position.set(-2.35, 0, 1.35);
  duskBulbBell.group.rotation.y = 0.25;
  duskBulbBell.bulbMat.emissiveIntensity = 2.6;
  duskBulbBell.pointLight.intensity = 9.0;
  duskBulbBell.group.visible = false;
  gDusk.add(duskBulbBell.group);

  const charpaiDusk = buildCharpai();
  charpaiDusk.position.set(4.5, 0, -0.8);
  charpaiDusk.rotation.y = -0.35;
  gDusk.add(charpaiDusk);
  buildVillageHorizon(gDusk, 40, true);
  addClouds(gDusk, 40, "#857a8f", "#3e3a52");

  // Swirling storm dust puffs
  const duskDust: THREE.Sprite[] = [];
  const dt = dustTex();
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dt, transparent: true, opacity: 0, depthWrite: false }));
    sp.position.set(-4 + (i % 6) * 1.6, 0.55 + (i % 3) * 0.45, -3 + Math.floor(i / 6) * 1.8);
    sp.scale.setScalar(1.4 + (i % 3) * 0.45);
    gDusk.add(sp);
    duskDust.push(sp);
  }

  // ==================== 4. MIDNIGHT_CLIMAX (x = 600) ====================
  const gMid = mk("midnight_climax");
  gMid.add(groundPatch(46, 46, "#563b24", 61, false, [10, 10]));
  gMid.add(buildFieldBunds(-5.6, 3.8, -8.8, 2.2, 62));
  const wheatMid = buildWheatField({
    x0: -5.3, x1: 3.5, z0: -8.5, z1: 1.8, count: 1650, seed: 63,
    clearLanes: [{ x0: -2.9, x1: 2.8, z0: -7.5, z1: 1.85, stompScale: 0.28 }],
  });
  gMid.add(wheatMid.mesh);
  wheatAnimators.push(wheatMid);

  // Skip indices 0,1 (already broken in storm!) or place 10 intact + 2 broken for visual continuity!
  const midMirrors: MirrorStakeHandle[] = [];
  MIRROR_COORDS.forEach(([x, z, tx, ty, tz], i) => {
    if (i < 2) {
      const br = buildShatteredMirror(120 + i);
      br.position.set(x, 0, z);
      gMid.add(br);
    } else {
      const m = buildMirrorStake(70 + i, { h: 1.32, tiltX: tx, tiltY: ty, tiltZ: tz });
      m.group.position.set(x, 0, z);
      gMid.add(m.group);
      midMirrors.push(m);
    }
  });

  const midBulbBell = buildBulbAndBell();
  midBulbBell.group.position.set(-2.35, 0, 1.35);
  midBulbBell.group.rotation.y = 0.25;
  gMid.add(midBulbBell.group);

  // Dozens of glowing predator-eye light reflections dancing across mirrors & wheat at midnight!
  const midEyeSprites: THREE.Sprite[] = [];
  const eTex = eyeGlowTex();
  for (let i = 0; i < 20; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: eTex, color: "#ffd85e", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, toneMapped: false,
    }));
    const mc = MIRROR_COORDS[2 + (i % 10)];
    sp.position.set(mc[0] + (i >= 10 ? 0.26 : -0.18), 0.92 + (i % 3) * 0.22, mc[1] + 0.14);
    sp.scale.setScalar(0.55);
    gMid.add(sp);
    midEyeSprites.push(sp);
  }

  // 6 3D Wild Boars entering midnight field -> terror-stricken -> fleeing!
  const midBoars: WildBoarHandle[] = [];
  for (let i = 0; i < 6; i++) {
    const b = buildWildBoar(80 + i);
    b.group.position.set(-2.8 + i * 1.1, 0, -4.5);
    gMid.add(b.group);
    midBoars.push(b);
  }
  buildVillageHorizon(gMid, 60, true);
  addClouds(gMid, 60, "#6d88c4", "#2a3c6b");

  // ==================== 5. MORNING_FINAL (x = 800) ====================
  const gMorn = mk("morning_final");
  // Left half: ravaged trampled neighbor field; Right half: intact golden mirror field!
  const soilLeft = groundPatch(22, 42, "#543a24", 81, true, [6, 10]);
  soilLeft.position.set(-11, 0, 0);
  const soilRight = groundPatch(24, 42, "#785332", 82, false, [6, 10]);
  soilRight.position.set(11, 0, 0);
  gMorn.add(soilLeft, soilRight);
  gMorn.add(buildFieldBunds(-0.4, 7.6, -8.8, 2.2, 83));
  gMorn.add(buildFieldBunds(-8.6, -0.8, -8.8, 2.2, 84));

  const wheatMornDestroyed = buildWheatField({ x0: -8.3, x1: -1.1, z0: -8.2, z1: 1.8, count: 520, seed: 85, broken: true });
  const wheatMornIntact = buildWheatField({ x0: 0.0, x1: 7.2, z0: -8.4, z1: 1.8, count: 1650, seed: 86, broken: false });
  gMorn.add(wheatMornDestroyed.mesh, wheatMornIntact.mesh);
  wheatAnimators.push(wheatMornDestroyed, wheatMornIntact);

  MIRROR_COORDS.slice(2).forEach(([x, z, tx, ty, tz], i) => {
    const m = buildMirrorStake(110 + i, { h: 1.32, tiltX: tx, tiltY: ty, tiltZ: tz });
    m.group.position.set(x + 3.4, 0, z);
    m.glassMat.emissiveIntensity = 0.25;
    gMorn.add(m.group);
  });
  const mornBulbBell = buildBulbAndBell();
  mornBulbBell.group.position.set(1.15, 0, 1.35);
  mornBulbBell.bulbMat.emissiveIntensity = 0.25;
  mornBulbBell.pointLight.intensity = 0;
  mornBulbBell.halo.visible = false;
  gMorn.add(mornBulbBell.group);

  buildVillageHorizon(gMorn, 80, true);
  addClouds(gMorn, 80, "#fffef8", "#afc4e0");

  // ==================== UPDATE PER FRAME ====================
  const update = (place: PlaceKey, anim: SetAnimState) => {
    const t = anim.t;
    for (const w of wheatAnimators) w.update(t, anim.wind);

    for (const cl of cloudPacks) {
      cl.group.position.x = cl.baseX + Math.sin(t * cl.spd) * 1.8;
    }

    // Noon mirror sun-glints
    if (place === "field_noon") {
      noonMirrors.forEach((m, i) => {
        const sway = Math.sin(t * 1.6 + i * 0.7) * 0.02;
        m.head.rotation.set(m.baseTilt[0] + sway, m.baseTilt[1], m.baseTilt[2]);
        m.glassMat.emissive.set("#fff2b0");
        m.glassMat.emissiveIntensity = 0.22 + 0.18 * Math.max(0, Math.sin(t * 2.5 + i * 1.1));
      });
    }

    // Forest raids: boars & birds
    if (place === "forest_raids") {
      scarecrow.crowWings.forEach((cw, i) => {
        cw.position.y = (i === 0 ? 2.13 : 1.56) + Math.sin(t * 2.8 + i) * 0.015;
        cw.rotation.z = Math.sin(t * 2.1 + i * 1.4) * 0.08;
      });
      raidBoars.forEach((b, i) => {
        const z = -4.8 + ((t * 1.1 + i * 0.55) % 4.5);
        b.group.position.set(-2.4 + i * 1.15, 0, z);
        b.group.rotation.y = 0.15 * Math.sin(t + i);
        b.setPose(t * 8.5 + i * 1.3, 0.22, false);
      });
      raidBirds.forEach((bd) => {
        bd.g.visible = anim.birdsActive > 0.05;
        if (!bd.g.visible) return;
        const a = t * bd.spd + bd.ph;
        bd.g.position.set(
          bd.base[0] + Math.cos(a) * bd.rad,
          bd.base[1] + Math.sin(a * 1.5) * 0.22 * anim.birdsActive,
          bd.base[2] + Math.sin(a) * bd.rad,
        );
        bd.g.rotation.y = -a + Math.PI / 2;
        bd.flap(t * 16 + bd.ph);
      });
    }

    // Dusk storm: wind, mirror crash, dust swirls, bulb install
    if (place === "dusk_storm") {
      const crashed = anim.stormCrash > 0.5;
      duskMirrors.forEach((m, i) => {
        if (i < 2) m.group.visible = !crashed;
        const gust = Math.sin(t * 5.2 + i * 0.9) * anim.wind * 1.4;
        m.head.rotation.set(m.baseTilt[0] + gust, m.baseTilt[1] + gust * 0.6, m.baseTilt[2]);
        m.glassMat.emissiveIntensity = 0.04;
      });
      duskBrokenMirrors.forEach((b) => { b.visible = crashed; });

      duskDust.forEach((sp, i) => {
        const mat = sp.material as THREE.SpriteMaterial;
        mat.opacity = anim.dustK * (0.45 + 0.25 * Math.sin(t * 4 + i));
        sp.position.x = -5 + ((t * 5.5 + i * 1.3) % 11);
      });

      duskBulbBell.group.visible = anim.bulbOn > 0.05;
      if (duskBulbBell.group.visible) {
        duskBulbBell.bulbMat.emissiveIntensity = 2.8 * anim.bulbOn;
        duskBulbBell.pointLight.intensity = 10 * anim.bulbOn;
        duskBulbBell.halo.visible = anim.bulbOn > 0.2;
        duskBulbBell.bulbPivot.rotation.z = Math.sin(t * 3.4) * anim.bulbSwing;
        duskBulbBell.bellPivot.rotation.z = Math.sin(t * 4.1 + 0.6) * anim.bellSwing;
      }
    }

    // Midnight climax: swinging bulb + tin bell + dancing glowing mirror eyes + panicked fleeing boars!
    if (place === "midnight_climax") {
      midBulbBell.bulbPivot.rotation.z = Math.sin(t * 4.8) * anim.bulbSwing;
      midBulbBell.bulbPivot.rotation.x = Math.cos(t * 3.3) * anim.bulbSwing * 0.4;
      midBulbBell.bellPivot.rotation.z = Math.sin(t * 6.4 + 0.5) * anim.bellSwing;
      midBulbBell.clapper.rotation.z = Math.sin(t * 9.5) * anim.bellSwing * 1.6;
      const flicker = 3.2 + 0.6 * Math.sin(t * 14);
      midBulbBell.bulbMat.emissiveIntensity = flicker * anim.bulbOn;
      midBulbBell.pointLight.intensity = 14.5 * anim.bulbOn;

      midMirrors.forEach((m, i) => {
        const wag = Math.sin(t * 4.6 + i * 0.75) * (0.08 + anim.wind * 0.85);
        m.head.rotation.set(m.baseTilt[0] + wag * 0.6, m.baseTilt[1] + wag, m.baseTilt[2]);
        const flash = Math.pow(Math.max(0, Math.sin(t * 7.2 + i * 1.35)), 2);
        m.glassMat.emissive.set("#ffd954");
        m.glassMat.emissiveIntensity = 0.25 + 2.4 * anim.eyeDance * flash;
      });

      midEyeSprites.forEach((sp, i) => {
        const mat = sp.material as THREE.SpriteMaterial;
        const pulse = Math.pow(Math.max(0, Math.sin(t * 7.5 + i * 1.15)), 2);
        mat.opacity = anim.eyeDance * (0.25 + 0.75 * pulse);
        sp.scale.setScalar(0.42 + 0.36 * pulse);
        const mc = MIRROR_COORDS[2 + (i % 10)];
        sp.position.x = mc[0] + (i >= 10 ? 0.22 : -0.18) + Math.sin(t * 5.2 + i) * 0.14 * anim.eyeDance;
        sp.position.y = 0.90 + (i % 3) * 0.20 + Math.cos(t * 4.8 + i) * 0.08 * anim.eyeDance;
      });

      midBoars.forEach((b, i) => {
        const st = anim.boars[i];
        if (!st || !st.visible) { b.group.visible = false; return; }
        b.group.visible = true;
        b.group.position.set(...st.pos);
        b.group.rotation.y = st.yaw;
        b.setPose(st.phase, 0, st.scared);
      });
    }
  };

  return {
    groups,
    noonMirrors,
    duskMirrors,
    duskBrokenMirrors,
    duskBulbBell,
    midMirrors,
    midBulbBell,
    midEyeSprites,
    midBoars,
    raidBoars,
    update,
  };
}
