// Pure f -> CharPose3D acting for all custom 3D textured characters in mirror_field.
// Zero sliding feet during planted stands/walks; hands reach exact 3D prop contacts; quoted lines only trigger lip-sync.
import type { CharPose3D, CharStyle3D, ExprMood } from "./char3d";
import { RIG3D } from "./char3d";
import { KISAAN, PADOSI, VILLAGER_A, VILLAGER_B } from "./cast";
import { WORDS_HI } from "./words_hi";
import { FPS, PLACE_X, shotAt } from "./layout";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const ramp = (f: number, a: number, b: number) => sm((f - a) / Math.max(1, b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t),
];

export const ANKLE_Y = RIG3D.ankleY; // 0.045 m
export const HAND_GRIP_R = 0.044;

function blinkAt(f: number, starts: number[]): number {
  for (const s of starts) {
    const d = f - s;
    if (d >= 0 && d < 4) return [0.6, 1.0, 1.0, 0.45][Math.floor(d)];
  }
  return 0;
}

/** Syllable-driven mouth openness ONLY during quoted character lines! */
function quotedMouthOpen(f: number): number {
  const sec = f / FPS;
  for (const w of WORDS_HI) {
    if (!w.quote || sec < w.a || sec >= w.b) continue;
    const u = (sec - w.a) / Math.max(0.04, w.b - w.a);
    return 0.25 + 0.65 * Math.abs(Math.sin(u * Math.PI * Math.max(1, Math.round(w.w.length / 2.5))));
  }
  return 0;
}

/** Helper to compute exact world-space planted foot positions around a hip [x, z] & body yaw */
function stanceFeet(hx: number, hz: number, turn: number, spread = 0.14): {
  footR: { p: [number, number, number]; heading: number };
  footL: { p: [number, number, number]; heading: number };
} {
  const rx = -Math.cos(turn), rz = Math.sin(turn);
  const fx = Math.sin(turn), fz = Math.cos(turn);
  return {
    footR: { p: [hx + rx * spread + fx * 0.04, ANKLE_Y, hz + rz * spread + fz * 0.04], heading: turn - 0.14 },
    footL: { p: [hx - rx * spread - fx * 0.04, ANKLE_Y, hz - rz * spread - fz * 0.04], heading: turn + 0.16 },
  };
}

/** Character-local [right (+), worldY, forward (+)] converted to set/world [x, y, z] matching char3d basis */
function charLocal(hx: number, hz: number, turn: number, rOff: number, y: number, fOff: number): [number, number, number] {
  const rx = -Math.cos(turn), rz = Math.sin(turn);
  const fx = Math.sin(turn), fz = Math.cos(turn);
  return [hx + rx * rOff + fx * fOff, y, hz + rz * rOff + fz * fOff];
}

/** Neighbor's 2-step planted walk from charpai edge [3.65, -0.45] -> [2.75, -0.25] across f120..f148 */
function padosiWalk(f: number) {
  const f0 = 120, stepF = 14;
  const tau = clamp(f - f0, 0, 2 * stepF);
  const k = f < f0 + stepF ? 0 : f < f0 + 2 * stepF ? 1 : 2;
  const q = k < 2 ? clamp((tau - k * stepF) / stepF) : 1;
  const s = sm(q);
  const R0: [number, number, number] = [3.62, ANKLE_Y, -0.58];
  const R1: [number, number, number] = [2.72, ANKLE_Y, -0.34];
  const L0: [number, number, number] = [3.68, ANKLE_Y, -0.32];
  const L1: [number, number, number] = [2.78, ANKLE_Y, -0.14];

  const swing = (A: [number, number, number], B: [number, number, number], t: number) => {
    const p = mix3(A, B, sm(t));
    p[1] = ANKLE_Y + 0.22 * Math.sin(Math.PI * Math.pow(clamp(t), 0.72));
    return p;
  };
  const footR = k === 0 ? swing(R0, R1, q) : R1;
  const footL = k === 0 ? L0 : k === 1 ? swing(L0, L1, q) : L1;

  const hx = mix(3.65, 2.75, ramp(f, f0, f0 + 2 * stepF));
  const hz = mix(-0.45, -0.25, ramp(f, f0, f0 + 2 * stepF));
  const bob = 0.03 * Math.abs(Math.sin(Math.PI * tau / stepF)) * (1 - ramp(f, f0 + 2 * stepF - 6, f0 + 2 * stepF));
  return { hips: [hx, 0.85 - bob, hz] as [number, number, number], footR, footL, s };
}

