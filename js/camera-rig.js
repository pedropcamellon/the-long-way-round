import * as THREE from "three";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const BASE_OFFSET = new THREE.Vector3(0, 4.5, -9);

/**
 * A simple third-person follow camera that trails behind the truck's
 * heading, with scroll-wheel zoom in/out.
 */
export class FollowCamera {
  constructor(camera) {
    this.camera = camera;
    this.zoom = 1;
    this.target = new THREE.Vector3();

    window.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoom = THREE.MathUtils.clamp(
          this.zoom + e.deltaY * 0.001,
          MIN_ZOOM,
          MAX_ZOOM,
        );
      },
      { passive: false },
    );
  }

  /** Instantly snaps the camera to its target position (no smoothing). */
  snapTo(truck) {
    this.update(truck, 1);
  }

  update(truck, lerpFactor = 0.08) {
    const rotatedOffset = BASE_OFFSET.clone()
      .multiplyScalar(this.zoom)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), truck.heading);
    this.target.copy(truck.mesh.position).add(rotatedOffset);
    this.camera.position.lerp(this.target, lerpFactor);
    this.camera.lookAt(
      truck.mesh.position.x,
      truck.mesh.position.y + 1.2,
      truck.mesh.position.z,
    );
  }
}
