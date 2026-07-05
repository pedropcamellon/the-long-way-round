import * as THREE from "three";
import {
  getHeight,
  isOnTrack,
  distanceToNearestLake,
  LAKES,
  VALLEY_RADIUS,
} from "./terrain.js";
import { buildTree } from "./models/tree-model.js";
import { buildRock } from "./models/rock-model.js";
import { buildNatureProp, buildTentProp } from "./models/nature-props.js";
import { buildLogDebris } from "./models/log-debris.js";

function tooCloseToLake(x, z, margin = 3) {
  return distanceToNearestLake(x, z) < margin;
}

// Keeps decorations from spawning right at the pavement edge, leaving a
// clear shoulder to drive off-road onto before hitting anything.
const ROAD_SHOULDER_MARGIN = 4;

function randomPointOffTrack(maxRadius, roadMargin = ROAD_SHOULDER_MARGIN) {
  // Reject-sample a point that is not on the road, not in the lake,
  // and stays inside the valley (before the mountain wall).
  for (let attempt = 0; attempt < 20; attempt++) {
    const x = (Math.random() * 2 - 1) * maxRadius;
    const z = (Math.random() * 2 - 1) * maxRadius;
    const r = Math.hypot(x, z);
    if (r > VALLEY_RADIUS - 4) continue;
    if (!isOnTrack(x, z, roadMargin) && !tooCloseToLake(x, z)) {
      return { x, z };
    }
  }
  return null;
}
export { randomPointOffTrack };

/** Jitters a point around a cluster center, re-checking it's still valid ground. */
function jitterAroundCluster(center, spread) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * spread;
    const x = center.x + Math.cos(angle) * dist;
    const z = center.z + Math.sin(angle) * dist;
    if (
      !isOnTrack(x, z, ROAD_SHOULDER_MARGIN) &&
      !tooCloseToLake(x, z) &&
      Math.hypot(x, z) < VALLEY_RADIUS - 4
    ) {
      return { x, z };
    }
  }
  return null;
}

/** Picks a point just off a lake's shore (outside the water, but close to it). */
function pointOnLakeShore(lake, minMargin, maxMargin) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const dist =
      lake.radius + minMargin + Math.random() * (maxMargin - minMargin);
    const x = lake.center.x + Math.cos(angle) * dist;
    const z = lake.center.y + Math.sin(angle) * dist;
    if (
      !isOnTrack(x, z, ROAD_SHOULDER_MARGIN) &&
      distanceToNearestLake(x, z) > minMargin - 0.5 &&
      Math.hypot(x, z) < VALLEY_RADIUS - 4
    ) {
      return { x, z };
    }
  }
  return null;
}

/**
 * Places trees and rocks in the world and returns a manager object the
 * game loop can use to check truck collisions and animate falling trees.
 * Mesh construction itself lives in ./models/tree-model.js and
 * ./models/rock-model.js — this file only handles placement and state.
 */
