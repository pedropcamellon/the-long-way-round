import * as THREE from "three";
import { buildGround, buildWater } from "./terrain.js";
import { scatterDecorations } from "./decorations.js";
import { spawnWildlife } from "./wildlife.js";
import { Truck } from "./truck.js";
import { getStartPose, TRACK_WIDTH, trackBounds } from "./track.js";
import { buildFinishArch } from "./models/finish-arch-model.js";
import { createSceneRig } from "./scene-rig.js";
import { FollowCamera } from "./camera-rig.js";
import { IntroCamera } from "./intro-camera.js";
import { RaceHud } from "./race-hud.js";
import { VehiclePicker } from "./vehicle-picker.js";

const { scene, camera, renderer } = createSceneRig();

scene.add(buildGround());
scene.add(buildWater());
const decorations = scatterDecorations(scene);
const wildlife = spawnWildlife(scene);

const startPose = getStartPose();
const finishArch = buildFinishArch(
  { x: startPose.x, y: startPose.z },
  startPose.heading,
  TRACK_WIDTH,
);
scene.add(finishArch.group);

const truck = new Truck(scene);
const followCamera = new FollowCamera(camera);
const introCamera = new IntroCamera(camera, {
  radius: trackBounds() + 30,
  height: 36,
});
const hud = new RaceHud();
const vehiclePicker = new VehiclePicker();

hud.onStart(() => {
  vehiclePicker.setActive(false);
  truck.setAppearance(vehiclePicker.selected);
  truck.reset();
  followCamera.snapTo(truck);
});

hud.onPauseToggle(() => {});

hud.onResume(() => followCamera.snapTo(truck));

hud.onRestart(() => {
  truck.reset();
  followCamera.snapTo(truck);
});

hud.onExit(() => {
  vehiclePicker.setActive(true);
});

vehiclePicker.onConfirm(() => hud.startBtn.click());

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.1);
  const elapsed = clock.getElapsedTime();

  finishArch.update(elapsed);
  decorations.update(delta, elapsed);
  wildlife.update(delta, elapsed);

  if (hud.running && !hud.paused) {
    truck.update(delta, decorations, wildlife);
    hud.tick(delta, truck);
    followCamera.update(truck);
  } else if (!hud.running) {
    introCamera.update(elapsed);
  }

  renderer.render(scene, camera);
}

// Position the truck sensibly before the game starts; the intro camera
// takes over until the player clicks "Start Engine".
truck.update(0, decorations, wildlife);

animate();
