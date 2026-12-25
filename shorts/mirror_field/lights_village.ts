// Atmospheric lighting presets + realistic multi-octave animated clouds for mirror_field.
// Covers: Blazing Noon -> Boar Moonlit Night -> Dawn Birds -> Dusk Storm -> Midnight Bulb Show -> Bright Morning Payoff.
import * as THREE from "three";
import { palette, mountLight, skyBlend, type Light, type SkyBlend } from "../../kit/light";

export type TimeMood =
  | "noon"           // scorching sunlit noon (mirrors glinting)
  | "night_boar"     // moonlit forest edge when wild boars raid
  | "dawn_birds"     // warm golden-pink morning mist with flocks of birds & scarecrow
  | "dusk_storm"     // copper sunset -> dark storm cloud squall
  | "midnight_bulb"  // deep slate-blue midnight pierced by swinging warm yellow bulb
  | "morning_final"; // bright clean sunlit morning payoff

export interface MoodPreset {
  hdr: string;
  sun: [number, number, number];
  strength: number;
  fill: number;
  warm: string;
  soft: number;
  skyCol: string;
  groundCol: string;
  env: number;
  bg: number;
  fog: [number, number];
  fogColor: string;
  skyTop: string;
  horizon: string;
  cloudTop: string;
  cloudShade: string;
  halo: number;
  nightMix: number;
  stormMix: number;
}

export const MOOD_PRESETS: Record<TimeMood, MoodPreset> = {
  noon: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [0.42, 0.84, 0.34], strength: 3.55, fill: 1.40, warm: "#fff5dc", soft: 1.5,
    skyCol: "#bce0ff", groundCol: "#d9bc86", env: 0.34, bg: 1.0,
    fog: [48, 220], fogColor: "#dfeaf6",
    skyTop: "#2776d8", horizon: "#f5e9ce",
    cloudTop: "#fffdf6", cloudShade: "#b8cbe3",
    halo: 0.85, nightMix: 0, stormMix: 0.05,
  },
  night_boar: {
    hdr: "sky/rogland_moonlit_night_2k.hdr",
    sun: [-0.52, 0.56, 0.64], strength: 1.95, fill: 1.55, warm: "#b8cffc", soft: 2.1,
    skyCol: "#6887c7", groundCol: "#434c66", env: 0.42, bg: 0.72,
    fog: [22, 115], fogColor: "#2d4375",
    skyTop: "#1a2f6e", horizon: "#4c6eb5",
    cloudTop: "#7994cf", cloudShade: "#334778",
    halo: 0.15, nightMix: 0.85, stormMix: 0.2,
  },
  dawn_birds: {
    hdr: "sky/spruit_sunrise_2k.hdr",
    sun: [0.68, 0.36, -0.64], strength: 3.2, fill: 1.48, warm: "#ffd8a4", soft: 1.7,
    skyCol: "#a2c5f2", groundCol: "#d9b896", env: 0.34, bg: 0.96,
    fog: [36, 170], fogColor: "#f0d6be",
    skyTop: "#3673c9", horizon: "#ffd4ab",
    cloudTop: "#ffebd4", cloudShade: "#8c9ec4",
    halo: 0.95, nightMix: 0.05, stormMix: 0.1,
  },
  dusk_storm: {
    hdr: "sky/spruit_sunrise_2k.hdr",
    sun: [-0.65, 0.28, -0.70], strength: 2.25, fill: 1.38, warm: "#ffb878", soft: 2.2,
    skyCol: "#687aa8", groundCol: "#735a4b", env: 0.32, bg: 0.68,
    fog: [18, 95], fogColor: "#756a78",
    skyTop: "#2b3763", horizon: "#c2866b",
    cloudTop: "#857a8f", cloudShade: "#3e3a52",
    halo: 0.35, nightMix: 0.42, stormMix: 0.92,
  },
  midnight_bulb: {
    hdr: "sky/rogland_moonlit_night_2k.hdr",
    sun: [-0.48, 0.58, 0.66], strength: 1.75, fill: 1.38, warm: "#a6c2ff", soft: 2.2,
    skyCol: "#5a7ab8", groundCol: "#38415c", env: 0.40, bg: 0.65,
    fog: [20, 110], fogColor: "#283c6b",
    skyTop: "#14275c", horizon: "#405fa6",
    cloudTop: "#6d88c4", cloudShade: "#2a3c6b",
    halo: 0.08, nightMix: 0.92, stormMix: 0.45,
  },
  morning_final: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [0.56, 0.66, 0.50], strength: 3.45, fill: 1.50, warm: "#fff4d8", soft: 1.5,
    skyCol: "#bddfff", groundCol: "#d8be8e", env: 0.34, bg: 1.0,
    fog: [55, 240], fogColor: "#dcecf8",
    skyTop: "#2b80e0", horizon: "#f7e8cc",
    cloudTop: "#fffef8", cloudShade: "#afc4e0",
    halo: 0.78, nightMix: 0, stormMix: 0.08,
  },
};

