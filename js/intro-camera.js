import * as THREE from "three";

/**
 * A slow orbiting/panning camera shown behind the welcome overlay, sweeping
 * over the track and surrounding forest before the player starts the race.
 */
export class IntroCamera {
  constructor(
    camera,
    { radius = 70, height = 32, center = new THREE.Vector3(0, 0, 0) } = {},
  ) {
    this.camera = camera;
    this.radius = radius;
    this.height = height;
    this.center = center;
    this.angleSpeed = 0.05; // radians / second
  }

  update(elapsed) {
    const angle = elapsed * this.angleSpeed;
    const bob = Math.sin(elapsed * 0.15) * 6;

    this.camera.position.set(
      this.center.x + Math.cos(angle) * this.radius,
      this.height + bob,
      this.center.z + Math.sin(angle) * this.radius,
    );
    this.camera.lookAt(this.center.x, 2, this.center.z);
  }
}
