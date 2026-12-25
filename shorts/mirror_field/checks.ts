// Offline geometric & camera checks for mirror_field across all 1267 frames (no rendering needed).
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, lathe, capsuleAir, type P3 } from "../../checkers/contacts";
import { solvePose3D, type CharPose3D } from "./char3d";
import { KISAAN, PADOSI, VILLAGER_A, VILLAGER_B } from "./cast";
import { camLocal, CUTS, FRAMES, HEIGHT, PLACE_X, shotAt } from "./layout";
import { ANKLE_Y, HAND_GRIP_R, kisaanPoseLocal, padosiPoseLocal, villagerAPoseLocal, villagerBPoseLocal } from "./acting";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log("checks.ts: validates mirror_field camera path, hand touches, planted feet, and clearances.");
  process.exit(0);
}

const p3 = (v: { x: number; y: number; z: number }): P3 => [v.x, v.y, v.z];

type Cap = { x: number; z: number; y0: number; y1: number; r: number };
function bodyCaps(p: CharPose3D, scale = 1): Cap[] {
  const x = p.hips[0], z = p.hips[2], y = p.hips[1];
  return [
    { x, z, y0: y - 0.1 * scale, y1: y + 0.56 * scale, r: 0.21 * scale },
    { x, z, y0: y + 0.58 * scale, y1: y + 0.90 * scale, r: 0.16 * scale },
  ];
}
function air(A: Cap | Cap[], B: Cap | Cap[]) {
  let w = Infinity;
  for (const a of [A].flat()) for (const b of [B].flat()) w = Math.min(w, capsuleAir(a, b));
  return w;
}

// World-space camera path for checkCamera (10 cuts across 5 places)
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  cuts: CUTS,
  limits: { maxCuts: 12, maxStillPct: 8, maxFov: 112, maxRoll: 18 },
  shot: (F) => {
    const f = Math.max(0, Math.min(FRAMES - 1, Math.floor(F)));
    const sh = shotAt(f);
    const ox = PLACE_X[sh.place];
    const c = camLocal(f);
    return {
      pos: [c.pos[0] + ox, c.pos[1], c.pos[2]],
      target: [c.target[0] + ox, c.target[1], c.target[2]],
      fov: c.fov,
      roll: c.roll,
    };
  },
});

const con = checkContacts({
  frames: FRAMES,
  touches: [
    {
      name: "kisaan right hand on mirror #0 stake (S01)",
      from: 0,
      to: 82,
      point: (F) => p3(solvePose3D(kisaanPoseLocal(F), KISAAN.height ?? 1).handR),
      radius: HAND_GRIP_R,
      surface: lathe([-0.85, 0, -0.55], 1.32, () => 0.042),
      maxGap: 0.015,
    },
    {
      name: "kisaan right hand on mirror #0 stake (S04)",
      from: 206,
      to: 315,
      point: (F) => p3(solvePose3D(kisaanPoseLocal(F), KISAAN.height ?? 1).handR),
      radius: HAND_GRIP_R,
      surface: lathe([-0.85, 0, -0.55], 1.32, () => 0.042),
      maxGap: 0.015,
    },
    {
      name: "kisaan right hand reaches corner pole (S09 bulb hang)",
      from: 858,
      to: 898,
      point: (F) => p3(solvePose3D(kisaanPoseLocal(F), KISAAN.height ?? 1).handR),
      radius: HAND_GRIP_R,
      surface: lathe([-2.35, 0, 1.35], 2.75, () => 0.052),
      maxGap: 0.015,
    },
    {
      name: "kisaan right hand on intact mirror stake (S11 payoff)",
      from: 1189,
      to: 1266,
      point: (F) => p3(solvePose3D(kisaanPoseLocal(F), KISAAN.height ?? 1).handR),
      radius: HAND_GRIP_R,
      surface: lathe([1.05, 0, -1.65], 1.32, () => 0.042),
      maxGap: 0.015,
    },
  ],
  feet: [
    { name: "kisaan footR planted (S01)", from: 0, to: 82, foot: (F) => kisaanPoseLocal(F).footR.p, ground: ANKLE_Y },
    { name: "kisaan footL planted (S01)", from: 0, to: 82, foot: (F) => kisaanPoseLocal(F).footL.p, ground: ANKLE_Y },
    { name: "kisaan footR planted (S09)", from: 790, to: 898, foot: (F) => kisaanPoseLocal(F).footR.p, ground: ANKLE_Y },
    { name: "kisaan footL planted (S09)", from: 790, to: 898, foot: (F) => kisaanPoseLocal(F).footL.p, ground: ANKLE_Y },
    { name: "padosi footR walking (S03)", from: 120, to: 152, minOnGround: 0.5, foot: (F) => padosiPoseLocal(F).footR.p, ground: ANKLE_Y },
    { name: "padosi footL walking (S03)", from: 120, to: 152, minOnGround: 0.5, foot: (F) => padosiPoseLocal(F).footL.p, ground: ANKLE_Y },
    { name: "padosi footR standing (S03)", from: 153, to: 205, foot: (F) => padosiPoseLocal(F).footR.p, ground: ANKLE_Y },
    { name: "padosi footL standing (S03)", from: 153, to: 205, foot: (F) => padosiPoseLocal(F).footL.p, ground: ANKLE_Y },
    { name: "villagerA footR planted (S08)", from: 733, to: 789, foot: (F) => villagerAPoseLocal(F).footR.p, ground: ANKLE_Y },
    { name: "villagerB footR planted (S08)", from: 733, to: 789, foot: (F) => villagerBPoseLocal(F).footR.p, ground: ANKLE_Y },
  ],
  clear: [
    {
      name: "kisaan <-> mirror #0 stake (S01/S04)",
      from: 0,
      to: 82,
      air: (F) => air(bodyCaps(kisaanPoseLocal(F), KISAAN.height ?? 1), { x: -0.85, z: -0.55, y0: 0, y1: 1.4, r: 0.045 }),
    },
    {
      name: "kisaan <-> padosi (S03)",
      from: 116,
      to: 205,
      air: (F) => air(bodyCaps(kisaanPoseLocal(F), KISAAN.height ?? 1), bodyCaps(padosiPoseLocal(F), PADOSI.height ?? 1)),
      minAir: 0.5,
    },
    {
      name: "villagerA <-> villagerB (S02/S08)",
      from: 83,
      to: 115,
      air: (F) => air(bodyCaps(villagerAPoseLocal(F), VILLAGER_A.height ?? 1), bodyCaps(villagerBPoseLocal(F), VILLAGER_B.height ?? 1)),
      minAir: 0.25,
    },
    {
      name: "kisaan <-> bulb pole (S09)",
      from: 790,
      to: 898,
      air: (F) => air(bodyCaps(kisaanPoseLocal(F), KISAAN.height ?? 1), { x: -2.35, z: 1.35, y0: 0, y1: 2.75, r: 0.055 }),
    },
    {
      name: "kisaan <-> morning mirror (S11)",
      from: 1189,
      to: 1266,
      air: (F) => air(bodyCaps(kisaanPoseLocal(F), KISAAN.height ?? 1), { x: 1.05, z: -1.65, y0: 0, y1: 1.4, r: 0.045 }),
    },
  ],
});

console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", `RESULT: ${cam.pass && con.pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass ? 0 : 1);
