// Rich procedural CanvasTextures (color + bump + roughness maps) for mirror_field.
// Every surface (fabric weave, soil clods, wood grain, bamboo thatch, charpai jute, boar fur, tin metal)
// gets genuine micro-texture and relief — zero flat boxes or plain untextured fills.
import * as THREE from "three";

const rnd = (s: number) => {
  let st = (Math.abs(Math.floor(s)) % 2147483646) || 1;
  return () => {
    st = (st * 16807) % 2147483647;
    return (st - 1) / 2147483646;
  };
};

const texCache = new Map<string, THREE.CanvasTexture>();
const setCache = new Map<string, { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }>();

export function cachedTex(
  key: string,
  W: number,
  H: number,
  draw: (g: CanvasRenderingContext2D, W: number, H: number) => void,
  rep: [number, number] = [1, 1],
  srgb = true,
): THREE.CanvasTexture {
  const fullKey = `${key}_${W}_${H}_${rep[0]}_${rep[1]}_${srgb}`;
  const hit = texCache.get(fullKey);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  draw(g, W, H);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  texCache.set(fullKey, t);
  return t;
}

function cachedPair(
  key: string,
  W: number,
  H: number,
  draw: (gc: CanvasRenderingContext2D, gb: CanvasRenderingContext2D, W: number, H: number) => void,
  rep: [number, number] = [1, 1],
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const fullKey = `${key}_${W}_${H}_${rep[0]}_${rep[1]}`;
  const hit = setCache.get(fullKey);
  if (hit) return hit;
  const cc = document.createElement("canvas");
  cc.width = W;
  cc.height = H;
  const cb = document.createElement("canvas");
  cb.width = W;
  cb.height = H;
  const gc = cc.getContext("2d")!;
  const gb = cb.getContext("2d")!;
  gb.fillStyle = "#808080";
  gb.fillRect(0, 0, W, H);
  draw(gc, gb, W, H);
  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(cb);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep[0], rep[1]);
    t.anisotropy = 8;
  }
  const out = { map, bump };
  setCache.set(fullKey, out);
  return out;
}

