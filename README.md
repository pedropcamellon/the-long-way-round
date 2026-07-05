# Circuit Runner

A small 2.5D truck racing demo built to learn [Three.js](https://threejs.org/) — this was my first time using the library.

## Idea

Try out core Three.js concepts (scene, camera, lighting, meshes, materials, shadows) by building something more interesting than a cube: a little truck driving around a hilly circuit, with a lake to splash through, trees, and rocks scattered around.

## Stack

- **[Three.js](https://threejs.org/) r0.160.0** — the only real dependency, loaded straight from a CDN (unpkg) via a browser `<script type="importmap">`, mapping both `three` and `three/addons/` to the CDN build. No bundler, no npm install.
- **Vanilla JavaScript (ES modules)** — plain `import`/`export` across small, focused files under `js/`, no framework, no TypeScript, no build step.
- **`GLTFLoader`** (a Three.js addon) — loads `.glb` models for vehicles, trees, rocks, and ground clutter at runtime.
- **[Kenney Car Kit](https://kenney.nl/) & [Kenney Nature Kit](https://kenney.nl/)** (CC0 1.0, public domain) — the 3D model assets under `assets/cars/` and `assets/nature/` (vehicles, trees, rocks, flowers, mushrooms, bushes, etc.).
- **Plain HTML/CSS** — `index.html` + `style.css` for the HUD/overlay/vehicle picker, no CSS framework.
- **Jekyll** — the game lives as a static folder inside this Jekyll-powered portfolio site and is served as-is (no Jekyll processing of the game itself); can also be run/served independently as static files.

## What it covers

- A closed, non-circular circuit built from a Catmull-Rom spline through hand-placed waypoints (`js/track.js`), with distance-to-centerline queries used for road width, lap detection, and terrain blending.
- Procedural terrain via a heightmap function (`js/terrain.js`) — elevation that follows the track, a lake depression, and a surrounding mountain wall that bounds the valley.
- A paved road surface with dashed center line and solid edge lines, and a start/finish gate that's checked every frame for lap crossings.
- Decoration placement and fall-over state (`js/decorations.js`), with the actual meshes built by focused modules under `js/models/` (`truck-model.js`, `tree-model.js`, `rock-model.js`, `nature-props.js`) — trees, rocks, and ground clutter (flowers, mushrooms, bushes, grass, stumps) are real Kenney Nature Kit GLB models, loaded asynchronously behind lightweight procedural placeholders.
- Ambient wildlife (`js/wildlife.js`) — circling birds and hopping critters (`js/models/bird-model.js`, `js/models/critter-model.js`), purely decorative.
- A welcome screen with a horizontal vehicle-selection strip and color picker (`js/vehicle-picker.js`), backed by the Kenney Car Kit's vehicle GLBs (`js/models/truck-model.js`), plus a slow orbiting intro camera (`js/intro-camera.js`) shown until the race starts.
- Collision rules (`js/collisions.js`) kept separate from vehicle physics: big rocks stop the truck dead, small rocks get pushed aside, trees topple over on impact.
- Arcade vehicle physics (`js/truck.js`) — accelerate/brake/steer, terrain-following height and tilt, slowdown in water, a hard boundary at the valley edge.
- Lap timing and counting (`js/main.js`) driven by finish-line crossings, plus a third-person follow camera (`js/camera-rig.js`), HUD (`js/race-hud.js`), and render loop.

## File structure

- `index.html` — markup + HUD + welcome overlay
- `style.css` — HUD/overlay/vehicle-picker styling
- `js/main.js` — orchestration: wires everything together and runs the render loop
- `js/scene-rig.js` — renderer, scene, camera, lighting, resize handling
- `js/camera-rig.js` — third-person follow camera with scroll-wheel zoom
- `js/intro-camera.js` — slow orbiting camera shown during the welcome screen
- `js/race-hud.js` — HUD DOM bindings, start button, lap/timer bookkeeping
- `js/vehicle-picker.js` — welcome-screen vehicle strip + color picker UI
- `js/truck.js` — vehicle physics/state
- `js/collisions.js` — rock/tree collision rules
- `js/decorations.js` — tree/rock/nature-prop placement, fall animation, tree sway
- `js/wildlife.js` — ambient bird/critter spawning and animation
- `js/terrain.js` — heightmap, ground/water meshes, road paint
- `js/track.js` — circuit spline, elevation profile, finish line
- `js/controls.js` — keyboard input state
- `js/models/truck-model.js` — vehicle mesh loading (Kenney Car Kit GLBs) + color tinting
- `js/models/tree-model.js` — tree mesh loading (Kenney Nature Kit GLBs) + procedural fallback
- `js/models/rock-model.js` — rock mesh loading (Kenney Nature Kit GLBs) + procedural fallback
- `js/models/nature-props.js` — decorative ground clutter (flowers, mushrooms, bushes, grass, stumps)
- `js/models/finish-arch-model.js` — start/finish arch mesh + chasing lights
- `js/models/bird-model.js` — ambient bird mesh + wing-flap animation state
- `js/models/critter-model.js` — ambient critter (rabbit-like) mesh
- `js/ui/lap-banner.js` — animated lap/start banner + confetti burst
- `assets/cars/` — Kenney Car Kit assets (vehicle models + preview thumbnails)
- `assets/nature/` — Kenney Nature Kit assets (trees, rocks, plants, etc.)

## Run it

No build step — it's plain ES modules loaded via an import map pointing at the Three.js CDN build. Just serve the folder statically (or open through the Jekyll site at `/games/truck-racer/`).

Since the game uses ES modules, opening `index.html` directly from the filesystem (`file://`) won't work — it needs to be served over HTTP. From the project root, use any static file server, for example:

```bash
# Python 3
python3 -m http.server 8000

# Node.js (no install needed)
npx serve .
```

Then open `http://localhost:8000` (or the port/URL your server prints) in a browser.

## Controls

- `W` / `S` or `Arrow Up` / `Arrow Down` — accelerate / brake
- `A` / `D` or `Arrow Left` / `Arrow Right` — steer
- `Enter` — confirm vehicle/color choice and start the race (from the welcome screen)

## Notes

This is a learning project, not a polished game — no scoring/leaderboard, no opponents, and collisions are simple radius checks rather than full physics. Just exploring what Three.js can do.
