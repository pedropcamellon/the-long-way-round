import * as THREE from "three";

/** Builds the renderer, scene, camera, and lighting shared by the game. */
export function createSceneRig() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xff9d5c);
  scene.fog = new THREE.Fog(0xff9d5c, 60, 160);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    400,
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  document.body.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight(0xffb37a, 0x3d2a1f, 0.65);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xff8a4c, 1.3);
  sun.position.set(60, 22, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -80;
  sun.shadow.camera.right = 80;
  sun.shadow.camera.top = 80;
  sun.shadow.camera.bottom = -80;
  scene.add(sun);

  // Cool, dim fill light from the opposite side, like sky-scatter at dusk.
  const fill = new THREE.DirectionalLight(0x5a6ea8, 0.25);
  fill.position.set(-40, 30, -30);
  scene.add(fill);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { scene, camera, renderer };
}
