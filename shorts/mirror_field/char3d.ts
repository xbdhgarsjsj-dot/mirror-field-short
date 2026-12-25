// Full Custom 3D Textured Characters (zero 2D stick-limb cards, zero flat boxes).
// Uses Three.js PBR StandardMaterials with procedural woven cotton/khadi/tweed/skin CanvasTextures + bumpMaps,
// articulated 2-bone IK limbs, sculpted 3D hands/feet, draped gamcha/pagdi/bandi, and realistic 3D facial expressions.
import * as THREE from "three";
import { ik2, type V3 } from "../../kit/character/skeleton";
import { fabricPair, skinPair } from "./tex_lib";

export type ExprMood =
  | "focus"      // calm narrowed concentration while tying mirrors
  | "smirk"      // quiet confident knowing smile
  | "laugh"      // wide open village laughter / clapping
  | "taunt"      // skeptical cocked brow + mocking grin
  | "shock"      // wide eyes + dropped jaw (storm / boars scared)
  | "determined" // set jaw + furrowed brows
  | "proud";     // warm relieved smile at dawn

export interface CharFace3D {
  mood: ExprMood;
  blink?: number;       // 0..1
  mouthOpen?: number;   // 0..1 (from voice words or laugh)
  look?: [number, number]; // pupil gaze [-1..1]
  browTilt?: number;    // extra asym/tilt rad
}

export interface CharPose3D {
  hips: V3;             // world metres (approx y = 0.86 standing)
  turn: number;         // body Y yaw (rad, 0 = +z)
  lean?: [number, number]; // torso tilt [x, z] rad
  headYaw?: number;     // head yaw relative to body (rad)
  headPitch?: number;   // head pitch (rad, + = nod down)
  headRoll?: number;
  footR: { p: V3; heading: number; toe?: number };
  footL: { p: V3; heading: number; toe?: number };
  handR: V3;
  handL: V3;
  elbowPoleR?: V3;
  elbowPoleL?: V3;
  kneePoleR?: V3;
  kneePoleL?: V3;
  face: CharFace3D;
}

export interface CharStyle3D {
  id: string;
  height?: number;      // scale factor around 1.66m (default 1.0)
  skinCol: string;
  kurtaCol: string;
  kurtaPattern?: "plain" | "check" | "tweed";
  dhotiCol: string;
  dhotiType?: "dhoti" | "pajama";
  vestCol?: string;     // optional sleeveless bandi/waistcoat
  gamchaCol?: string;   // optional draped shoulder cloth
  gamchaStripe?: string;
  headwear:
    | { t: "pagdi"; color: string; stripe?: string }
    | { t: "cap"; color: string }
    | { t: "hair"; color: string; grey?: boolean };
  mustache?: { color: string; style: "handlebar" | "thick" | "trim" };
  beard?: boolean;
  seed: number;
}

export const RIG3D = {
  spineLen: 0.56,
  shoulderY: 0.48,
  shoulderX: 0.215,
  upperArm: 0.30,
  forearm: 0.27,
  hipY: 0.03,
  hipX: 0.105,
  thigh: 0.42,
  shin: 0.41,
  ankleY: 0.045,
};

export interface SolvedJoints3D {
  hips: THREE.Vector3;
  chest: THREE.Vector3;
  neck: THREE.Vector3;
  head: THREE.Vector3;
  shoulderR: THREE.Vector3;
  shoulderL: THREE.Vector3;
  elbowR: THREE.Vector3;
  elbowL: THREE.Vector3;
  handR: THREE.Vector3;
  handL: THREE.Vector3;
  hipR: THREE.Vector3;
  hipL: THREE.Vector3;
  kneeR: THREE.Vector3;
  kneeL: THREE.Vector3;
  ankleR: THREE.Vector3;
  ankleL: THREE.Vector3;
  front: THREE.Vector3;
  right: THREE.Vector3;
  upDir: THREE.Vector3;
}

const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);

