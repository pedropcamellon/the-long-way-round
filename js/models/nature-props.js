import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Resolve against this module's URL so it works regardless of where
// index.html lives (same pattern as truck-model.js).
const MODELS_BASE = new URL(
  "../../assets/nature/Models/GLTF format/",
  import.meta.url,
).href;

const TENT_FILES = [
  "tent_smallClosed.glb",
  "tent_smallOpen.glb",
  "tent_detailedClosed.glb",
];

const PROP_FILES = [
  ...TENT_FILES,
  "mushroom_red.glb",
  "mushroom_redGroup.glb",
  "mushroom_tan.glb",
  "plant_bush.glb",
  "plant_bushSmall.glb",
  "plant_bushDetailed.glb",
  "rock_smallA.glb",
  "rock_smallC.glb",
  "log.glb",
  "log_large.glb",
  "log_stack.glb",
];

const loader = new GLTFLoader();
const loadPromises = new Map();

function loadProp(file) {
  if (!loadPromises.has(file)) {
    loadPromises.set(file, loader.loadAsync(MODELS_BASE + file));
  }
  return loadPromises.get(file);
}

/**
 * Builds a single, purely decorative nature-kit prop (tent, mushroom,
 * bush, log, or small rock). Returns an empty group immediately; the GLB
 * swaps in once loaded. No collider is registered for these — they're
 * pure ground clutter, not obstacles.
 */
export function buildNatureProp() {
  const file = PROP_FILES[Math.floor(Math.random() * PROP_FILES.length)];
  const group = new THREE.Group();

  loadProp(file)
    .then((gltf) => {
      const instance = gltf.scene.clone(true);
      const scale = 0.8 + Math.random() * 0.6;
      instance.scale.setScalar(scale);
      instance.rotation.y = Math.random() * Math.PI * 2;
      instance.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      group.add(instance);
    })
    .catch((err) => {
      console.error("Failed to load nature prop:", file, err);
    });

  return group;
}

/**
 * Builds a single tent prop, scaled up notably larger than the other
 * ground clutter so campsites read clearly from a distance (e.g. next
 * to lakes).
 */
export function buildTentProp() {
  const file = TENT_FILES[Math.floor(Math.random() * TENT_FILES.length)];
  const group = new THREE.Group();

  loadProp(file)
    .then((gltf) => {
      const instance = gltf.scene.clone(true);
      const scale = 2.2 + Math.random() * 0.6;
      instance.scale.setScalar(scale);
      instance.rotation.y = Math.random() * Math.PI * 2;
      instance.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      group.add(instance);
    })
    .catch((err) => {
      console.error("Failed to load tent prop:", file, err);
    });

  return group;
}