/** Farmer KISAAN pose in local set coordinates */
export function kisaanPoseLocal(F: number): CharPose3D {
  const f = Math.floor(F);
  const sh = shotAt(f);
  const blk = blinkAt(f, [28, 224, 804, 1218]);

  // S01 Hook (f0..82) & S04 Silent Tying (f206..315) at mirror #0 (-0.85, -0.55)
  if (sh.id === "S01_hook" || sh.id === "S03_mock" || sh.id === "S04_tie" || sh.id === "S02_laugh") {
    const hx = -0.46, hz = -0.76, turn = -0.76;
    const feet = stanceFeet(hx, hz, turn, 0.13);
    const work = Math.sin(f * 0.22);
    const tieReach = sh.id === "S01_hook" || sh.id === "S04_tie";
    // Stake at [-0.85, -0.55] r=0.042 + hand r=0.044 => contact center distance 0.088 m toward farmer shoulder
    const stakeTouch: [number, number, number] = [-0.802, 1.05 + 0.015 * work, -0.624];
    const mood: ExprMood = f < 45 ? "focus" : f < 206 ? "smirk" : f < 275 ? "focus" : "determined";
    return {
      hips: [hx, 0.87, hz],
      turn,
      lean: [0.05, -0.04],
      headYaw: tieReach ? -0.10 : 0.35,
      headPitch: tieReach ? 0.12 : 0.0,
      ...feet,
      handR: stakeTouch,
      handL: tieReach ? [-0.62, 1.00 - 0.015 * work, -0.46] : charLocal(hx, hz, turn, -0.26, 0.88, 0.16),
      face: { mood, blink: blk, look: [-0.25, 0] },
    };
  }

  // S09 Smile & Hang Yellow Bulb + Tin Bell (f790..898) at corner pole (-2.35, 1.35)
  if (sh.id === "S09_bulb" || sh.id === "S07_taunt" || sh.id === "S08_storm") {
    const hx = -1.85, hz = 1.62, turn = -0.68;
    const feet = stanceFeet(hx, hz, turn, 0.13);
    const reachUp = ramp(f, 822, 858);
    // Pole at [-2.35, 1.35] radius 0.052 + hand r=0.044 => contact center distance 0.098 m
    const handR = mix3(charLocal(hx, hz, turn, 0.25, 0.90, 0.18), [-2.264, 1.68, 1.397], reachUp);
    return {
      hips: [hx, 0.87, hz],
      turn,
      lean: [reachUp * -0.06, reachUp * -0.04],
      headYaw: reachUp > 0.2 ? -0.12 : 0.28,
      headPitch: -0.18 * reachUp,
      ...feet,
      handR,
      handL: charLocal(hx, hz, turn, -0.26, 0.90, 0.16),
      face: { mood: f < 825 ? "smirk" : "determined", blink: blk },
    };
  }

  // S11 Morning Payoff (f1189..1266) next to intact mirror [1.05, -1.65] in morning_final
  const hx = 1.56, hz = -1.42, turn = -0.48;
  const feet = stanceFeet(hx, hz, turn, 0.14);
  return {
    hips: [hx, 0.87, hz],
    turn,
    lean: [0.02, -0.03],
    headYaw: 0.28,
    ...feet,
    handR: [1.131, 1.05, -1.617],
    handL: charLocal(hx, hz, turn, -0.26, 0.90, 0.16),
    face: { mood: "proud", blink: blk, look: [0.1, 0] },
  };
}

