import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const MODELS_BASE = new URL(
  "../../assets/nature/Models/GLTF format/",
  import.meta.url,
).href;
const ROCK_FILES = [
  "rock_largeA.glb",
  "rock_largeC.glb",
  "rock_largeE.glb",
  "rock_smallA.glb",
  "rock_smallC.glb",
  "rock_smallE.glb",
  "stone_largeB.glb",
  "stone_smallB.glb",
];

const loader = new GLTFLoader();
const loadPromises = new Map();

function loadRock(file) {
  if (!loadPromises.has(file)) {
    loadPromises.set(file, loader.loadAsync(MODELS_BASE + file));
  }
  return loadPromises.get(file);
}

const rockMaterial = new THREE.MeshStandardMaterial({
  color: 0x7d7d82,
  roughness: 1,
  flatShading: true,
});

// Rocks at/above this radius are treated as big boulders (solid, stop the
// truck dead). Smaller ones are pebbles the truck can shove aside.
export const BIG_ROCK_RADIUS = 0.8;

/**
 * Builds a rock. The collider radius must be known synchronously (used
 * immediately by `decorations.js` for placement/collision), so a
 * placeholder low-poly rock mesh is returned right away with that radius
 * already fixed; a random Kenney Nature Kit rock/stone GLB is loaded
 * asynchronously and swaps in once ready (scaled to match the same
 * radius), keeping physics unaffected either way.
 *
 * `minRadius`/`maxRadius` can be overridden to bias larger/smaller rocks,
 * e.g. for the big boundary boulders around the playable field.
 * `pushable` can be forced explicitly (e.g. `false` for boundary rocks
 * that must always stop the truck, regardless of radius).
 */
export function buildRock({
  minRadius = 0.4,
  maxRadius = 1.1,
  pushable,
} = {}) {
  const radius = minRadius + Math.random() * (maxRadius - minRadius);

  const group = new THREE.Group();
  const fallback = new THREE.Mesh(
    new THREE.DodecahedronGeometry(radius, 0),
    rockMaterial,
  );
  fallback.rotation.set(
    Math.random() * Math.PI,
    Math.random() * Math.PI,
    Math.random() * Math.PI,
  );
  fallback.castShadow = true;
  group.add(fallback);

  group.userData.type = "rock";
  group.userData.pushable = pushable ?? radius < BIG_ROCK_RADIUS;
  group.userData.radius = radius;

  const file = ROCK_FILES[Math.floor(Math.random() * ROCK_FILES.length)];
  loadRock(file)
    .then((gltf) => {
      const instance = gltf.scene.clone(true);

      const box = new THREE.Box3().setFromObject(instance);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = (radius * 2) / maxDim;
      instance.scale.setScalar(scale);

      const scaledBox = new THREE.Box3().setFromObject(instance);
      instance.position.y -= scaledBox.min.y;
      instance.rotation.y = Math.random() * Math.PI * 2;

      instance.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      group.remove(fallback);
      group.add(instance);
    })
    .catch((err) => {
      console.error("Failed to load rock model:", file, err);
    });

  return group;
}