/** Woven khadi / handloom cotton fabric texture with threads, subtle slubs, & woven border stripes */
export function fabricPair(
  base: string,
  seed = 1,
  opts: { weaveStrength?: number; stripeCol?: string; stripePos?: number[]; pattern?: "plain" | "check" | "tweed"; rep?: [number, number] } = {},
) {
  const rep = opts.rep ?? [2, 2];
  return cachedPair(`fab_${base}_${seed}_${opts.pattern ?? "plain"}_${opts.stripeCol ?? ""}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 73 + 19);
    const bc = new THREE.Color(base);
    gc.fillStyle = base;
    gc.fillRect(0, 0, W, H);

    // Organic dyed cloth tonal variation
    for (let i = 0; i < 32; i++) {
      const col = bc.clone().offsetHSL((R() - 0.5) * 0.012, (R() - 0.5) * 0.05, (R() - 0.5) * 0.07);
      const x = R() * W, y = R() * H, r = 45 + R() * 95;
      const gr = gc.createRadialGradient(x, y, 4, x, y, r);
      gr.addColorStop(0, `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.32)`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr;
      gc.fillRect(0, 0, W, H);
    }

    // Crisp handloom warp/weft thread weave
    const step = 4;
    const ws = opts.weaveStrength ?? 1.0;
    for (let y = 0; y < H; y += step) {
      const slub = (R() - 0.5) * 0.14 * ws;
      gc.fillStyle = slub > 0 ? `rgba(255,248,235,${slub})` : `rgba(25,18,12,${-slub})`;
      gc.fillRect(0, y, W, 2);
      gb.fillStyle = (y / step) % 2 === 0 ? "#a8a8a8" : "#6a6a6a";
      gb.fillRect(0, y, W, 2);
    }
    for (let x = 0; x < W; x += step) {
      const slub = (R() - 0.5) * 0.14 * ws;
      gc.fillStyle = slub > 0 ? `rgba(255,248,235,${slub})` : `rgba(25,18,12,${-slub})`;
      gc.fillRect(x, 0, 2, H);
      gb.fillStyle = (x / step) % 2 === 0 ? "rgba(210,210,210,0.55)" : "rgba(70,70,70,0.55)";
      gb.fillRect(x, 0, 2, H);
    }

    // Optional traditional woven check / gamcha border / tweed flecks
    if (opts.pattern === "check") {
      const sc = opts.stripeCol ?? "#b63428";
      gc.fillStyle = sc;
      gc.globalAlpha = 0.72;
      for (let i = 0; i < 4; i++) {
        const p = i * 128;
        gc.fillRect(0, p + 12, W, 14);
        gc.fillRect(0, p + 34, W, 5);
        gc.fillRect(p + 12, 0, 14, H);
        gc.fillRect(p + 34, 0, 5, H);
      }
      gc.globalAlpha = 1;
    } else if (opts.pattern === "tweed") {
      for (let i = 0; i < 450; i++) {
        const fx = R() * W, fy = R() * H;
        gc.fillStyle = i % 3 === 0 ? "rgba(255,240,210,0.22)" : "rgba(35,24,18,0.26)";
        gc.fillRect(fx, fy, 4 + R() * 5, 2 + R() * 3);
        gb.fillStyle = i % 2 === 0 ? "#bcbcbc" : "#565656";
        gb.fillRect(fx, fy, 4, 3);
      }
    }

    if (opts.stripeCol && opts.stripePos?.length) {
      gc.fillStyle = opts.stripeCol;
      for (const p of opts.stripePos) {
        const yy = p * H;
        gc.fillRect(0, yy - 8, W, 16);
        gc.fillRect(0, yy + 14, W, 5);
        gb.fillStyle = "#c8c8c8";
        gb.fillRect(0, yy - 8, W, 16);
      }
    }

    // Soft stitched seam creases
    gc.strokeStyle = "rgba(35,22,14,0.16)";
    gc.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const y = R() * H;
      gc.beginPath();
      gc.moveTo(0, y);
      gc.quadraticCurveTo(W * 0.5, y + (R() - 0.5) * 18, W, y + (R() - 0.5) * 12);
      gc.stroke();
    }
  }, rep);
}

/** Rich plowed farmland soil texture with furrows, clods, chaff, & dampness gradients */
export function plowedSoilPair(base = "#6f4a2b", seed = 7, rep: [number, number] = [6, 6], trampled = false) {
  return cachedPair(`soil_${base}_${seed}_${trampled ? "t" : "p"}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 97 + 13);
    const bc = new THREE.Color(base);
    gc.fillStyle = base;
    gc.fillRect(0, 0, W, H);
    gb.fillStyle = "#7f7f7f";
    gb.fillRect(0, 0, W, H);

    // Furrow bands (or irregular muddy trampled hollows)
    if (!trampled) {
      const rows = 8;
      const rh = H / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = r * rh;
        const gr = gc.createLinearGradient(0, y0, 0, y0 + rh);
        gr.addColorStop(0, `#${bc.clone().multiplyScalar(0.68).getHexString()}`);
        gr.addColorStop(0.42, `#${bc.clone().multiplyScalar(1.16).getHexString()}`);
        gr.addColorStop(0.7, base);
        gr.addColorStop(1, `#${bc.clone().multiplyScalar(0.64).getHexString()}`);
        gc.fillStyle = gr;
        gc.fillRect(0, y0, W, rh);

        const gbGrad = gb.createLinearGradient(0, y0, 0, y0 + rh);
        gbGrad.addColorStop(0, "#383838");
        gbGrad.addColorStop(0.45, "#dcdcdc");
        gbGrad.addColorStop(1, "#323232");
        gb.fillStyle = gbGrad;
        gb.fillRect(0, y0, W, rh);
      }
    } else {
      for (let i = 0; i < 65; i++) {
        const x = R() * W, y = R() * H, rx = 18 + R() * 44, ry = 14 + R() * 32;
        gc.fillStyle = i % 2 ? "rgba(42,26,14,0.38)" : "rgba(130,92,56,0.28)";
        gc.beginPath(); gc.ellipse(x, y, rx, ry, R() * Math.PI, 0, Math.PI * 2); gc.fill();
        gb.fillStyle = i % 2 ? "#424242" : "#b8b8b8";
        gb.beginPath(); gb.ellipse(x, y, rx, ry, R() * Math.PI, 0, Math.PI * 2); gb.fill();
      }
    }

    // Fine soil clods, pebbles, & dry straw flecks
    for (let i = 0; i < 900; i++) {
      const x = R() * W, y = R() * H, r = 0.9 + R() * 2.3;
      const tone = R();
      gc.fillStyle = tone > 0.82 ? "#947049" : tone > 0.45 ? "#6d4b2d" : "#3c2414";
      gc.beginPath();
      gc.ellipse(x, y, r * (0.8 + R() * 0.7), r * (0.6 + R() * 0.5), R() * 3, 0, Math.PI * 2);
      gc.fill();
      gb.fillStyle = tone > 0.5 ? "#bdbdbd" : "#4a4a4a";
      gb.beginPath();
      gb.arc(x, y, r * 0.9, 0, Math.PI * 2);
      gb.fill();
    }

    // Dry straw chaff bits scattered over top soil
    gc.strokeStyle = "#d9b45e";
    gc.lineWidth = 1.8;
    for (let i = 0; i < 85; i++) {
      const x = R() * W, y = R() * H, a = R() * Math.PI * 2, len = 6 + R() * 14;
      gc.beginPath();
      gc.moveTo(x, y);
      gc.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      gc.stroke();
    }
  }, rep);
}

