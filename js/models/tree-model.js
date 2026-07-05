import * as THREE from "three";

const trunkMaterial = new THREE.MeshStandardMaterial({
  color: 0x6b4a2f,
  roughness: 0.9,
});
const branchMaterial = new THREE.MeshStandardMaterial({
  color: 0x5a3f28,
  roughness: 0.9,
});
const leafMaterials = [
  new THREE.MeshStandardMaterial({ color: 0x3f9142, roughness: 0.85 }),
  new THREE.MeshStandardMaterial({ color: 0x4fae55, roughness: 0.85 }),
  new THREE.MeshStandardMaterial({ color: 0x2f7d3a, roughness: 0.85 }),
];

/**
 * A nicer-looking tree: a trunk with a few sphere-capped branches poking
 * out, topped with a cluster of overlapping spheres for foliage. Using
 * spheres everywhere keeps it simple/rounded rather than faceted.
 *
 * Attaches userData needed by the gameplay layer (fall state/animation)
 * so `decorations.js` doesn't need to know how the tree is built.
 */
export function buildTree() {
  const group = new THREE.Group();

  const trunkHeight = 1.8 + Math.random() * 0.9;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.2, trunkHeight, 8),
    trunkMaterial,
  );
  trunk.position.y = trunkHeight / 2;
  trunk.rotation.z = (Math.random() - 0.5) * 0.15;
  trunk.castShadow = true;
  group.add(trunk);

  // A few short branches jutting out partway up the trunk, each capped
  // with a small sphere so they read as leafy twigs rather than sticks.
  const branchCount = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < branchCount; i++) {
    const branchAngle = Math.random() * Math.PI * 2;
    const branchHeight = trunkHeight * (0.45 + Math.random() * 0.35);
    const branchLength = 0.5 + Math.random() * 0.3;
    const branchTilt = Math.PI / 3 + Math.random() * 0.3;

    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.07, branchLength, 5),
      branchMaterial,
    );
    branch.position.set(0, branchHeight, 0);
    branch.rotation.set(branchTilt, branchAngle, 0);
    branch.translateY(branchLength / 2);
    branch.castShadow = true;
    group.add(branch);

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.35 + Math.random() * 0.15, 8, 8),
      leafMaterials[Math.floor(Math.random() * leafMaterials.length)],
    );
    const tipOffset = new THREE.Vector3(0, branchLength, 0).applyEuler(
      new THREE.Euler(branchTilt, branchAngle, 0),
    );
    tip.position.set(tipOffset.x, branchHeight + tipOffset.y, tipOffset.z);
    tip.castShadow = true;
    group.add(tip);
  }

  const canopy = new THREE.Group();
  canopy.position.y = trunkHeight * 0.95;
  group.add(canopy);

  // Cluster of overlapping spheres for the main foliage mass.
  const clumpCount = 6 + Math.floor(Math.random() * 3);
  for (let i = 0; i < clumpCount; i++) {
    const angle = (i / clumpCount) * Math.PI * 2 + Math.random() * 0.6;
    const radial = 0.3 + Math.random() * 0.35;
    const heightJitter = Math.random() * 0.85;
    const size = 0.55 + Math.random() * 0.45;

    const clump = new THREE.Mesh(
      new THREE.SphereGeometry(size, 10, 8),
      leafMaterials[Math.floor(Math.random() * leafMaterials.length)],
    );
    clump.position.set(
      Math.cos(angle) * radial,
      heightJitter,
      Math.sin(angle) * radial,
    );
    clump.castShadow = true;
    canopy.add(clump);
  }

  // A crowning sphere on top so the silhouette isn't flat.
  const top = new THREE.Mesh(
    new THREE.SphereGeometry(0.6 + Math.random() * 0.3, 10, 8),
    leafMaterials[Math.floor(Math.random() * leafMaterials.length)],
  );
  top.position.y = 1.1 + Math.random() * 0.3;
  top.castShadow = true;
  canopy.add(top);

  group.scale.setScalar(0.85 + Math.random() * 0.5);
  group.userData.type = "tree";
  group.userData.fallen = false;
  group.userData.fallProgress = 0;
  group.userData.fallAxis = new THREE.Vector3(
    Math.random() - 0.5,
    0,
    Math.random() - 0.5,
  ).normalize();
  // Sway animation state: the canopy gently rocks in the "wind" so the
  // forest doesn't look static.
  group.userData.canopy = canopy;
  group.userData.swayPhase = Math.random() * Math.PI * 2;
  group.userData.swaySpeed = 0.6 + Math.random() * 0.5;
  group.userData.swayAmount = 0.03 + Math.random() * 0.04;
  return group;
}