/** Neighbor PADOSI pose in local set coordinates */
export function padosiPoseLocal(F: number): CharPose3D {
  const f = Math.floor(F);
  const sh = shotAt(f);
  const blk = blinkAt(f, [138, 610, 1210]);
  const qOpen = quotedMouthOpen(f);

  if (sh.id === "S03_mock" || sh.id === "S02_laugh") {
    const w = padosiWalk(f);
    const turn = mix(-0.85, -0.32, ramp(f, 120, 152));
    const gesture = ramp(f, 152, 166) * (1 - ramp(f, 198, 205));
    const sw = Math.sin(f * 0.45) * (1 - ramp(f, 148, 156));
    return {
      hips: w.hips,
      turn,
      lean: [0.04 * gesture, 0.05 * gesture],
      headYaw: -0.15,
      footR: { p: w.footR, heading: turn - 0.1 },
      footL: { p: w.footL, heading: turn + 0.1 },
      handR: charLocal(w.hips[0], w.hips[2], turn, 0.25 + 0.06 * gesture, 0.90 + 0.28 * gesture, 0.16 + 0.16 * gesture - 0.10 * sw),
      handL: charLocal(w.hips[0], w.hips[2], turn, -0.25 - 0.04 * gesture, 0.89 + 0.14 * gesture, 0.14 + 0.10 * sw),
      face: { mood: f < 145 ? "laugh" : "taunt", blink: blk, mouthOpen: f >= 152 ? qOpen : 0.4 },
    };
  }

  if (sh.id === "S07_taunt" || sh.id === "S08_storm") {
    const hx = 2.75, hz = -0.25, turn = -0.38;
    const feet = stanceFeet(hx, hz, turn, 0.13);
    const sway = Math.sin(f * 0.18) * 0.06;
    return {
      hips: [hx, 0.85, hz],
      turn,
      lean: [0.05, 0.06],
      headYaw: -0.12,
      ...feet,
      handR: charLocal(hx, hz, turn, 0.27, 1.18 + sway, 0.28),
      handL: charLocal(hx, hz, turn, -0.26, 0.90, 0.16),
      face: { mood: "taunt", blink: blk, mouthOpen: qOpen },
    };
  }

  // S11 Morning Payoff: stunned in ruined field on left [-2.45, -1.25]
  const hx = -2.45, hz = -1.25, turn = 0.22;
  const feet = stanceFeet(hx, hz, turn, 0.15);
  return {
    hips: [hx, 0.85, hz],
    turn,
    lean: [-0.04, 0],
    ...feet,
    handR: charLocal(hx, hz, turn, 0.28, 1.18, 0.22),
    handL: charLocal(hx, hz, turn, -0.28, 1.16, 0.22),
    face: { mood: "shock", blink: blk },
  };
}

/** Villager A pose in local set coordinates */
export function villagerAPoseLocal(F: number): CharPose3D {
  const f = Math.floor(F);
  const sh = shotAt(f);
  const blk = blinkAt(f, [96, 755, 1205]);
  const qOpen = quotedMouthOpen(f);

  if (sh.id === "S11_payoff") {
    const hx = -3.75, hz = -1.75, turn = 0.35;
    const feet = stanceFeet(hx, hz, turn, 0.14);
    return {
      hips: [hx, 0.84, hz],
      turn,
      ...feet,
      handR: charLocal(hx, hz, turn, 0.27, 1.24, 0.22),
      handL: charLocal(hx, hz, turn, -0.26, 0.90, 0.16),
      face: { mood: "shock", blink: blk },
    };
  }

  const hx = 2.65, hz = -0.52, turn = -0.42;
  const feet = stanceFeet(hx, hz, turn, 0.13);
  const clap = sh.id === "S08_storm" && f >= 733 ? Math.abs(Math.sin(f * 0.45)) : 0;
  return {
    hips: [hx, 0.84, hz],
    turn,
    lean: [0.05 * Math.sin(f * 0.2), 0],
    ...feet,
    handR: charLocal(hx, hz, turn, 0.24 - 0.16 * clap, 1.06 + 0.08 * clap, 0.28),
    handL: charLocal(hx, hz, turn, -0.24 + 0.16 * clap, 1.06 + 0.08 * clap, 0.28),
    face: { mood: "laugh", blink: blk, mouthOpen: Math.max(qOpen, 0.65) },
  };
}

