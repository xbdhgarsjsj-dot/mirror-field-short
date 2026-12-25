// Timeline, word-anchored dynamic camera paths, world animation state & Hinglish caption cards.
import type { PlaceKey, SetAnimState } from "./sets";
export { PLACE_X } from "./sets";
import type { TimeMood } from "./lights_village";
import { buildCaptionCards, WORDS_HI } from "./words_hi";

export const FPS = 30;
export const FRAMES = 1267; // 42.23 s @ 30 fps (42.085 s voice + crisp 0.15 s tail)
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const CAPTION_CARDS = buildCaptionCards(FPS);

export type ShotDef = {
  id: string;
  a: number;
  b: number;
  place: PlaceKey;
  mood: TimeMood;
  label: string;
};

/** 11 shots => 10 exact hard cuts aligned to sentence starts in words_hi.ts! */
export const SHOTS: ShotDef[] = [
  { id: "S01_hook", a: 0, b: 82, place: "field_noon", mood: "noon", label: "S01 Blazing Noon Mirror Hook" },
  { id: "S02_laugh", a: 83, b: 115, place: "field_noon", mood: "noon", label: "S02 Village Laughter" },
  { id: "S03_mock", a: 116, b: 205, place: "field_noon", mood: "noon", label: "S03 Neighbor Charpai Mockery" },
  { id: "S04_tie", a: 206, b: 315, place: "field_noon", mood: "noon", label: "S04 Silent Tilted Mirror Craft" },
  { id: "S05_boars", a: 316, b: 438, place: "forest_raids", mood: "night_boar", label: "S05 Night Wild Boar Raid" },
  { id: "S06_birds", a: 439, b: 579, place: "forest_raids", mood: "dawn_birds", label: "S06 Dawn Birds & Scarecrow Crows" },
  { id: "S07_taunt", a: 580, b: 668, place: "dusk_storm", mood: "dusk_storm", label: "S07 Dusk Taunt" },
  { id: "S08_storm", a: 669, b: 789, place: "dusk_storm", mood: "dusk_storm", label: "S08 Storm Crash & Clap" },
  { id: "S09_bulb", a: 790, b: 898, place: "dusk_storm", mood: "dusk_storm", label: "S09 Smile & Yellow Bulb + Bell" },
  { id: "S10_climax", a: 899, b: 1188, place: "midnight_climax", mood: "midnight_bulb", label: "S10 Midnight Glowing Mirror Eyes" },
  { id: "S11_payoff", a: 1189, b: 1266, place: "morning_final", mood: "morning_final", label: "S11 Morning Ruined vs Safe Field" },
];

export const CUTS: number[] = SHOTS.slice(1).map((s) => s.a);

export function shotAt(F: number): ShotDef {
  const f = Math.max(0, Math.min(FRAMES - 1, Math.floor(F)));
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    if (f >= SHOTS[i].a) return SHOTS[i];
  }
  return SHOTS[0];
}

