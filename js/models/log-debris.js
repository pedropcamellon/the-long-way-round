import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const MODELS_BASE = new URL(
  "../../assets/nature/Models/GLTF format/",
  import.meta.url,
).href;
const LOG_FILES = ["log.glb", "log_large.glb"];

const loader = new GLTFLoader();
const loadPromises = new Map();

function loadLog(file) {
  if (!loadPromises.has(file)) {
    loadPromises.set(file, loader.loadAsync(MODELS_BASE + file));
  }
  return loadPromises.get(file);
}

/**
 * Builds a single small log-debris piece used for the toppled-tree
 * explosion effect. Returns an empty group immediately; the GLB swaps in
 * once loaded. Physics state (velocity/angular velocity) is attached and
 * driven by the caller (decorations.js) — this module only builds the mesh.
 */
export function buildLogDebris() {
  const group = new THREE.Group();
  const file = LOG_FILES[Math.floor(Math.random() * LOG_FILES.length)];
  const scale = 0.9 + Math.random() * 0.5;

  loadLog(file)
    .then((gltf) => {
      const instance = gltf.scene.clone(true);
      instance.scale.setScalar(scale);
      instance.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      group.add(instance);
    })
    .catch((err) => {
      console.error("Failed to load log debris:", file, err);
    });

  return group;
}