/** Villager B pose in local set coordinates */
export function villagerBPoseLocal(F: number): CharPose3D {
  const f = Math.floor(F);
  const sh = shotAt(f);
  const blk = blinkAt(f, [104, 768]);
  const hx = 3.25, hz = -0.05, turn = -0.55;
  const feet = stanceFeet(hx, hz, turn, 0.14);
  const clap = sh.id === "S08_storm" && f >= 736 ? Math.abs(Math.sin((f - 3) * 0.45)) : 0;
  return {
    hips: [hx, 0.89, hz],
    turn,
    lean: [-0.04 * Math.sin((f - 3) * 0.22), 0],
    ...feet,
    handR: charLocal(hx, hz, turn, 0.24 - 0.16 * clap, 1.12 + 0.08 * clap, 0.28),
    handL: charLocal(hx, hz, turn, -0.24 + 0.16 * clap, 1.12 + 0.08 * clap, 0.28),
    face: { mood: "laugh", blink: blk, mouthOpen: 0.72 },
  };
}

export interface ActiveChar3D {
  style: CharStyle3D;
  pose: CharPose3D; // in WORLD space (offset by PLACE_X[place])
}

function shiftPoseX(p: CharPose3D, dx: number): CharPose3D {
  return {
    ...p,
    hips: [p.hips[0] + dx, p.hips[1], p.hips[2]],
    footR: { ...p.footR, p: [p.footR.p[0] + dx, p.footR.p[1], p.footR.p[2]] },
    footL: { ...p.footL, p: [p.footL.p[0] + dx, p.footL.p[1], p.footL.p[2]] },
    handR: [p.handR[0] + dx, p.handR[1], p.handR[2]],
    handL: [p.handL[0] + dx, p.handL[1], p.handL[2]],
  };
}

/** Active cast in world space for frame F (pure function of F) */
export function activeCast3D(F: number): ActiveChar3D[] {
  const f = Math.floor(F);
  const sh = shotAt(f);
  const offX = PLACE_X[sh.place];

  if (sh.id === "S05_boars" || sh.id === "S06_birds" || sh.id === "S10_climax") {
    return [];
  }
  if (sh.id === "S01_hook" || sh.id === "S04_tie" || sh.id === "S09_bulb") {
    return [{ style: KISAAN, pose: shiftPoseX(kisaanPoseLocal(f), offX) }];
  }
  if (sh.id === "S02_laugh" || sh.id === "S08_storm") {
    return [
      { style: VILLAGER_A, pose: shiftPoseX(villagerAPoseLocal(f), offX) },
      { style: VILLAGER_B, pose: shiftPoseX(villagerBPoseLocal(f), offX) },
    ];
  }
  if (sh.id === "S03_mock") {
    return [
      { style: KISAAN, pose: shiftPoseX(kisaanPoseLocal(f), offX) },
      { style: PADOSI, pose: shiftPoseX(padosiPoseLocal(f), offX) },
    ];
  }
  if (sh.id === "S07_taunt") {
    return [
      { style: PADOSI, pose: shiftPoseX(padosiPoseLocal(f), offX) },
      { style: VILLAGER_A, pose: shiftPoseX(villagerAPoseLocal(f), offX) },
    ];
  }
  // S11_payoff
  return [
    { style: KISAAN, pose: shiftPoseX(kisaanPoseLocal(f), offX) },
    { style: PADOSI, pose: shiftPoseX(padosiPoseLocal(f), offX) },
    { style: VILLAGER_A, pose: shiftPoseX(villagerAPoseLocal(f), offX) },
  ];
}
