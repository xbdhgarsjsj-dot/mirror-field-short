// World assembly for mirror_field: lights + 5 richly textured 3D sets + custom 3D textured characters.
import * as THREE from "three";
import { staticFile } from "remotion";
import { texturesReady, texBase } from "../../kit/materials";
import { buildAllMirrorSets, type PlaceKey, type SetAnimState, type MirrorSets } from "./sets";
import { mountVillageLights, type TimeMood, type VillageLights } from "./lights_village";

export interface MirrorWorld {
  sets: MirrorSets;
  lights: VillageLights;
  chars: THREE.Group;
  load: () => Promise<void>;
  update: (mood: TimeMood, place: PlaceKey, cam: THREE.PerspectiveCamera, anim: SetAnimState) => void;
}

export function mountMirrorWorld(scene: THREE.Scene, gl: THREE.WebGLRenderer): MirrorWorld {
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.toneMappingExposure = 1.0;

  texBase(staticFile("tex/"));
  const root = new THREE.Group();
  scene.add(root);

  const sets = buildAllMirrorSets(root);
  const lights = mountVillageLights(scene, gl);
  const chars = new THREE.Group();
  scene.add(chars);

  return {
    sets,
    lights,
    chars,
    load: async () => {
      await Promise.all([lights.load((p) => staticFile(p)), texturesReady()]);
    },
    update: (mood, place, cam, anim) => {
      lights.apply(mood, cam, anim.t);
      lights.light.fit(cam, 45, 14);
      sets.update(place, anim);
    },
  };
}