export type CamLocal = {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  roll: number;
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const ramp = (f: number, a: number, b: number) => sm((f - a) / Math.max(1, b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t),
];

function seg(f: number, keys: { f: number; pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number }[]): CamLocal {
  if (f <= keys[0].f) return { pos: keys[0].pos, target: keys[0].target, fov: keys[0].fov, roll: keys[0].roll };
  const last = keys[keys.length - 1];
  if (f >= last.f) return { pos: last.pos, target: last.target, fov: last.fov, roll: last.roll };
  for (let i = 0; i < keys.length - 1; i++) {
    const A = keys[i], B = keys[i + 1];
    if (f >= A.f && f <= B.f) {
      const k = sm((f - A.f) / Math.max(1, B.f - A.f));
      return {
        pos: lerp3(A.pos, B.pos, k),
        target: lerp3(A.target, B.target, k),
        fov: lerp(A.fov, B.fov, k),
        roll: lerp(A.roll, B.roll, k),
      };
    }
  }
  return { pos: last.pos, target: last.target, fov: last.fov, roll: last.roll };
}

/** Dynamic word-anchored camera framings (continuous movement, chest height, clear faces above subtitle band). */
export function camLocal(F: number): CamLocal {
  const f = Math.max(0, Math.min(FRAMES - 1, Math.floor(F)));
  const sh = shotAt(f);

  switch (sh.id) {
    case "S01_hook":
      // f0 already moving! Push in on farmer + mirror #0 -> macro mirror glint before f40 -> orbit pull-out across wheat
      return seg(f, [
        { f: 0, pos: [-0.08, 1.36, 1.65], target: [-0.62, 1.34, -0.60], fov: 86, roll: 0 },
        { f: 34, pos: [-0.36, 1.24, 0.85], target: [-0.72, 1.22, -0.58], fov: 80, roll: -2 },
        { f: 60, pos: [-0.55, 1.18, 0.45], target: [-0.84, 1.12, -0.54], fov: 82, roll: 2 },
        { f: 82, pos: [0.35, 1.56, 2.25], target: [-0.35, 1.25, -1.60], fov: 88, roll: 0 },
      ]);

    case "S02_laugh":
      // Cut >= 25 deg view shift toward laughing villagers by courtyard path
      return seg(f, [
        { f: 83, pos: [4.20, 1.28, 2.15], target: [2.85, 1.34, -0.35], fov: 86, roll: -2 },
        { f: 115, pos: [3.65, 1.24, 1.45], target: [2.75, 1.36, -0.35], fov: 82, roll: 2 },
      ]);

    case "S03_mock":
      // Cut back from wide courtyard side to neighbor rising from charpai and stepping up to taunt
      return seg(f, [
        { f: 116, pos: [2.30, 1.18, 1.85], target: [3.80, 1.22, -0.50], fov: 88, roll: 0 },
        { f: 152, pos: [2.05, 1.26, 1.55], target: [2.80, 1.38, -0.25], fov: 85, roll: -1.5 },
        { f: 205, pos: [2.35, 1.30, 1.12], target: [2.75, 1.42, -0.25], fov: 82, roll: 1.5 },
      ]);

    case "S04_tie":
      // Cut cleanly across to farmer MCU -> tight macro of hands tying tilted mirror stake
      return seg(f, [
        { f: 206, pos: [-0.15, 1.40, 1.15], target: [-0.55, 1.38, -0.62], fov: 82, roll: 0 },
        { f: 245, pos: [-0.28, 1.22, 0.72], target: [-0.74, 1.18, -0.58], fov: 78, roll: -2 },
        { f: 285, pos: [-0.68, 1.14, 0.54], target: [-0.84, 1.10, -0.54], fov: 76, roll: 2 },
        { f: 315, pos: [0.05, 1.25, 1.25], target: [-0.75, 1.24, -0.50], fov: 84, roll: 0 },
      ]);

    case "S05_boars":
      // Moonlit forest_raids: clear view over trampled raid lane showing charging wild boar herd
      return seg(f, [
        { f: 316, pos: [1.55, 1.38, 1.45], target: [-0.35, 0.48, -2.90], fov: 90, roll: -2 },
        { f: 380, pos: [0.65, 1.28, 0.85], target: [-0.35, 0.46, -2.20], fov: 86, roll: 2 },
        { f: 438, pos: [-0.25, 1.22, 1.10], target: [-0.25, 0.48, -1.75], fov: 86, roll: 0 },
      ]);

    case "S06_birds":
      // Dawn birds swirling over wheat -> shot-through broken fence onto crow-perched scarecrow!
      return seg(f, [
        { f: 439, pos: [2.45, 1.45, 2.55], target: [-1.10, 1.15, -1.50], fov: 88, roll: 0 },
        { f: 500, pos: [-0.45, 1.05, -5.85], target: [-1.25, 1.55, -0.95], fov: 84, roll: 2 },
        { f: 540, pos: [-0.85, 1.65, -2.85], target: [-1.32, 1.88, -0.85], fov: 80, roll: -2 },
        { f: 579, pos: [-1.05, 1.82, -2.35], target: [-1.32, 1.98, -0.85], fov: 78, roll: 0 },
      ]);

    case "S07_taunt":
      // Dusk storm gathering: neighbor mocking against storm clouds
      return seg(f, [
        { f: 580, pos: [2.15, 1.24, 1.65], target: [2.75, 1.40, -0.25], fov: 86, roll: -3 },
        { f: 632, pos: [2.30, 1.28, 1.05], target: [2.75, 1.46, -0.25], fov: 82, roll: 2 },
        { f: 668, pos: [2.48, 1.32, 0.85], target: [2.75, 1.48, -0.25], fov: 80, roll: 3 },
      ]);

    case "S08_storm": {
      // Storm wind slams 2 mirrors down clearly visible in cleared pocket (f708..f728!) -> whip to laughing villagers
      const shake = (f >= 708 && f <= 718) ? Math.sin(f * 2.9) * 0.08 * (1 - (f - 708) / 10) : 0;
      const base = seg(f, [
        { f: 669, pos: [-1.45, 1.28, 1.45], target: [-0.05, 0.68, -0.72], fov: 88, roll: 4 },
        { f: 712, pos: [0.25, 1.18, 0.95], target: [-0.08, 0.34, -0.72], fov: 84, roll: -3 },
        { f: 732, pos: [1.45, 1.22, 1.95], target: [2.80, 1.34, -0.35], fov: 86, roll: 0 },
        { f: 789, pos: [2.05, 1.28, 1.35], target: [2.80, 1.38, -0.35], fov: 82, roll: 2 },
      ]);
      return { ...base, pos: [base.pos[0] + shake, base.pos[1] + shake * 0.5, base.pos[2]] };
    }

    case "S09_bulb":
      // Farmer smiles calmly -> hangs & ignites yellow bulb + tin bell on corner bamboo post
      return seg(f, [
        { f: 790, pos: [-1.35, 1.44, 2.38], target: [-1.85, 1.52, 1.62], fov: 80, roll: 0 },
        { f: 822, pos: [-1.15, 1.48, 2.65], target: [-1.95, 1.72, 1.50], fov: 84, roll: -2 },
        { f: 862, pos: [-1.05, 1.72, 2.85], target: [-1.80, 2.02, 1.35], fov: 82, roll: 1.5 },
        { f: 898, pos: [-0.75, 1.52, 3.25], target: [-1.75, 1.85, 1.25], fov: 88, roll: 0 },
      ]);

    case "S10_climax":
      // Midnight climax: boars sneak -> gust hits bulb & tin bell -> 20 mirror predator eyes dance -> boars flee in terror!
      return seg(f, [
        { f: 899, pos: [1.35, 0.86, 0.65], target: [-0.35, 0.62, -3.50], fov: 90, roll: 0 },
        { f: 960, pos: [0.55, 0.84, 0.15], target: [-0.25, 0.66, -2.50], fov: 86, roll: -2 },
        { f: 985, pos: [-0.85, 1.75, 2.65], target: [-1.65, 2.05, 1.35], fov: 82, roll: 2 },
        { f: 1045, pos: [-2.85, 1.45, 2.55], target: [0.35, 1.05, -2.40], fov: 96, roll: -2 },
        { f: 1095, pos: [2.25, 1.38, 1.95], target: [-1.05, 1.25, -1.60], fov: 92, roll: 2 },
        { f: 1125, pos: [0.85, 1.28, 0.55], target: [-0.35, 0.50, -3.40], fov: 88, roll: -3 },
        { f: 1188, pos: [1.65, 1.38, 1.20], target: [-0.45, 0.58, -5.20], fov: 92, roll: 0 },
      ]);

    case "S11_payoff":
      // Morning payoff: wide pan across trampled ruined neighbor field (stunned villagers) -> intact golden field + proud farmer (clear of bulb pole!)
      return seg(f, [
        { f: 1189, pos: [-3.10, 1.48, 2.60], target: [-3.10, 1.32, -1.50], fov: 90, roll: 0 },
        { f: 1228, pos: [0.35, 1.48, 2.55], target: [1.10, 1.38, -1.45], fov: 88, roll: 0 },
        { f: 1266, pos: [1.95, 1.38, 1.85], target: [1.34, 1.36, -1.48], fov: 84, roll: 0 },
      ]);
  }
}

/** Deterministic world animation state at frame F */
export function animAt(F: number): SetAnimState {
  const f = Math.max(0, Math.min(FRAMES - 1, Math.floor(F)));
  const t = f / FPS;

  const isStorm = f >= 669 && f <= 789;
  const isClimaxWind = f >= 976 && f <= 1165;
  const wind = isStorm ? 0.22 : isClimaxWind ? 0.16 : 0.055;

  // Boars during S10_climax (f899..1188)
  const boars: SetAnimState["boars"] = [];
  if (f >= 899 && f <= 1188) {
    const enterK = ramp(f, 899, 975);
    const panicK = ramp(f, 1114, 1188);
    const scared = f >= 1015;
    for (let i = 0; i < 6; i++) {
      const bx = -2.4 + i * 0.96;
      const startZ = -6.2 - (i % 2) * 0.7;
      const stopZ = -2.2 - (i % 2) * 0.55;
      const z = panicK > 0.01 ? lerp(stopZ, -9.2, panicK) : lerp(startZ, stopZ, enterK);
      const turnProgress = clamp01((f - 1114) / 10);
      const yaw = lerp(0.08 * Math.sin(i), Math.PI + (i - 2.5) * 0.12, turnProgress);
      const stride = f < 976 ? t * 7.5 + i : f >= 1114 ? t * 18.0 + i * 0.8 : 0.4 * Math.sin(t * 10 + i);
      boars.push({
        pos: [bx, 0, z],
        yaw,
        phase: stride,
        scared,
        visible: true,
      });
    }
  }

  return {
    t,
    wind,
    stormCrash: f >= 708 ? 1 : 0,
    bulbOn: f >= 858 ? 1 : f >= 840 ? ramp(f, 840, 858) : 0,
    bulbSwing: f >= 976 && f <= 1188 ? 0.34 : 0.08,
    bellSwing: f >= 976 && f <= 1188 ? 0.44 : 0.06,
    eyeDance: f >= 982 && f <= 1188 ? ramp(f, 982, 1005) : 0,
    boars,
    birdsActive: f >= 439 && f <= 579 ? 1 : 0,
    dustK: isStorm ? ramp(f, 669, 692) * (1 - 0.5 * ramp(f, 750, 789)) : 0,
  };
}

export const WORD_COUNT = WORDS_HI.length;
