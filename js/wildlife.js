import * as THREE from "three";
import { getHeight } from "./terrain.js";
import { randomPointOffTrack } from "./decorations.js";
import { buildBird } from "./models/bird-model.js";
import { buildCritter } from "./models/critter-model.js";

/**
 * Adds small ambient wildlife to the forest: birds circling above the trees
 * and ground critters hopping between waypoints. Purely decorative, no
 * collisions or gameplay effect.
 */
export function spawnWildlife(
  scene,
  { birdCount = 5, critterCount = 14, maxRadius = 100 } = {},
) {
  const birds = [];
  for (let i = 0; i < birdCount; i++) {
    const bird = buildBird();
    const center = randomPointOffTrack(maxRadius) ?? { x: 0, z: 0 };
    bird.userData.flight = {
      centerX: center.x,
      centerZ: center.z,
      radius: 6 + Math.random() * 10,
      height: 14 + Math.random() * 10,
      speed: 0.25 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
    };
    scene.add(bird);
    birds.push(bird);
  }

  const critters = [];
  const colliders = [];
  for (let i = 0; i < critterCount; i++) {
    // Keep critters well clear of the road, tucked into the forest.
    const point = randomPointOffTrack(maxRadius, 8);
    if (!point) continue;
    const critter = buildCritter();
    critter.position.set(point.x, getHeight(point.x, point.z), point.z);
    const home = new THREE.Vector2(point.x, point.z);
    critter.userData.hop = {
      home,
      target: home.clone(),
      progress: 1,
      speed: 0.8 + Math.random() * 0.6,
      waitTimer: Math.random() * 2,
      heading: 0,
    };
    // Same "hit" contract as trees: topple over and stay down.
    critter.userData.dead = false;
    critter.userData.fallProgress = 0;
    critter.userData.fallAxis = new THREE.Vector3(
      Math.random() - 0.5,
      0,
      Math.random() - 0.5,
    ).normalize();
    scene.add(critter);
    critters.push(critter);
    colliders.push({
      mesh: critter,
      type: "critter",
      position: home,
      radius: 0.3,
    });
  }

  function pickNewTarget(hop) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 1.5 + Math.random() * 3;
    hop.target.set(
      hop.home.x + Math.cos(angle) * dist,
      hop.home.y + Math.sin(angle) * dist,
    );
    hop.progress = 0;
  }

  return {
    colliders,
    update(delta, elapsed) {
      for (const bird of birds) {
        const f = bird.userData.flight;
        const angle = elapsed * f.speed + f.phase;
        bird.position.set(
          f.centerX + Math.cos(angle) * f.radius,
          f.height + Math.sin(elapsed * 1.5 + f.phase) * 0.6,
          f.centerZ + Math.sin(angle) * f.radius,
        );
        bird.rotation.y = -angle + Math.PI / 2;

        const flap = Math.sin(
          elapsed * bird.userData.flapSpeed + bird.userData.flapPhase,
        );
        bird.userData.leftWing.rotation.z = flap * 0.9;
        bird.userData.rightWing.rotation.z = -flap * 0.9;
      }

      for (const critter of critters) {
        if (critter.userData.dead) {
          if (critter.userData.fallProgress < 1) {
            critter.userData.fallProgress = Math.min(
              1,
              critter.userData.fallProgress + delta * 2.2,
            );
            const angle = critter.userData.fallProgress * (Math.PI / 2);
            critter.rotation.set(0, critter.rotation.y, 0);
            critter.rotateOnWorldAxis(critter.userData.fallAxis, angle);
          }
          continue;
        }

        const hop = critter.userData.hop;

        if (hop.progress >= 1) {
          hop.waitTimer -= delta;
          if (hop.waitTimer <= 0) {
            pickNewTarget(hop);
            hop.waitTimer = 1.5 + Math.random() * 2.5;
          }
          continue;
        }

        hop.progress = Math.min(1, hop.progress + delta * hop.speed);
        const x = THREE.MathUtils.lerp(hop.home.x, hop.target.x, hop.progress);
        const z = THREE.MathUtils.lerp(hop.home.y, hop.target.y, hop.progress);
        const hopHeight = Math.sin(hop.progress * Math.PI) * 0.3;
        critter.position.set(x, getHeight(x, z) + hopHeight, z);

        const dx = hop.target.x - hop.home.x;
        const dz = hop.target.y - hop.home.y;
        if (dx !== 0 || dz !== 0) {
          critter.rotation.y = Math.atan2(dx, dz);
        }

        if (hop.progress >= 1) {
          hop.home.copy(hop.target);
        }
      }
    },
    /** Knock the given critter collider over, same as a felled tree. */
    killCritter(collider) {
      collider.mesh.userData.dead = true;
    },
  };
}
