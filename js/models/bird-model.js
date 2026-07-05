import * as THREE from "three";

const bodyMaterial = new THREE.MeshStandardMaterial({
  color: 0x2e2e33,
  roughness: 0.7,
});
const wingMaterial = new THREE.MeshStandardMaterial({
  color: 0x3a3a40,
  roughness: 0.6,
  side: THREE.DoubleSide,
});

/** Builds a tiny low-poly bird with two flappable wings. */
export function buildBird() {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.4, 6),
    bodyMaterial,
  );
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const wingGeo = new THREE.PlaneGeometry(0.35, 0.14);

  const leftWing = new THREE.Mesh(wingGeo, wingMaterial);
  leftWing.position.set(-0.16, 0, 0);
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, wingMaterial);
  rightWing.position.set(0.16, 0, 0);
  group.add(rightWing);

  group.userData = {
    leftWing,
    rightWing,
    flapSpeed: 6 + Math.random() * 3,
    flapPhase: Math.random() * Math.PI * 2,
  };

  return group;
}
