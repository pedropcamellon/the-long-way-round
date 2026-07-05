import * as THREE from "three";

const furMaterial = new THREE.MeshStandardMaterial({
  color: 0xa9744f,
  roughness: 0.9,
});
const bellyMaterial = new THREE.MeshStandardMaterial({
  color: 0xe8d3b8,
  roughness: 0.9,
});

/** Builds a tiny low-poly critter (rabbit-like) that hops around the forest floor. */
export function buildCritter() {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 6),
    furMaterial,
  );
  body.scale.set(1, 0.9, 1.3);
  body.position.y = 0.22;
  group.add(body);

  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 6),
    bellyMaterial,
  );
  belly.position.set(0, 0.16, 0.12);
  group.add(belly);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 6),
    furMaterial,
  );
  head.position.set(0, 0.34, 0.26);
  group.add(head);

  const earGeo = new THREE.ConeGeometry(0.04, 0.22, 6);
  const leftEar = new THREE.Mesh(earGeo, furMaterial);
  leftEar.position.set(-0.06, 0.5, 0.26);
  leftEar.rotation.z = -0.15;
  group.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, furMaterial);
  rightEar.position.set(0.06, 0.5, 0.26);
  rightEar.rotation.z = 0.15;
  group.add(rightEar);

  const tail = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 6, 6),
    bellyMaterial,
  );
  tail.position.set(0, 0.24, -0.32);
  group.add(tail);

  group.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = true;
  });

  return group;
}