export function solvePose3D(pose: CharPose3D, scale = 1): SolvedJoints3D {
  const S = scale;
  const hips = v3(pose.hips);
  const [lx, lz] = pose.lean ?? [0, 0];
  const upDir = new THREE.Vector3(Math.sin(lx), Math.cos(lx) * Math.cos(lz), Math.sin(lz) * Math.cos(lx)).normalize();
  const front = new THREE.Vector3(Math.sin(pose.turn), 0, Math.cos(pose.turn));
  const right = new THREE.Vector3(-Math.cos(pose.turn), 0, Math.sin(pose.turn));

  const chest = hips.clone().addScaledVector(upDir, RIG3D.shoulderY * S);
  const neck = hips.clone().addScaledVector(upDir, RIG3D.spineLen * S);
  const head = neck.clone().addScaledVector(upDir, 0.17 * S);

  const shoulderR = chest.clone().addScaledVector(right, RIG3D.shoulderX * S);
  const shoulderL = chest.clone().addScaledVector(right, -RIG3D.shoulderX * S);
  const hipBase = hips.clone().addScaledVector(upDir, RIG3D.hipY * S);
  const hipR = hipBase.clone().addScaledVector(right, RIG3D.hipX * S);
  const hipL = hipBase.clone().addScaledVector(right, -RIG3D.hipX * S);

  const down = new THREE.Vector3(0, -0.32, 0);
  const ePoleR = pose.elbowPoleR ? v3(pose.elbowPoleR) : front.clone().multiplyScalar(-0.28).addScaledVector(right, 0.96).add(down);
  const ePoleL = pose.elbowPoleL ? v3(pose.elbowPoleL) : front.clone().multiplyScalar(-0.28).addScaledVector(right, -0.96).add(down);
  const kPoleR = pose.kneePoleR ? v3(pose.kneePoleR) : front.clone().addScaledVector(right, 0.25);
  const kPoleL = pose.kneePoleL ? v3(pose.kneePoleL) : front.clone().addScaledVector(right, -0.25);

  const aR = ik2(shoulderR, v3(pose.handR), RIG3D.upperArm * S, RIG3D.forearm * S, ePoleR);
  const aL = ik2(shoulderL, v3(pose.handL), RIG3D.upperArm * S, RIG3D.forearm * S, ePoleL);
  const lR = ik2(hipR, v3(pose.footR.p), RIG3D.thigh * S, RIG3D.shin * S, kPoleR);
  const lL = ik2(hipL, v3(pose.footL.p), RIG3D.thigh * S, RIG3D.shin * S, kPoleL);

  return {
    hips, chest, neck, head,
    shoulderR, shoulderL, elbowR: aR.joint, elbowL: aL.joint, handR: aR.tip, handL: aL.tip,
    hipR, hipL, kneeR: lR.joint, kneeL: lL.joint, ankleR: lR.tip, ankleL: lL.tip,
    front, right, upDir,
  };
}

// ---------- Material cache ----------
const matCache = new Map<string, THREE.Material>();
function onceMat<T extends THREE.Material>(k: string, fn: () => T): T {
  let m = matCache.get(k);
  if (!m) { m = fn(); matCache.set(k, m); }
  return m as T;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function onceGeo<T extends THREE.BufferGeometry>(k: string, fn: () => T): T {
  let g = geoCache.get(k);
  if (!g) { g = fn(); geoCache.set(k, g); }
  return g as T;
}

function limbSegment(
  parent: THREE.Object3D,
  trash: THREE.BufferGeometry[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  rA: number,
  rB: number,
  mat: THREE.Material,
  capMat?: THREE.Material,
) {
  const dir = b.clone().sub(a);
  const len = Math.max(0.01, dir.length());
  const cylG = new THREE.CylinderGeometry(rB, rA, len, 14, 1);
  trash.push(cylG);
  const mesh = new THREE.Mesh(
    cylG,
    mat,
  );
  mesh.position.copy(a).lerp(b, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  const capGeo = onceGeo("sph12", () => new THREE.SphereGeometry(1, 12, 10));
  const jA = new THREE.Mesh(capGeo, capMat ?? mat);
  jA.position.copy(a); jA.scale.setScalar(rA * 1.02); jA.castShadow = true;
  const jB = new THREE.Mesh(capGeo, capMat ?? mat);
  jB.position.copy(b); jB.scale.setScalar(rB * 1.02); jB.castShadow = true;
  parent.add(jA, jB);
}

/** Sculpted 3D torso lathe geometry with subtle chest/waist taper & fabric drape folds */
function kurtaTorsoGeo(scale: number, seed: number): THREE.BufferGeometry {
  return onceGeo(`kurta_torso_${scale.toFixed(2)}_${seed}`, () => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.001, -0.14 * scale),
      new THREE.Vector2(0.185 * scale, -0.14 * scale),
      new THREE.Vector2(0.175 * scale, -0.02 * scale),
      new THREE.Vector2(0.155 * scale, 0.16 * scale),
      new THREE.Vector2(0.182 * scale, 0.38 * scale),
      new THREE.Vector2(0.175 * scale, 0.50 * scale),
      new THREE.Vector2(0.088 * scale, 0.56 * scale),
      new THREE.Vector2(0.001, 0.56 * scale),
    ];
    const g = new THREE.LatheGeometry(pts, 28);
    // Slightly flatten front-to-back for natural human ribcage & subtle cloth pleats
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ang = Math.atan2(x, z);
      const pleat = y < 0.18 * scale ? 1 + 0.035 * Math.sin(ang * 9 + seed) : 1;
      p.setXYZ(i, x * 1.03 * pleat, y, z * 0.74 * pleat);
    }
    g.computeVertexNormals();
    return g;
  });
}