export interface VillageLights {
  light: Light;
  sky: SkyBlend | null;
  halo: THREE.Sprite;
  load: (sf: (p: string) => string) => Promise<void>;
  apply: (mood: TimeMood, cam: THREE.Camera, t: number) => {
    sun: THREE.Vector3;
    sunCol: THREE.Color;
    preset: MoodPreset;
  };
}

const haloTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.18, "rgba(255,244,200,0.52)");
    gr.addColorStop(0.45, "rgba(255,212,150,0.18)");
    gr.addColorStop(1, "rgba(255,200,120,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

export function mountVillageLights(scene: THREE.Scene, gl: THREE.WebGLRenderer): VillageLights {
  const P0 = MOOD_PRESETS.noon;
  const PP = palette("#fff8e8", "#566a88", "#e8a035");
  PP.skyTop = new THREE.Color(P0.skyTop);
  PP.horizon = new THREE.Color(P0.horizon);
  const light = mountLight(scene, gl, PP, {
    sun: P0.sun, strength: P0.strength, fill: P0.fill, map: 2048,
    warm: P0.warm, soft: P0.soft, skyCol: P0.skyCol, groundCol: P0.groundCol,
  });
  scene.fog = new THREE.Fog(new THREE.Color(P0.fogColor), P0.fog[0], P0.fog[1]);

  // Volumetric-feeling animated sky dome with realistic swirling FBM clouds
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    transparent: true,
    uniforms: {
      uTop: { value: new THREE.Color(P0.skyTop) },
      uHor: { value: new THREE.Color(P0.horizon) },
      uCloudTop: { value: new THREE.Color(P0.cloudTop) },
      uCloudShade: { value: new THREE.Color(P0.cloudShade) },
      uSun: { value: light.sunDir.clone() },
      uHalo: { value: P0.halo },
      uTime: { value: 0 },
      uStorm: { value: P0.stormMix },
      uNight: { value: P0.nightMix },
    },
    vertexShader: `
      varying vec3 vD;
      void main() {
        vD = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      uniform vec3 uTop, uHor, uCloudTop, uCloudShade, uSun;
      uniform float uHalo, uTime, uStorm, uNight;
      varying vec3 vD;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 6; i++) { v += a * ns(p); p = p * 2.05 + vec2(1.7, 9.2); a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(vD);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 sky = mix(uHor, uTop, pow(h, 0.52));
        float s = max(dot(d, normalize(uSun)), 0.0);

        // Multi-layer realistic cumulus / storm clouds drifting slowly with wind
        vec2 uv = d.xz / max(d.y + 0.14, 0.06);
        float drift = uTime * (0.04 + 0.12 * uStorm);
        float cBase = fbm(uv * 0.72 + vec2(drift, drift * 0.35));
        float cDetail = fbm(uv * 1.9 - vec2(drift * 0.6, -2.4));
        float density = smoothstep(mix(0.54, 0.36, uStorm), mix(0.78, 0.64, uStorm), cBase * 0.75 + cDetail * 0.25);
        density *= smoothstep(0.01, 0.14, d.y);

        float lit = clamp(cDetail * 0.7 + 0.35 + 0.45 * pow(s, 4.0), 0.0, 1.0);
        vec3 cCol = mix(uCloudShade, uCloudTop, smoothstep(0.32, 0.85, lit));
        // Sun-gilded silver lining on cloud edges
        cCol += vec3(0.75, 0.50, 0.24) * pow(s, 7.0) * (1.0 - 0.65 * uNight) * 0.75;

        sky = mix(sky, cCol, density * (0.86 - 0.22 * uNight));
        // Subtle stars on clear night gaps
        if (uNight > 0.3) {
          float st = smoothstep(0.9965, 0.9995, hs(floor(d.xz / max(d.y + 0.2, 0.1) * 140.0)));
          sky += vec3(0.85, 0.9, 1.0) * st * (1.0 - density) * uNight * smoothstep(0.1, 0.5, d.y);
        }
        sky += uHalo * (vec3(1.0, 0.88, 0.65) * (0.35 * pow(s, 7.0) + 0.7 * pow(s, 42.0)) + vec3(3.2, 2.8, 2.1) * smoothstep(0.9992, 0.9997, s));
        if (d.y < 0.0) sky = uHor;
        gl_FragColor = vec4(sky, 0.94);
      }`,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(860, 36, 18), skyMat);
  skyDome.renderOrder = -9; skyDome.frustumCulled = false;
  scene.add(skyDome);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTex(), color: "#ffd890", blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, transparent: true,
  }));
  halo.renderOrder = -8; halo.frustumCulled = false;
  scene.add(halo);

  let urlOf: (p: string) => string = (p) => p;
  let sky: SkyBlend | null = null;
  const envs = new Map<string, { env: THREE.Texture; az: number }>();
  const uniqueHdrs = [
    "sky/kloppenheim_06_puresky_2k.hdr",
    "sky/rogland_moonlit_night_2k.hdr",
    "sky/spruit_sunrise_2k.hdr",
  ];

  const out: VillageLights = {
    light, sky: null, halo,
    load: async (sf) => {
      urlOf = sf;
      sky = await skyBlend(scene, gl, uniqueHdrs.map(sf), { envCap: 3 });
      out.sky = sky;
      const { RGBELoader } = await import("three/examples/jsm/loaders/RGBELoader.js");
      for (const h of uniqueHdrs) {
        const t = await new RGBELoader().setDataType(THREE.FloatType).loadAsync(sf(h));
        const img = t.image as unknown as { data: Float32Array; width: number; height: number };
        let best = -1, bi = 0;
        for (let i = 0; i < img.width * img.height; i++) {
          const l = img.data[i * 4] + img.data[i * 4 + 1] + img.data[i * 4 + 2];
          if (l > best) { best = l; bi = i; }
        }
        const d2 = new Float32Array(img.data.length);
        for (let i = 0; i < d2.length; i++) d2[i] = Math.min(img.data[i], 3);
        const noSun = new THREE.DataTexture(d2, img.width, img.height, THREE.RGBAFormat, THREE.FloatType);
        noSun.mapping = THREE.EquirectangularReflectionMapping;
        noSun.flipY = t.flipY;
        noSun.minFilter = noSun.magFilter = THREE.LinearFilter;
        noSun.needsUpdate = true;
        const pmg = new THREE.PMREMGenerator(gl);
        envs.set(h, { env: pmg.fromEquirectangular(noSun).texture, az: (((bi % img.width) + 0.5) / img.width - 0.5) * 2 * Math.PI });
        pmg.dispose(); noSun.dispose(); t.dispose();
      }
    },
    apply: (mood, cam, t) => {
      const A = MOOD_PRESETS[mood];
      const sun = new THREE.Vector3(...A.sun).normalize();
      light.move(sun);
      light.sun.color.set(A.warm);
      light.sun.intensity = A.strength;
      light.sky.color.set(A.skyCol);
      light.sky.groundColor.set(A.groundCol);
      light.sky.intensity = A.fill;
      scene.environmentIntensity = A.env;

      const f = scene.fog as THREE.Fog;
      f.color.set(A.fogColor); f.near = A.fog[0]; f.far = A.fog[1];

      if (sky) {
        sky.set(
          { url: urlOf(A.hdr), sunDir: sun, bg: A.bg, tint: new THREE.Color("#ffffff") },
          { url: urlOf(A.hdr), sunDir: sun, bg: A.bg, tint: new THREE.Color("#ffffff") },
          0,
        );
      }
      const E = envs.get(A.hdr);
      if (E) {
        scene.environment = E.env;
        scene.environmentRotation.set(0, E.az - Math.atan2(sun.z, sun.x), 0);
      }

      halo.visible = A.halo > 0.1;
      halo.position.copy(cam.position).addScaledVector(sun, 680);
      halo.scale.setScalar(165);
      (halo.material as THREE.SpriteMaterial).opacity = Math.min(0.6, 0.34 * A.halo);
      (halo.material as THREE.SpriteMaterial).color.set(A.warm);

      skyMat.uniforms.uTop.value.set(A.skyTop);
      skyMat.uniforms.uHor.value.set(A.horizon);
      skyMat.uniforms.uCloudTop.value.set(A.cloudTop);
      skyMat.uniforms.uCloudShade.value.set(A.cloudShade);
      skyMat.uniforms.uSun.value.copy(sun);
      skyMat.uniforms.uHalo.value = A.halo;
      skyMat.uniforms.uTime.value = t;
      skyMat.uniforms.uStorm.value = A.stormMix;
      skyMat.uniforms.uNight.value = A.nightMix;

      return { sun, sunCol: light.sun.color.clone(), preset: A };
    },
  };
  return out;
}
