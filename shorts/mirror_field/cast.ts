// Cast definitions for mirror_field: custom 3D textured characters (real woven fabrics, pagdi, gamcha, bandi, sculpted faces).
import type { CharStyle3D } from "./char3d";

/** Farmer (Hero): weathered warm earth-tan skin, off-white khadi kurta, saffron/crimson check gamcha, striped cream-ochre pagdi, dhoti */
export const KISAAN: CharStyle3D = {
  id: "kisaan",
  height: 1.02,
  skinCol: "#bf8159",
  kurtaCol: "#eee5d3",
  kurtaPattern: "plain",
  dhotiCol: "#e8dfc9",
  dhotiType: "dhoti",
  gamchaCol: "#f0dec0",
  gamchaStripe: "#ba3626",
  headwear: { t: "pagdi", color: "#e8b44c", stripe: "#b83824" },
  mustache: { color: "#261b16", style: "thick" },
  seed: 11,
};

/** Neighbor (Mocker): medium-tan skin, indigo striped kurta, brown tweed bandi waistcoat, pajama, thick grey-streaked hair & handlebar mustache */
export const PADOSI: CharStyle3D = {
  id: "padosi",
  height: 0.99,
  skinCol: "#c98b63",
  kurtaCol: "#43608f",
  kurtaPattern: "check",
  dhotiCol: "#ded6c5",
  dhotiType: "pajama",
  vestCol: "#704d34",
  headwear: { t: "hair", color: "#3d3632" },
  mustache: { color: "#3b322e", style: "handlebar" },
  seed: 23,
};

/** Villager A (Laughing neighbor on right): terracotta-ochre kurta, dark slate tweed vest, dhoti, woven cap */
export const VILLAGER_A: CharStyle3D = {
  id: "villager_a",
  height: 0.97,
  skinCol: "#b5744c",
  kurtaCol: "#c75b36",
  kurtaPattern: "plain",
  dhotiCol: "#ebe2cf",
  dhotiType: "dhoti",
  vestCol: "#3d4a59",
  headwear: { t: "cap", color: "#5e4630" },
  mustache: { color: "#241914", style: "trim" },
  seed: 37,
};

/** Villager B (Laughing/clapping villager on left): sage-green check kurta, cream pagdi with maroon band, beard */
export const VILLAGER_B: CharStyle3D = {
  id: "villager_b",
  height: 1.04,
  skinCol: "#a86b46",
  kurtaCol: "#4d7850",
  kurtaPattern: "check",
  dhotiCol: "#e3d9c3",
  dhotiType: "dhoti",
  gamchaCol: "#e6b85c",
  gamchaStripe: "#7d291e",
  headwear: { t: "pagdi", color: "#d6ceb8", stripe: "#8c3024" },
  mustache: { color: "#261c17", style: "thick" },
  beard: true,
  seed: 41,
};

/** Villager C (Bystander at evening/morning): mustard khadi kurta, brown tweed vest, dark hair */
export const VILLAGER_C: CharStyle3D = {
  id: "villager_c",
  height: 0.95,
  skinCol: "#c78e66",
  kurtaCol: "#d49a3b",
  kurtaPattern: "plain",
  dhotiCol: "#d8cfbd",
  dhotiType: "pajama",
  vestCol: "#5c3f2a",
  headwear: { t: "hair", color: "#241b17" },
  mustache: { color: "#241b17", style: "trim" },
  seed: 53,
};