function vestTorsoGeo(scale: number): THREE.BufferGeometry {
  return onceGeo(`vest_${scale.toFixed(2)}`, () => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.178 * scale, 0.03 * scale),
      new THREE.Vector2(0.164 * scale, 0.18 * scale),
      new THREE.Vector2(0.192 * scale, 0.40 * scale),
      new THREE.Vector2(0.184 * scale, 0.505 * scale),
      new THREE.Vector2(0.105 * scale, 0.545 * scale),
    ];
    const g = new THREE.LatheGeometry(pts, 26, 0.36, Math.PI * 2 - 0.72);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, p.getX(i) * 1.04, p.getY(i), p.getZ(i) * 0.76);
    }
    g.computeVertexNormals();
    return g;
  });
}

function buildHand3D(matSkin: THREE.Material, side: 1 | -1, scale: number): THREE.Group {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(
    onceGeo("palmGeo", () => new THREE.SphereGeometry(0.044, 12, 10)),
    matSkin,
  );
  palm.scale.set(0.88 * scale, 1.12 * scale, 0.58 * scale);
  palm.castShadow = true;
  g.add(palm);
  // Thumb + grouped finger ridge so hand reads 3D in close-ups
  const thumb = new THREE.Mesh(
    onceGeo("thumbGeo", () => new THREE.CapsuleGeometry(0.013, 0.032, 4, 8)),
    matSkin,
  );
  thumb.position.set(side * 0.034 * scale, 0.006 * scale, 0.018 * scale);
  thumb.rotation.z = side * -0.55;
  thumb.castShadow = true;
  const fingers = new THREE.Mesh(
    onceGeo("fingersGeo", () => new THREE.CapsuleGeometry(0.028, 0.036, 4, 10)),
    matSkin,
  );
  fingers.position.set(0, -0.042 * scale, 0.008 * scale);
  fingers.scale.set(1.05 * scale, 1 * scale, 0.62 * scale);
  fingers.castShadow = true;
  g.add(thumb, fingers);
  return g;
}

function buildFoot3D(matShoe: THREE.Material, matSkin: THREE.Material, scale: number): THREE.Group {
  const g = new THREE.Group();
  // Traditional mojari / leather rural sandal with sole + curved front toe + strap
  const sole = new THREE.Mesh(
    onceGeo("soleGeo", () => new THREE.CapsuleGeometry(0.042, 0.13, 6, 12)),
    matShoe,
  );
  sole.rotation.x = Math.PI / 2;
  sole.position.set(0, -0.018 * scale, 0.055 * scale);
  sole.scale.set(0.98 * scale, 1 * scale, 0.65 * scale);
  sole.castShadow = true; sole.receiveShadow = true;

  const upper = new THREE.Mesh(
    onceGeo("upperFoot", () => new THREE.SphereGeometry(0.043, 12, 8)),
    matSkin,
  );
  upper.position.set(0, 0.005 * scale, 0.035 * scale);
  upper.scale.set(0.9 * scale, 0.65 * scale, 1.45 * scale);
  upper.castShadow = true;

  const strap = new THREE.Mesh(
    onceGeo("strapGeo", () => new THREE.TorusGeometry(0.042, 0.01, 6, 14, Math.PI)),
    matShoe,
  );
  strap.position.set(0, 0.004 * scale, 0.068 * scale);
  strap.scale.setScalar(scale);
  strap.castShadow = true;
  g.add(sole, upper, strap);
  return g;
}