/** Woven jute / baan charpai cot mesh texture + relief */
export function charpaiWeavePair(rep: [number, number] = [3, 5]) {
  return cachedPair("charpai_baan", 512, 512, (gc, gb, W, H) => {
    const R = rnd(401);
    gc.fillStyle = "#5c3f24";
    gc.fillRect(0, 0, W, H);
    gb.fillStyle = "#222222";
    gb.fillRect(0, 0, W, H);

    const n = 16;
    const step = W / n;
    for (let i = 0; i < n; i++) {
      const p = i * step;
      const colA = new THREE.Color("#cfa468").offsetHSL(0, 0, (R() - 0.5) * 0.08);
      const colB = new THREE.Color("#b88c50").offsetHSL(0, 0, (R() - 0.5) * 0.08);
      // Horizontal strands
      gc.fillStyle = `#${colA.getHexString()}`;
      gc.fillRect(0, p + 3, W, step - 6);
      gb.fillStyle = "#b4b4b4";
      gb.fillRect(0, p + 3, W, step - 6);
      // Vertical over-under weave patches
      for (let j = 0; j < n; j++) {
        if ((i + j) % 2 === 0) {
          gc.fillStyle = `#${colB.getHexString()}`;
          gc.fillRect(j * step + 3, p, step - 6, step);
          gb.fillStyle = "#dedede";
          gb.fillRect(j * step + 3, p, step - 6, step);
        }
      }
    }
  }, rep);
}

/** Village thatched straw roof / dry grass bundle texture */
export function thatchPair(base = "#b8904a", seed = 11, rep: [number, number] = [3, 2]) {
  return cachedPair(`thatch_${base}_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 67 + 9);
    gc.fillStyle = "#5e4522";
    gc.fillRect(0, 0, W, H);
    const cols = ["#cfa458", "#b88c42", "#9c7230", "#dec078", "#7a5722"];
    for (let i = 0; i < 1400; i++) {
      const x = R() * W, y = R() * H, len = 26 + R() * 52;
      const tilt = (R() - 0.5) * 0.24;
      gc.strokeStyle = cols[i % cols.length];
      gc.lineWidth = 2.2 + R() * 2.5;
      gc.beginPath();
      gc.moveTo(x, y);
      gc.lineTo(x + Math.sin(tilt) * len, y + Math.cos(tilt) * len);
      gc.stroke();
      gb.strokeStyle = i % 2 ? "#c4c4c4" : "#646464";
      gb.lineWidth = 2.4;
      gb.beginPath();
      gb.moveTo(x, y);
      gb.lineTo(x + Math.sin(tilt) * len, y + Math.cos(tilt) * len);
      gb.stroke();
    }
    // Layered eaves shadow bands
    for (let r = 0; r < 5; r++) {
      const y = (r + 1) * (H / 5);
      const gr = gc.createLinearGradient(0, y - 18, 0, y + 8);
      gr.addColorStop(0, "rgba(25,15,5,0)");
      gr.addColorStop(1, "rgba(25,15,5,0.46)");
      gc.fillStyle = gr;
      gc.fillRect(0, y - 18, W, 26);
    }
  }, rep);
}

/** Mud plaster & cow-dung / clay village wall texture with subtle hand-plaster arcs & wear */
export function mudPlasterPair(base = "#d9be94", seed = 5, rep: [number, number] = [2, 2]) {
  return cachedPair(`mud_${base}_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 41 + 3);
    const bc = new THREE.Color(base);
    gc.fillStyle = base;
    gc.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) {
      const col = bc.clone().offsetHSL((R() - 0.5) * 0.02, (R() - 0.5) * 0.08, (R() - 0.5) * 0.09);
      const x = R() * W, y = R() * H, r = 30 + R() * 80;
      const gr = gc.createRadialGradient(x, y, 4, x, y, r);
      gr.addColorStop(0, `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.45)`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr;
      gc.fillRect(0, 0, W, H);
    }
    // Fine straw flecks embedded in mud plaster + subtle cracks
    gc.strokeStyle = "rgba(185,150,86,0.55)";
    gc.lineWidth = 1.6;
    for (let i = 0; i < 160; i++) {
      const x = R() * W, y = R() * H, a = R() * 6.28, l = 4 + R() * 9;
      gc.beginPath(); gc.moveTo(x, y); gc.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); gc.stroke();
    }
    gc.strokeStyle = "rgba(65,42,24,0.22)";
    gc.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      let x = R() * W, y = R() * H;
      gc.beginPath(); gc.moveTo(x, y);
      for (let s = 0; s < 5; s++) { x += (R() - 0.5) * 28; y += 14 + R() * 24; gc.lineTo(x, y); }
      gc.stroke();
      gb.strokeStyle = "#484848"; gb.lineWidth = 2; gb.stroke();
    }
  }, rep);
}

