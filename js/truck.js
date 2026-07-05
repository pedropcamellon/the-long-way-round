import * as THREE from "three";
import { getHeight, WATER_LEVEL } from "./terrain.js";
import { getStartPose, crossedFinishLine } from "./track.js";
import { isPressed } from "./controls.js";
import { buildTruckMesh } from "./models/truck-model.js";
import { resolveCollisions } from "./collisions.js";

const MAX_SPEED = 22; // world units / second
const ACCELERATION = 14;
const BRAKE_DECEL = 20;
const NATURAL_DECEL = 6;
const TURN_SPEED = 2.2; // radians / second at full speed
const WATER_DRAG = 0.4;
const MAX_SPEED_IN_WATER = MAX_SPEED * 0.5;

export class Truck {
  constructor(scene, appearance = {}) {
    this.scene = scene;
    this.mesh = buildTruckMesh(appearance);
    scene.add(this.mesh);

    const start = getStartPose();
    this.position = new THREE.Vector2(start.x, start.z);
    this.heading = start.heading;
    this.speed = 0;
    this.justCrossedFinish = false;
  }

  /** Rebuilds the visual mesh with a new vehicle model/color, keeping current position. */
  setAppearance(appearance) {
    this.scene.remove(this.mesh);
    this.mesh = buildTruckMesh(appearance);
    this.scene.add(this.mesh);
  }

  reset() {
    const start = getStartPose();
    this.position.set(start.x, start.z);
    this.heading = start.heading;
    this.speed = 0;
    this.justCrossedFinish = false;
  }

  update(delta, decorations, wildlife) {
    const accelerating = isPressed("w", "W", "ArrowUp");
    const braking = isPressed("s", "S", "ArrowDown");
    const turningLeft = isPressed("a", "A", "ArrowLeft");
    const turningRight = isPressed("d", "D", "ArrowRight");

    const height = getHeight(this.position.x, this.position.y);
    const inWater = height < WATER_LEVEL - 0.15;

    if (accelerating) {
      this.speed += ACCELERATION * delta;
    } else if (braking) {
      this.speed -= BRAKE_DECEL * delta;
    } else {
      this.speed -= Math.sign(this.speed) * NATURAL_DECEL * delta;
    }

    if (inWater) {
      // Water slows the truck but never stops it dead — keep it drivable so
      // it can always climb back out of a lake under power.
      this.speed -= Math.sign(this.speed) * WATER_DRAG * MAX_SPEED * delta;
      this.speed = THREE.MathUtils.clamp(
        this.speed,
        -MAX_SPEED_IN_WATER,
        MAX_SPEED_IN_WATER,
      );
    }

    this.speed = THREE.MathUtils.clamp(this.speed, -MAX_SPEED * 0.5, MAX_SPEED);
    if (Math.abs(this.speed) < 0.05) this.speed = 0;

    const turnFactor = THREE.MathUtils.clamp(this.speed / MAX_SPEED, -1, 1);
    if (turningLeft)
      this.heading += TURN_SPEED * delta * (0.4 + Math.abs(turnFactor));
    if (turningRight)
      this.heading -= TURN_SPEED * delta * (0.4 + Math.abs(turnFactor));

    const dx = Math.sin(this.heading) * this.speed * delta;
    const dz = Math.cos(this.heading) * this.speed * delta;
    let nextX = this.position.x + dx;
    let nextZ = this.position.y + dz;

    const collision =
      decorations || wildlife
        ? resolveCollisions(
            this,
            [decorations, wildlife].filter(Boolean),
            nextX,
            nextZ,
          )
        : null;
    if (collision) {
      nextX = collision.x;
      nextZ = collision.z;
    }

    const prevPos = { x: this.position.x, y: this.position.y };
    this.position.x = nextX;
    this.position.y = nextZ;
    this.justCrossedFinish = crossedFinishLine(prevPos, {
      x: this.position.x,
      y: this.position.y,
    });

    // Sample neighbouring heights for a pitch/roll tilt (2.5D feel).
    const h = getHeight(this.position.x, this.position.y);
    const hForward = getHeight(
      this.position.x + Math.sin(this.heading) * 0.6,
      this.position.y + Math.cos(this.heading) * 0.6,
    );
    const hSide = getHeight(
      this.position.x + Math.cos(this.heading) * 0.6,
      this.position.y - Math.sin(this.heading) * 0.6,
    );

    // Keep the truck riding on top of the surface: never let its body sink
    // below the water line (or into a terrain dip), so it looks like it's
    // driving over the ground rather than clipping through it.
    const restY = Math.max(h, WATER_LEVEL) + 0.05;
    this.mesh.position.set(this.position.x, restY, this.position.y);
    this.mesh.rotation.y = this.heading;
    this.mesh.rotation.x = Math.atan2(h - hForward, 0.6);
    this.mesh.rotation.z = Math.atan2(hSide - h, 0.6);

    return { inWater, height: h };
  }

  get speedMph() {
    return Math.abs(this.speed) * 2.237;
  }
}