function buildHead3D(
  sty: CharStyle3D,
  face: CharFace3D,
  matSkin: THREE.Material,
  scale: number,
  trash: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  const s = scale;

  // Cranium + subtle jaw taper
  const skull = new THREE.Mesh(
    onceGeo("skull3d", () => {
      const sg = new THREE.SphereGeometry(0.138, 28, 22);
      const p = sg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const jaw = y < 0 ? 1 - Math.abs(y / 0.14) * 0.16 : 1.02;
        const fwd = y < -0.04 && z > 0 ? 1.08 : 1.0;
        p.setXYZ(i, x * 0.92 * jaw, y * 1.14, z * 0.98 * fwd);
      }
      sg.computeVertexNormals();
      return sg;
    }),
    matSkin,
  );
  skull.castShadow = true;
  skull.receiveShadow = true;
  skull.scale.setScalar(s);
  g.add(skull);

  // Ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(onceGeo("earGeo", () => new THREE.SphereGeometry(0.028, 10, 8)), matSkin);
    ear.position.set(side * 0.125 * s, 0.005 * s, -0.005 * s);
    ear.scale.set(0.45 * s, 1.05 * s, 0.72 * s);
    ear.castShadow = true;
    g.add(ear);
  }

  // Sculpted 3D Nose (bridge + tip)
  const nose = new THREE.Mesh(onceGeo("noseGeo", () => new THREE.ConeGeometry(0.023, 0.068, 10)), matSkin);
  nose.position.set(0, -0.004 * s, 0.138 * s);
  nose.rotation.x = 0.42;
  nose.scale.set(0.85 * s, s, 0.92 * s);
  nose.castShadow = true;
  const noseTip = new THREE.Mesh(onceGeo("noseTipGeo", () => new THREE.SphereGeometry(0.019, 10, 8)), matSkin);
  noseTip.position.set(0, -0.022 * s, 0.148 * s);
  noseTip.scale.set(1.05 * s, 0.85 * s, 0.9 * s);
  g.add(nose, noseTip);

  // Expression parameters
  const blink = Math.min(1, Math.max(0, face.blink ?? 0));
  const look = face.look ?? [0, 0];
  let browL = 0, browR = 0, browAngL = 0, browAngR = 0;
  let eyeOpen = 1.0 - blink * 0.92;
  let mouthW = 0.055, mouthOpen = face.mouthOpen ?? 0, smileCurve = 0;

  if (face.mood === "focus") {
    browL = -0.008; browR = -0.008; browAngL = -0.14; browAngR = 0.14;
    eyeOpen *= 0.86; smileCurve = -0.002;
  } else if (face.mood === "smirk") {
    browL = 0.012; browR = -0.003; browAngL = 0.08; browAngR = -0.05;
    eyeOpen *= 0.92; smileCurve = 0.012; mouthOpen = Math.max(mouthOpen, 0.04);
  } else if (face.mood === "laugh") {
    browL = 0.022; browR = 0.022; browAngL = 0.14; browAngR = -0.14;
    eyeOpen *= 0.45; smileCurve = 0.018; mouthW = 0.072; mouthOpen = Math.max(mouthOpen, 0.72);
  } else if (face.mood === "taunt") {
    browL = 0.024; browR = -0.010; browAngL = 0.22; browAngR = 0.18;
    eyeOpen *= 0.82; smileCurve = 0.008; mouthOpen = Math.max(mouthOpen, 0.18);
  } else if (face.mood === "shock") {
    browL = 0.032; browR = 0.032; browAngL = 0.18; browAngR = -0.18;
    eyeOpen = Math.max(0.1, 1.25 * (1 - blink * 0.8)); mouthW = 0.048; mouthOpen = Math.max(mouthOpen, 0.88);
  } else if (face.mood === "determined") {
    browL = -0.014; browR = -0.014; browAngL = -0.26; browAngR = 0.26;
    eyeOpen *= 0.84; smileCurve = -0.004;
  } else if (face.mood === "proud") {
    browL = 0.014; browR = 0.014; browAngL = 0.1; browAngR = -0.1;
    eyeOpen *= 0.94; smileCurve = 0.016; mouthW = 0.068; mouthOpen = Math.max(mouthOpen, 0.22);
  }

  const mSclera = onceMat("sclera", () => new THREE.MeshStandardMaterial({ color: "#f6f2eb", roughness: 0.25 }));
  const mIris = onceMat("irisDark", () => new THREE.MeshStandardMaterial({ color: "#2b1910", roughness: 0.18 }));
  const mPupil = onceMat("pupil", () => new THREE.MeshBasicMaterial({ color: "#0b0807" }));
  const mSpec = onceMat("eyeSpec", () => new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
  const browColor = sty.headwear.t === "hair" ? sty.headwear.color : "#231a16";
  const mBrow = onceMat(`brow_${browColor}`, () => new THREE.MeshStandardMaterial({ color: browColor, roughness: 0.82 }));

  // Sculpted 3D Eyes + Eyelids + Brows
  for (const side of [-1, 1] as const) {
    const ex = side * 0.046 * s, ey = 0.022 * s, ez = 0.118 * s;
    const eyeball = new THREE.Mesh(onceGeo("eyeSphere", () => new THREE.SphereGeometry(0.021, 14, 12)), mSclera);
    eyeball.position.set(ex, ey, ez);
    eyeball.scale.set(1.0 * s, Math.max(0.18, Math.min(1.15, eyeOpen)) * s, 0.82 * s);
    g.add(eyeball);

    if (eyeOpen > 0.22) {
      const gx = look[0] * 0.007 * s, gy = look[1] * 0.005 * s;
      const iris = new THREE.Mesh(onceGeo("irisGeo", () => new THREE.SphereGeometry(0.011, 12, 10)), mIris);
      iris.position.set(ex + gx, ey + gy, ez + 0.014 * s);
      iris.scale.set(s, s, 0.5 * s);
      const pupil = new THREE.Mesh(onceGeo("pupilGeo", () => new THREE.SphereGeometry(0.006, 10, 8)), mPupil);
      pupil.position.set(ex + gx, ey + gy, ez + 0.018 * s);
      pupil.scale.set(s, s, 0.4 * s);
      const glint = new THREE.Mesh(onceGeo("glintGeo", () => new THREE.SphereGeometry(0.0026, 6, 6)), mSpec);
      glint.position.set(ex + gx + 0.004 * s, ey + gy + 0.004 * s, ez + 0.020 * s);
      g.add(iris, pupil, glint);
    }

    // Upper eyelid fold
    const lid = new THREE.Mesh(
      onceGeo("lidGeo", () => new THREE.SphereGeometry(0.0225, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      matSkin,
    );
    lid.position.set(ex, ey + 0.002 * s, ez);
    lid.rotation.x = -0.35 + (1 - Math.min(1, eyeOpen)) * 1.15;
    lid.scale.set(1.04 * s, s, 0.88 * s);
    g.add(lid);

    // Sculpted 3D Brow
    const brow = new THREE.Mesh(onceGeo("browGeo", () => new THREE.CapsuleGeometry(0.0065, 0.034, 4, 8)), mBrow);
    brow.position.set(ex, ey + (0.034 + (side < 0 ? browL : browR)) * s, ez + 0.014 * s);
    brow.rotation.z = Math.PI / 2 + (side < 0 ? browAngL : browAngR) + (face.browTilt ?? 0);
    brow.scale.setScalar(s);
    brow.castShadow = true;
    g.add(brow);
  }

  // Sculpted 3D Mouth + Lips + Teeth + Tongue
  const my = -0.068 * s, mz = 0.122 * s;
  const mLip = onceMat(`lip_${sty.seed}`, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(sty.skinCol).lerp(new THREE.Color("#7d3834"), 0.42), roughness: 0.65 }));
  const mCavity = onceMat("mouthCavity", () => new THREE.MeshBasicMaterial({ color: "#3d1216" }));
  const mTeeth = onceMat("teethWhite", () => new THREE.MeshStandardMaterial({ color: "#f7f1e3", roughness: 0.35 }));
  const mTongue = onceMat("tonguePink", () => new THREE.MeshStandardMaterial({ color: "#c9666a", roughness: 0.6 }));

  const gap = mouthOpen * 0.028 * s;
  if (mouthOpen > 0.08) {
    const cav = new THREE.Mesh(onceGeo("cavGeo", () => new THREE.SphereGeometry(0.026, 12, 10)), mCavity);
    cav.position.set(0, my - gap * 0.15, mz - 0.004 * s);
    cav.scale.set((mouthW / 0.05) * s, Math.max(0.25, mouthOpen) * 0.9 * s, 0.55 * s);
    g.add(cav);
    if (face.mood === "laugh" || face.mood === "proud" || face.mood === "taunt" || mouthOpen > 0.35) {
      const teeth = new THREE.Mesh(onceGeo("teethGeo", () => new THREE.BoxGeometry(0.036, 0.011, 0.012)), mTeeth);
      teeth.position.set(0, my + gap * 0.32, mz + 0.004 * s);
      teeth.scale.setScalar(s);
      g.add(teeth);
    }
    if (mouthOpen > 0.45) {
      const tongue = new THREE.Mesh(onceGeo("tongueGeo", () => new THREE.SphereGeometry(0.014, 10, 8)), mTongue);
      tongue.position.set(0, my - gap * 0.42, mz + 0.002 * s);
      tongue.scale.set(1.2 * s, 0.55 * s, 0.9 * s);
      g.add(tongue);
    }
  }
  const uLip = new THREE.Mesh(onceGeo("lipGeo", () => new THREE.CapsuleGeometry(0.0055, 0.038, 4, 8)), mLip);
  uLip.position.set(0, my + 0.004 * s + gap * 0.45, mz + 0.007 * s);
  uLip.rotation.z = Math.PI / 2;
  uLip.scale.set(s, (mouthW / 0.055) * s, s);
  const lLip = new THREE.Mesh(onceGeo("lipGeo", () => new THREE.CapsuleGeometry(0.0058, 0.036, 4, 8)), mLip);
  lLip.position.set(0, my - 0.005 * s - gap * 0.65 - smileCurve * 0.3 * s, mz + 0.006 * s);
  lLip.rotation.z = Math.PI / 2;
  lLip.scale.set(s, (mouthW / 0.055) * s, s);
  g.add(uLip, lLip);

  // Moustache / Beard
  if (sty.mustache) {
    const mMus = onceMat(`mus_${sty.mustache.color}`, () => new THREE.MeshStandardMaterial({ color: sty.mustache.color, roughness: 0.85 }));
    for (const side of [-1, 1] as const) {
      const w = sty.mustache.style === "handlebar" ? 0.042 : sty.mustache.style === "thick" ? 0.034 : 0.028;
      const r = sty.mustache.style === "thick" ? 0.011 : 0.008;
      const pts = [
        new THREE.Vector3(0, my + 0.022 * s, mz + 0.012 * s),
        new THREE.Vector3(side * w * 0.55 * s, my + 0.021 * s, mz + 0.014 * s),
        new THREE.Vector3(side * w * s, my + (sty.mustache.style === "handlebar" ? 0.028 : 0.012) * s, mz + 0.006 * s),
      ];
      const musG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r * s, 6, false);
      trash.push(musG);
      const mus = new THREE.Mesh(musG, mMus);
      mus.castShadow = true;
      g.add(mus);
    }
  }
  if (sty.beard) {
    const mBeard = onceMat(`beard_${sty.seed}`, () => new THREE.MeshStandardMaterial({ color: "#2b211c", roughness: 0.9 }));
    const beard = new THREE.Mesh(onceGeo("beardGeo", () => new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)), mBeard);
    beard.position.set(0, -0.042 * s, 0.028 * s);
    beard.scale.set(0.95 * s, 0.98 * s, 0.92 * s);
    beard.castShadow = true;
    g.add(beard);
  }

  // Headwear (textured Pagdi Turban, Cap, or Sculpted Hair)
  if (sty.headwear.t === "pagdi") {
    const pPair = fabricPair(sty.headwear.color, sty.seed + 30, {
      stripeCol: sty.headwear.stripe,
      stripePos: sty.headwear.stripe ? [0.22, 0.78] : undefined,
      rep: [3, 1],
    });
    const mPagdi = onceMat(`pagdi_${sty.seed}`, () => new THREE.MeshStandardMaterial({
      map: pPair.map, bumpMap: pPair.bump, bumpScale: 0.008, roughness: 0.85,
    }));
    const crown = new THREE.Mesh(onceGeo("pagdiCrown", () => new THREE.SphereGeometry(0.146, 22, 16)), mPagdi);
    crown.position.set(0, 0.068 * s, -0.008 * s);
    crown.scale.set(1.02 * s, 0.76 * s, 1.04 * s);
    crown.castShadow = true;
    g.add(crown);

    // Wrapped cloth folds around forehead & temple
    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(
        onceGeo(`pagdiCoil_${i}`, () => new THREE.TorusGeometry(0.138 - i * 0.008, 0.030, 10, 28)),
        mPagdi,
      );
      coil.position.set(0, (0.042 + i * 0.028) * s, -0.006 * s);
      coil.rotation.set(Math.PI / 2 + (i % 2 ? 0.14 : -0.14), (i - 1.5) * 0.12, 0);
      coil.scale.set(1.0 * s, 1.04 * s, 0.92 * s);
      coil.castShadow = true;
      g.add(coil);
    }
    // Side knot & loose cloth tail
    const tailPts = [
      new THREE.Vector3(-0.08 * s, 0.03 * s, -0.11 * s),
      new THREE.Vector3(-0.11 * s, -0.06 * s, -0.13 * s),
      new THREE.Vector3(-0.10 * s, -0.15 * s, -0.12 * s),
    ];
    const tailG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 12, 0.026 * s, 8, false);
    trash.push(tailG);
    const tail = new THREE.Mesh(tailG, mPagdi);
    tail.scale.set(1, 1, 0.45);
    tail.castShadow = true;
    g.add(tail);
  } else {
    const hCol = sty.headwear.color;
    const hPair = fabricPair(hCol, sty.seed + 44, { weaveStrength: 0.3, rep: [2, 2] });
    const mHair = onceMat(`hair3d_${hCol}_${sty.seed}`, () => new THREE.MeshStandardMaterial({
      map: hPair.map, bumpMap: hPair.bump, bumpScale: 0.012, roughness: 0.88,
    }));
    const cap = new THREE.Mesh(onceGeo("hairCap3d", () => new THREE.SphereGeometry(0.142, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)), mHair);
    cap.position.set(0, 0.024 * s, -0.012 * s);
    cap.rotation.x = -0.18;
    cap.scale.set(0.96 * s, 1.06 * s, 1.02 * s);
    cap.castShadow = true;
    g.add(cap);
    // Sideburns / back hair lock
    const back = new THREE.Mesh(onceGeo("hairBack", () => new THREE.CylinderGeometry(0.13, 0.105, 0.12, 16, 1, false, Math.PI * 0.58, Math.PI * 0.84)), mHair);
    back.position.set(0, -0.015 * s, -0.016 * s);
    back.scale.setScalar(s);
    g.add(back);

    if (sty.headwear.t === "cap") {
      const cPair = fabricPair(sty.headwear.color, sty.seed + 51, { pattern: "tweed", rep: [2, 2] });
      const mCap = onceMat(`cap_${sty.seed}`, () => new THREE.MeshStandardMaterial({ map: cPair.map, bumpMap: cPair.bump, bumpScale: 0.006, roughness: 0.82 }));
      const dome = new THREE.Mesh(onceGeo("capDome", () => new THREE.SphereGeometry(0.148, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45)), mCap);
      dome.position.set(0, 0.056 * s, -0.005 * s);
      dome.rotation.x = -0.12;
      dome.scale.set(0.98 * s, 0.86 * s, 1.06 * s);
      dome.castShadow = true;
      g.add(dome);
    }
  }

  return g;
}

