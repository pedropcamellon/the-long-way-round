/**
 * Collision resolution between the truck and world decorations (rocks,
 * trees, wildlife). Kept separate from truck.js so vehicle physics and
 * collision rules can be reasoned about independently.
 *
 * Each collider type has its own handler (a small factory/strategy map)
 * so adding a new collider type just means adding a new entry below,
 * without touching the dispatch loop.
 */

const TRUCK_COLLISION_RADIUS = 1.1;

/** Solid rocks: stop the truck and push it back to just outside the rock. */
function handleSolidRock(truck, collider, dx, dz, dist, minDist) {
  truck.speed = 0;
  // Push the truck back to just outside the rock's radius, along the
  // direction from the rock to the truck's *current* (pre-move) position —
  // not the proposed next position. Boundary rocks are spaced so they
  // slightly overlap (no gaps in the wall), so the proposed position can
  // sit inside more than one rock at once; using the proposed position for
  // direction could yield a near-zero vector (or a different direction
  // each frame as a different overlapping rock resolves first), leaving
  // the truck oscillating in place instead of settling just outside.
  let nx = truck.position.x - collider.position.x;
  let nz = truck.position.y - collider.position.y;
  let len = Math.hypot(nx, nz);
  if (len < 0.0001) {
    // Truck center exactly on the rock center (degenerate case): push back
    // along its heading instead of a zero vector.
    nx = -Math.sin(truck.heading);
    nz = -Math.cos(truck.heading);
    len = 1;
  }
  nx /= len;
  nz /= len;
  return {
    x: collider.position.x + nx * (minDist + 0.01),
    z: collider.position.y + nz * (minDist + 0.01),
  };
}

/** Pushable rocks: shove the rock aside and let the truck keep moving. */
function handlePushableRock(truck, collider, dx, dz, dist, minDist, source) {
  source.nudgeRock(
    collider,
    truck.position.x,
    truck.position.y,
    Math.abs(truck.speed) * 0.6 + 1,
  );
  return null;
}

function handleRock(truck, collider, dx, dz, dist, minDist, source) {
  return collider.pushable
    ? handlePushableRock(truck, collider, dx, dz, dist, minDist, source)
    : handleSolidRock(truck, collider, dx, dz, dist, minDist);
}

/** Trees topple over on impact (bursting into log debris). */
function handleTree(truck, collider, dx, dz, dist, minDist, source) {
  if (collider.mesh.userData.fallen) return null;
  source.fellTree(collider);
  return null;
}

/** Critters topple over the same way trees do. */
function handleCritter(truck, collider, dx, dz, dist, minDist, source) {
  if (collider.mesh.userData.dead) return null;
  source.killCritter(collider);
  return null;
}

const COLLIDER_HANDLERS = {
  rock: handleRock,
  tree: handleTree,
  critter: handleCritter,
};

/**
 * Checks a proposed next position against rocks, (unfallen) trees, and
 * (live) critters, across one or more collider sources (e.g. decorations
 * and wildlife). Dispatches to the handler registered for the collider's
 * type in COLLIDER_HANDLERS.
 *
 * Returns `{ x, z }` to override the next position, or `null` if nothing
 * was hit. Mutates `truck.speed` directly as a side effect of impacts.
 */
export function resolveCollisions(truck, sources, nextX, nextZ) {
  for (const source of sources) {
    for (const collider of source.colliders) {
      if (collider.type === "tree" && collider.mesh.userData.fallen) continue;
      if (collider.type === "critter" && collider.mesh.userData.dead) continue;

      const dx = nextX - collider.position.x;
      const dz = nextZ - collider.position.y;
      const dist = Math.hypot(dx, dz);
      const minDist = TRUCK_COLLISION_RADIUS + collider.radius;
      if (dist >= minDist) continue;

      const handler = COLLIDER_HANDLERS[collider.type];
      if (!handler) continue;

      const result = handler(truck, collider, dx, dz, dist, minDist, source);
      if (result) return result;
    }
  }

  return null;
}
