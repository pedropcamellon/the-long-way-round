import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Resolve against this module's URL (not the page URL) so it works
// regardless of where index.html lives.
const MODELS_BASE = new URL(
  "../../assets/cars/Models/GLB format/",
  import.meta.url,
).href;
const PREVIEWS_BASE = new URL("../../assets/cars/Previews/", import.meta.url)
  .href;
const TARGET_LENGTH = 3.2; // world units, matches the old boxy truck's length

export const PREVIEW_BASE_URL = PREVIEWS_BASE;

export const VEHICLE_OPTIONS = [
  { id: "truck", label: "Truck", file: "truck.glb", preview: "truck.png" },
  { id: "van", label: "Van", file: "van.glb", preview: "van.png" },
  { id: "suv", label: "SUV", file: "suv.glb", preview: "suv.png" },
  { id: "race", label: "Race Car", file: "race.glb", preview: "race.png" },
];

const DEFAULT_VEHICLE = VEHICLE_OPTIONS[0].id;

const loader = new GLTFLoader();
const loadPromises = new Map();

function loadModel(vehicleId) {
  const vehicle =
    VEHICLE_OPTIONS.find((v) => v.id === vehicleId) ?? VEHICLE_OPTIONS[0];
  if (!loadPromises.has(vehicle.id)) {
    loadPromises.set(vehicle.id, loader.loadAsync(MODELS_BASE + vehicle.file));
  }
  return loadPromises.get(vehicle.id);
}

/** Builds a simple placeholder box truck, used until/unless the GLB model loads. */
function buildFallbackMesh() {
  const group = new THREE.Group();
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xd63b2f,
    roughness: 0.6,
  });
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.5, 3.2),
    bodyMaterial,
  );
  chassis.position.y = 0.5;
  chassis.castShadow = true;
  group.add(chassis);
  return group;
}

/**
 * Builds the visual vehicle mesh. Returns a group immediately containing a
 * simple placeholder box; the chosen Kenney Car Kit model is fetched
 * asynchronously and swaps in once it's loaded (or stays as the fallback
 * if loading fails). Keeps the kit's own original colors — no tinting.
 */
export function buildTruckMesh({ model = DEFAULT_VEHICLE } = {}) {
  const group = new THREE.Group();
  const fallback = buildFallbackMesh();
  group.add(fallback);

  loadModel(model)
    .then((gltf) => {
      const instance = gltf.scene.clone(true);

      const box = new THREE.Box3().setFromObject(instance);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scale = TARGET_LENGTH / (size.z || 1);
      instance.scale.setScalar(scale);

      // Re-measure after scaling so the vehicle sits on the ground (y = 0).
      const scaledBox = new THREE.Box3().setFromObject(instance);
      instance.position.y -= scaledBox.min.y;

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
      console.error("Failed to load vehicle model:", model, err);
    });

  return group;
}