export function buildChar3D(pose: CharPose3D, sty: CharStyle3D): { group: THREE.Group; joints: SolvedJoints3D } {
  const s = sty.height ?? 1.0;
  const g = new THREE.Group();
  const trash: THREE.BufferGeometry[] = [];
  const jt = solvePose3D(pose, s);

  const skinP = skinPair(sty.skinCol, sty.seed);
  const matSkin = onceMat(`skinMat_${sty.skinCol}_${sty.seed}`, () => new THREE.MeshStandardMaterial({
    map: skinP.map, bumpMap: skinP.bump, bumpScale: 0.002, roughness: 0.68, metalness: 0.02,
  }));

  const kPair = fabricPair(sty.kurtaCol, sty.seed, { pattern: sty.kurtaPattern ?? "plain", rep: [2, 2] });
  const matKurta = onceMat(`kurta_${sty.id}`, () => new THREE.MeshStandardMaterial({
    map: kPair.map, bumpMap: kPair.bump, bumpScale: 0.007, roughness: 0.86,
  }));

  const dPair = fabricPair(sty.dhotiCol, sty.seed + 7, { stripeCol: "#8a2c24", stripePos: sty.dhotiType === "dhoti" ? [0.06] : undefined, rep: [2, 2] });
  const matDhoti = onceMat(`dhoti_${sty.id}`, () => new THREE.MeshStandardMaterial({
    map: dPair.map, bumpMap: dPair.bump, bumpScale: 0.008, roughness: 0.88,
  }));

  const matShoe = onceMat(`shoe_${sty.seed}`, () => new THREE.MeshStandardMaterial({ color: "#4f2c18", roughness: 0.62 }));

  // Torso orientation matrix from spine + body yaw
  const up = jt.upDir.clone();
  const fProj = jt.front.clone().addScaledVector(up, -jt.front.dot(up)).normalize();
  const rProj = new THREE.Vector3().crossVectors(up, fProj).normalize();
  const torsoQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rProj, up, fProj));

  const torsoGroup = new THREE.Group();
  torsoGroup.position.copy(jt.hips);
  torsoGroup.quaternion.copy(torsoQ);

  // Sculpted 3D Kurta + Collar + Placket + Buttons + Pocket
  const kurta = new THREE.Mesh(kurtaTorsoGeo(s, sty.seed), matKurta);
  kurta.castShadow = true; kurta.receiveShadow = true;
  torsoGroup.add(kurta);

  // Nehru collar + placket + horn buttons
  const collar = new THREE.Mesh(
    onceGeo(`collar_${s.toFixed(2)}`, () => new THREE.CylinderGeometry(0.088 * s, 0.098 * s, 0.05 * s, 20, 1, true)),
    matKurta,
  );
  collar.position.set(0, 0.56 * s, 0.008 * s);
  collar.castShadow = true;
  torsoGroup.add(collar);

  const mBtn = onceMat("hornBtn", () => new THREE.MeshStandardMaterial({ color: "#3b2416", roughness: 0.35 }));
  for (let b = 0; b < 3; b++) {
    const btn = new THREE.Mesh(onceGeo("btnGeo", () => new THREE.CylinderGeometry(0.011, 0.011, 0.008, 10)), mBtn);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, (0.47 - b * 0.068) * s, 0.145 * s);
    btn.scale.setScalar(s);
    torsoGroup.add(btn);
  }

  // Optional tweed/cotton sleeveless Bandi Vest
  if (sty.vestCol) {
    const vPair = fabricPair(sty.vestCol, sty.seed + 19, { pattern: "tweed", rep: [2, 2] });
    const matVest = onceMat(`vest_${sty.id}`, () => new THREE.MeshStandardMaterial({
      map: vPair.map, bumpMap: vPair.bump, bumpScale: 0.009, roughness: 0.85,
    }));
    const vest = new THREE.Mesh(vestTorsoGeo(s), matVest);
    vest.castShadow = true; vest.receiveShadow = true;
    torsoGroup.add(vest);
  }

  // Optional woven Gamcha draped across left shoulder
  if (sty.gamchaCol) {
    const gPair = fabricPair(sty.gamchaCol, sty.seed + 25, {
      pattern: "check",
      stripeCol: sty.gamchaStripe ?? "#a82d24",
      rep: [1, 3],
    });
    const matGamcha = onceMat(`gamcha_${sty.id}`, () => new THREE.MeshStandardMaterial({
      map: gPair.map, bumpMap: gPair.bump, bumpScale: 0.008, roughness: 0.86, side: THREE.DoubleSide,
    }));
    const gPts = [
      new THREE.Vector3(-0.14 * s, 0.16 * s, 0.155 * s),
      new THREE.Vector3(-0.13 * s, 0.42 * s, 0.145 * s),
      new THREE.Vector3(-0.12 * s, 0.545 * s, 0.0),
      new THREE.Vector3(-0.12 * s, 0.40 * s, -0.145 * s),
      new THREE.Vector3(-0.13 * s, 0.10 * s, -0.155 * s),
    ];
    const gStripGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gPts), 24, 0.042 * s, 8, false);
    trash.push(gStripGeo);
    const gStrip = new THREE.Mesh(gStripGeo, matGamcha);
    gStrip.scale.set(1.25, 1, 0.36);
    gStrip.castShadow = true;
    torsoGroup.add(gStrip);
  }

  // Dhoti waist wrap / tucked pleats at pelvis
  const waist = new THREE.Mesh(
    onceGeo(`waist_${s.toFixed(2)}`, () => new THREE.SphereGeometry(0.185 * s, 20, 14)),
    matDhoti,
  );
  waist.position.set(0, -0.01 * s, 0);
  waist.scale.set(1.08, 0.82, 0.82);
  waist.castShadow = true; waist.receiveShadow = true;
  torsoGroup.add(waist);

  // Neck cylinder bridging torso and head
  const neckMesh = new THREE.Mesh(
    onceGeo(`neck_${s.toFixed(2)}`, () => new THREE.CylinderGeometry(0.056 * s, 0.064 * s, 0.14 * s, 14)),
    matSkin,
  );
  neckMesh.position.set(0, 0.59 * s, 0.005 * s);
  neckMesh.castShadow = true;
  torsoGroup.add(neckMesh);
  g.add(torsoGroup);

  // Articulated 3D Arms: sleeved upper arm + bare forearm + sculpted hand
  for (const [side, sh, el, ha] of [
    [1, jt.shoulderR, jt.elbowR, jt.handR],
    [-1, jt.shoulderL, jt.elbowL, jt.handL],
  ] as const) {
    const midFore = el.clone().lerp(ha, 0.35);
    limbSegment(g, trash, sh, el, 0.056 * s, 0.048 * s, matKurta);
    limbSegment(g, trash, el, midFore, 0.046 * s, 0.042 * s, matKurta);
    limbSegment(g, trash, midFore, ha, 0.036 * s, 0.031 * s, matSkin);
    const hand = buildHand3D(matSkin, side, s);
    hand.position.copy(ha);
    const fDir = ha.clone().sub(el).normalize();
    hand.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), fDir);
    g.add(hand);
  }

  // Articulated 3D Legs: dhoti/pajama thighs + lower leg + sculpted 3D sandals
  for (const [hip, knee, ankle, footSpec] of [
    [jt.hipR, jt.kneeR, jt.ankleR, pose.footR],
    [jt.hipL, jt.kneeL, jt.ankleL, pose.footL],
  ] as const) {
    const isDhoti = (sty.dhotiType ?? "dhoti") === "dhoti";
    limbSegment(g, trash, hip, knee, (isDhoti ? 0.095 : 0.078) * s, (isDhoti ? 0.072 : 0.062) * s, matDhoti);
    if (isDhoti) {
      const midShin = knee.clone().lerp(ankle, 0.48);
      limbSegment(g, trash, knee, midShin, 0.066 * s, 0.052 * s, matDhoti);
      limbSegment(g, trash, midShin, ankle, 0.044 * s, 0.036 * s, matSkin);
    } else {
      limbSegment(g, trash, knee, ankle, 0.058 * s, 0.045 * s, matDhoti);
    }
    const foot = buildFoot3D(matShoe, matSkin, s);
    foot.position.copy(ankle);
    foot.rotation.set(footSpec.toe ?? 0, footSpec.heading, 0, "YXZ");
    g.add(foot);
  }

  // Sculpted 3D Head & Expressive Face
  const headGroup = buildHead3D(sty, pose.face, matSkin, s, trash);
  headGroup.position.copy(jt.head);
  const headYaw = pose.turn + (pose.headYaw ?? 0);
  const headEuler = new THREE.Euler(pose.headPitch ?? 0, headYaw, pose.headRoll ?? 0, "YXZ");
  headGroup.quaternion.setFromEuler(headEuler);
  g.add(headGroup);

  g.userData.trash = trash;
  return { group: g, joints: jt };
}

export function disposeChar3D(g: THREE.Object3D) {
  for (const b of (g.userData.trash ?? []) as { dispose: () => void }[]) b.dispose();
}
