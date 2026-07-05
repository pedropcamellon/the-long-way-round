/**
 * Collision resolution between the truck and world decorations (rocks,
 * trees, wildlife). Kept separate from truck.js so vehicle physics and
 * collision rules can be reasoned about independently.
 */

const TRUCK_COLLISION_RADIUS = 1.1;

/**
 * Checks a proposed next position against rocks, (unfallen) trees, and
 * (live) critters, across one or more collider sources (e.g. decorations
 * and wildlife). Big rocks are solid: the truck is stopped in place.
 * Small rocks get shoved aside and the truck keeps moving through, slowed.
 * Trees topple over on impact (bursting into log debris) and the truck
 * keeps moving through, slowed. Critters topple over the same way trees
 * do, slowing the truck slightly.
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

      if (collider.type === "rock") {
        if (collider.pushable) {
          source.nudgeRock(
            collider,
            truck.position.x,
            truck.position.y,
            Math.abs(truck.speed) * 0.6 + 1,
          );
          truck.speed *= 0.7;
          continue;
        }
        truck.speed = 0;
        return { x: truck.position.x, z: truck.position.y };
      }

      if (collider.type === "tree") {
        source.fellTree(collider);
        truck.speed *= 0.5;
      }

      if (collider.type === "critter") {
        source.killCritter(collider);
        truck.speed *= 0.9;
      }
    }
  }

  return null;
}