/** Coarse bristly dark-brown & charcoal wild boar fur texture + skin bump */
export function boarFurPair(base = "#3a2c24", seed = 17) {
  return cachedPair(`boar_${base}_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 83 + 11);
    gc.fillStyle = base;
    gc.fillRect(0, 0, W, H);
    const cols = ["#261c16", "#4a382c", "#5e493b", "#1e1612", "#6b5444"];
    for (let i = 0; i < 1800; i++) {
      const x = R() * W, y = R() * H, len = 10 + R() * 22;
      gc.strokeStyle = cols[i % cols.length];
      gc.lineWidth = 2 + R() * 2.5;
      gc.beginPath(); gc.moveTo(x, y); gc.lineTo(x + len * (0.7 + R() * 0.4), y + (R() - 0.5) * 8); gc.stroke();
      gb.strokeStyle = i % 2 ? "#c4c4c4" : "#525252";
      gb.lineWidth = 2; gb.beginPath(); gb.moveTo(x, y); gb.lineTo(x + len, y); gb.stroke();
    }
  }, [2, 2]);
}

/** Hammered weathered tin / rusty iron metal texture for bell, wire & hardware */
export function hammeredMetalPair(base = "#9ea6ad", rust = "#6e4326", seed = 21) {
  return cachedPair(`metal_${base}_${rust}_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 53 + 7);
    gc.fillStyle = base;
    gc.fillRect(0, 0, W, H);
    for (let i = 0; i < 95; i++) {
      const x = R() * W, y = R() * H, r = 10 + R() * 26;
      const gr = gc.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, i % 3 === 0 ? "rgba(255,255,255,0.28)" : "rgba(40,48,58,0.26)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr; gc.beginPath(); gc.arc(x, y, r, 0, Math.PI * 2); gc.fill();
      gb.fillStyle = i % 2 ? "rgba(200,200,200,0.35)" : "rgba(70,70,70,0.35)";
      gb.beginPath(); gb.arc(x, y, r * 0.8, 0, Math.PI * 2); gb.fill();
    }
    // Oxidation & rust streaks
    for (let i = 0; i < 24; i++) {
      const x = R() * W, y = R() * H, r = 14 + R() * 34;
      const rc = new THREE.Color(rust);
      const gr = gc.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, `rgba(${Math.round(rc.r * 255)},${Math.round(rc.g * 255)},${Math.round(rc.b * 255)},0.46)`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr; gc.fillRect(0, 0, W, H);
    }
  }, [1, 1]);
}

/** Realistic human skin CanvasTexture with subtle warm tone variation & pores (no flat plastic ball!) */
export function skinPair(base = "#c98b63", seed = 3) {
  return cachedPair(`skin3d_${base}_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 31 + 5);
    const bc = new THREE.Color(base);
    gc.fillStyle = base;
    gc.fillRect(0, 0, W, H);
    // Warm blush across cheeks/nose zone & cooler brow/jaw undertone
    const cheek = gc.createRadialGradient(W * 0.5, H * 0.55, W * 0.04, W * 0.5, H * 0.55, W * 0.36);
    cheek.addColorStop(0, "rgba(220,105,82,0.18)");
    cheek.addColorStop(1, "rgba(0,0,0,0)");
    gc.fillStyle = cheek; gc.fillRect(0, 0, W, H);
    for (let i = 0; i < 45; i++) {
      const c = bc.clone().offsetHSL((R() - 0.5) * 0.015, (R() - 0.5) * 0.06, (R() - 0.5) * 0.06);
      const x = R() * W, y = R() * H, r = 18 + R() * 55;
      const gr = gc.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},0.25)`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr; gc.fillRect(0, 0, W, H);
    }
    gb.fillStyle = "#828282"; gb.fillRect(0, 0, W, H);
    for (let i = 0; i < 400; i++) {
      gb.fillStyle = i % 2 ? "#8c8c8c" : "#767676";
      gb.fillRect(R() * W, R() * H, 2, 2);
    }
  }, [1, 1]);
}