export function scatterDecorations(
  scene,
  {
    treeCount = 20,
    rockCount = 10,
    clusterCount = 38,
    maxRadius = 120,
    propCount = 15,
  } = {},
) {
  const colliders = [];
  const debris = [];

  /** Spawns a small burst of log-debris pieces that explode outward and fall to the ground. */
  function explodeLogs(x, z) {
    const baseY = getHeight(x, z);
    const count = 3 + Math.floor(Math.random() * 3); // 3-5
    for (let i = 0; i < count; i++) {
      const piece = buildLogDebris();
      piece.position.set(x, baseY + 0.6, z);
      piece.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI,
      );
      scene.add(piece);

      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 3;
      debris.push({
        mesh: piece,
        velocity: new THREE.Vector3(
          Math.cos(angle) * speed,
          5 + Math.random() * 3,
          Math.sin(angle) * speed,
        ),
        angularVelocity: new THREE.Vector3(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 6,
        ),
        groundY: baseY,
        settled: false,
      });
    }
  }

  function spawnProp(x, z) {
    const prop = buildNatureProp();
    prop.position.set(x, getHeight(x, z), z);
    scene.add(prop);
  }

  function spawnTent(x, z) {
    const tent = buildTentProp();
    tent.position.set(x, getHeight(x, z), z);
    scene.add(tent);
  }

  function spawnTree(x, z) {
    const tree = buildTree();
    tree.position.set(x, getHeight(x, z), z);
    scene.add(tree);
    colliders.push({
      mesh: tree,
      type: "tree",
      position: new THREE.Vector2(x, z),
      radius: 0.7 * tree.scale.x,
    });
  }

  function spawnRock(x, z, sizeOptions) {
    const rock = buildRock(sizeOptions);
    const geoRadius = rock.userData.radius;
    rock.position.set(x, getHeight(x, z) + geoRadius * 0.3, z);
    scene.add(rock);
    colliders.push({
      mesh: rock,
      type: "rock",
      position: new THREE.Vector2(x, z),
      radius: geoRadius * 0.85,
      heightOffset: geoRadius * 0.3,
      pushable: rock.userData.pushable,
      velocity: new THREE.Vector2(0, 0),
    });
  }

  // Clusters: small groups of trees/rocks/props huddled around a random
  // center, for a denser, more natural-looking distribution. Most of the
  // world's decoration comes from clusters rather than uniform scattering,
  // so the valley reads as pockets of forest/camps rather than evenly
  // sprinkled clutter.
  for (let i = 0; i < clusterCount; i++) {
    const center = randomPointOffTrack(maxRadius, 6);
    if (!center) continue;

    const clusterTrees = 4 + Math.floor(Math.random() * 5); // 4-8
    for (let t = 0; t < clusterTrees; t++) {
      const point = jitterAroundCluster(center, 6);
      if (point) spawnTree(point.x, point.z);
    }

    const clusterRocks =
      Math.random() < 0.7 ? 1 + Math.floor(Math.random() * 2) : 0; // 0-2
    for (let r = 0; r < clusterRocks; r++) {
      const point = jitterAroundCluster(center, 4);
      if (point) spawnRock(point.x, point.z, { pushable: true });
    }

    // A few nature-kit props (tents/mushrooms/bushes/logs/rocks) tucked
    // into the cluster for extra visual density, purely decorative.
    const clusterProps = 2 + Math.floor(Math.random() * 4); // 2-5
    for (let p = 0; p < clusterProps; p++) {
      const point = jitterAroundCluster(center, 7);
      if (point) spawnProp(point.x, point.z);
    }
  }

  // A small number of loose trees/rocks/props scattered outside clusters,
  // just enough to avoid the valley feeling like isolated islands of
  // decoration with completely bare ground between them.
  for (let i = 0; i < treeCount; i++) {
    const point = randomPointOffTrack(maxRadius);
    if (point) spawnTree(point.x, point.z);
  }

  // A square wall of big boulders around the playable field. The valley
  // itself is circular, but the boundary is laid out as a square (simpler
  // to reason about and guarantees full coverage past the circle's
  // corners) so the truck can't drive past it in any direction.
  {
    const half = VALLEY_RADIUS - 2;
    const rockSpacing = 3;
    const perimeter = half * 8; // 4 sides of length 2*half
    const ringRockCount = Math.round(perimeter / rockSpacing);
    for (let i = 0; i < ringRockCount; i++) {
      const t = (i / ringRockCount) * 4; // 0-4, one full lap of the square
      const side = Math.floor(t);
      const frac = (t - side) * 2 * half - half; // -half..half along the side
      let x;
      let z;
      if (side === 0) {
        x = frac;
        z = -half;
      } else if (side === 1) {
        x = half;
        z = frac;
      } else if (side === 2) {
        x = -frac;
        z = half;
      } else {
        x = -half;
        z = -frac;
      }
      if (!isOnTrack(x, z, ROAD_SHOULDER_MARGIN) && !tooCloseToLake(x, z)) {
        spawnRock(x, z, { minRadius: 1.4, maxRadius: 2.2, pushable: false });
      }
    }
  }

  for (let i = 0; i < rockCount; i++) {
    const point = randomPointOffTrack(maxRadius);
    if (point) spawnRock(point.x, point.z, { pushable: true });
  }

  for (let i = 0; i < propCount; i++) {
    const point = randomPointOffTrack(maxRadius, 2);
    if (point) spawnProp(point.x, point.z);
  }

  // Small tent camps on the shore of each lake, bigger than the loose
  // ground-clutter props so they read clearly from a distance.
  for (const lake of LAKES) {
    const tentCount = 1 + Math.floor(Math.random() * 3); // 1-3
    for (let i = 0; i < tentCount; i++) {
      const point = pointOnLakeShore(lake, 3, 8);
      if (point) spawnTent(point.x, point.z);
    }
  }

  return {
    colliders,
    /** Advance falling-tree animations, ambient sway, and pushed-rock sliding. */
    update(delta, elapsed) {
      for (const c of colliders) {
        if (c.type === "tree") {
          const data = c.mesh.userData;

          if (data.fallen) {
            if (data.fallProgress < 1) {
              data.fallProgress = Math.min(1, data.fallProgress + delta * 1.6);
              const angle = data.fallProgress * (Math.PI / 2);
              c.mesh.rotation.set(0, c.mesh.rotation.y, 0);
              c.mesh.rotateOnWorldAxis(data.fallAxis, angle);
            }
          } else if (data.canopy) {
            const t = elapsed * data.swaySpeed + data.swayPhase;
            data.canopy.rotation.z = Math.sin(t) * data.swayAmount;
            data.canopy.rotation.x = Math.cos(t * 0.8) * data.swayAmount * 0.6;
          }
        } else if (c.type === "rock" && c.pushable) {
          if (c.velocity.lengthSq() < 0.0001) continue;

          c.position.x += c.velocity.x * delta;
          c.position.y += c.velocity.y * delta;
          c.velocity.multiplyScalar(Math.max(0, 1 - delta * 3));

          c.mesh.position.x = c.position.x;
          c.mesh.position.z = c.position.y;
          c.mesh.position.y =
            getHeight(c.position.x, c.position.y) + c.heightOffset;
        }
      }

      // Explosion physics for log debris spawned when trees topple.
      for (const d of debris) {
        if (d.settled) continue;

        d.velocity.y -= 18 * delta;
        d.mesh.position.x += d.velocity.x * delta;
        d.mesh.position.y += d.velocity.y * delta;
        d.mesh.position.z += d.velocity.z * delta;
        d.mesh.rotation.x += d.angularVelocity.x * delta;
        d.mesh.rotation.y += d.angularVelocity.y * delta;
        d.mesh.rotation.z += d.angularVelocity.z * delta;

        if (d.mesh.position.y <= d.groundY) {
          d.mesh.position.y = d.groundY;
          d.velocity.set(0, 0, 0);
          d.angularVelocity.set(0, 0, 0);
          d.settled = true;
        }
      }
    },
    /** Knock the given tree collider over and burst its logs outward. */
    fellTree(collider) {
      collider.mesh.userData.fallen = true;
      explodeLogs(collider.position.x, collider.position.y);
    },
    /** Shove a pushable rock collider away from (fromX, fromZ) at the given speed. */
    nudgeRock(collider, fromX, fromZ, speed) {
      const dx = collider.position.x - fromX;
      const dz = collider.position.y - fromZ;
      const dist = Math.hypot(dx, dz) || 1;
      collider.velocity.set((dx / dist) * speed, (dz / dist) * speed);
    },
  };
}
