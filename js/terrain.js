import * as THREE from "three";
import {
  nearestTrackSample,
  isOnTrack as trackIsOnTrack,
  trackElevationAt,
  TRACK_WIDTH,
  trackBounds,
} from "./track.js";

// World size and features. The circuit's shape lives in track.js; this
// module turns it (plus a scattering of lakes and surrounding mountains)
// into terrain height/color data.
export const TERRAIN_SIZE = 300;

// Multiple shallow lakes scattered around the valley (not just one deep
// lake), each with its own center/radius.
export const LAKES = [
  { center: new THREE.Vector2(0, 4), radius: 11 },
  { center: new THREE.Vector2(-38, -18), radius: 8 },
  { center: new THREE.Vector2(32, 30), radius: 7 },
];
// Kept for any code that still expects a single "main" lake.
export const LAKE_CENTER = LAKES[0].center;
export const LAKE_RADIUS = LAKES[0].radius;
export const WATER_LEVEL = 0;

// The playable valley ends and the surrounding treeline/forest ring
// begins here (see decorations.js's forest-ring spawner). Beyond the
// forest, a few gentle mountains rise up as a distant backdrop — they
// sit outside the forest ring so they never interfere with driving.
export const VALLEY_RADIUS = trackBounds() + 22;
export const MOUNTAIN_MAX_HEIGHT = 38;

// How much the valley's off-road terrain rolls/undulates: 0 = fully flat
// (default), 1 = full rolling hills as originally authored. Values in
// between scale the hill amplitude linearly. Doesn't affect the track
// surface itself (always flat, see trackElevationAt), lake depressions,
// or the distant mountain backdrop.
export const VALLEY_FLATNESS = 0;

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function fieldHills(x, z) {
  if (VALLEY_FLATNESS <= 0) return 0;
  return (
    VALLEY_FLATNESS *
    (1.4 * Math.sin(x * 0.06) * Math.cos(z * 0.06) +
      0.6 * Math.sin(x * 0.15 + z * 0.1))
  );
}

// Very shallow lakes so the truck can drive through without submerging or
// getting bogged down; deep enough to still read as water visually.
function lakeDepth(x, z) {
  let depth = 0;
  for (const lake of LAKES) {
    const d = Math.hypot(x - lake.center.x, z - lake.center.y);
    const t = smoothstep(lake.radius, lake.radius * 0.4, d);
    depth = Math.min(depth, -0.6 * t);
  }
  return depth;
}

/** Signed distance to the nearest lake's edge (negative = inside a lake). */
export function distanceToNearestLake(x, z) {
  let min = Infinity;
  for (const lake of LAKES) {
    const d = Math.hypot(x - lake.center.x, z - lake.center.y) - lake.radius;
    if (d < min) min = d;
  }
  return min;
}

// A handful of gentle, rolling mountains rising up beyond the forest
// ring. The rise doesn't start until well past the forest (VALLEY_RADIUS
// + 20), so the mountains are purely a distant backdrop and never
// intrude on the drivable/forested play area.
function mountainHeight(x, z, r, theta) {
  const ridgeNoise =
    0.6 +
    0.25 * Math.sin(theta * 4 + Math.sin(theta * 2) * 1.5) +
    0.15 * Math.sin(theta * 11 + x * 0.015);
  const rise = smoothstep(VALLEY_RADIUS + 20, VALLEY_RADIUS + 90, r);
  return rise * MOUNTAIN_MAX_HEIGHT * ridgeNoise;
}

/** Returns terrain height at world (x, z), used both for mesh generation and truck physics. */
export function getHeight(x, z) {
  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);

  const sample = nearestTrackSample(x, z);
  const blend =
    1 - smoothstep(TRACK_WIDTH / 2, TRACK_WIDTH / 2 + 5, sample.distance);
  const fields = fieldHills(x, z);
  const track = trackElevationAt(sample.index);
  let height = THREE.MathUtils.lerp(fields, track, blend);

  height += lakeDepth(x, z);
  height += mountainHeight(x, z, r, theta);
  return height;
}

export function isOnTrack(x, z) {
  return trackIsOnTrack(x, z);
}

// Road paint: thin solid white edge lines that follow the spline track
// (distance-from-centerline based, so it works for any track shape, not
// just a circle). No centerline dashes — plain asphalt in the middle.
const EDGE_BAND = 0.35;

// Ground color palette, keyed by terrain feature.
const COLOR_GRASS = new THREE.Color(0x3d7a3c);
const COLOR_DIRT = new THREE.Color(0x8a6a4a);
const COLOR_ASPHALT = new THREE.Color(0x37373d);
const COLOR_ROAD_EDGE_LINE = new THREE.Color(0xf2f2f2);
const COLOR_SAND = new THREE.Color(0xd9c17a);
const COLOR_MOUNTAIN_ROCK = new THREE.Color(0x6e6a67);
const COLOR_SNOW = new THREE.Color(0xf4f7fb);

function roadPaint(sample) {
  const halfWidth = TRACK_WIDTH / 2;
  if (sample.distance > halfWidth - EDGE_BAND) return "edge";
  return "asphalt";
}

export function buildGround() {
  const segments = 180;
  const geometry = new THREE.PlaneGeometry(
    TERRAIN_SIZE,
    TERRAIN_SIZE,
    segments,
    segments,
  );
  geometry.rotateX(-Math.PI / 2);

  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const y = getHeight(x, z);
    position.setY(i, y);

    const distToLake = distanceToNearestLake(x, z);
    const sample = nearestTrackSample(x, z);
    let color;
    if (y > 30) {
      color = COLOR_SNOW;
    } else if (y > 12) {
      color = COLOR_MOUNTAIN_ROCK;
    } else if (sample.distance < TRACK_WIDTH / 2) {
      color =
        roadPaint(sample) === "edge" ? COLOR_ROAD_EDGE_LINE : COLOR_ASPHALT;
    } else if (distToLake < 2) {
      color = COLOR_SAND;
    } else if (y > 3) {
      color = COLOR_DIRT;
    } else {
      color = COLOR_GRASS;
    }
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.02,
  });

  const ground = new THREE.Mesh(geometry, material);
  ground.receiveShadow = true;
  return ground;
}

export function buildWater() {
  const group = new THREE.Group();
  for (const lake of LAKES) {
    const geometry = new THREE.CircleGeometry(lake.radius * 1.15, 48);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshStandardMaterial({
      color: 0xd97b4a,
      transparent: true,
      opacity: 0.75,
      roughness: 0.15,
      metalness: 0.3,
    });
    const water = new THREE.Mesh(geometry, material);
    water.position.set(lake.center.x, WATER_LEVEL, lake.center.y);
    group.add(water);
  }
  return group;
}
