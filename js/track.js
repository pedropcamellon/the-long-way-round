import * as THREE from "three";

// A larger, closed, non-circular circuit defined by a smooth spline through
// a handful of hand-placed waypoints. Using a spline instead of a simple
// ring means the track can have straights, sweeping corners, and hairpins
// while still forming one closed loop.
const WAYPOINTS_2D = [
  [0, -78],
  [34, -74],
  [58, -50],
  [66, -14],
  [50, 18],
  [66, 46],
  [40, 72],
  [2, 66],
  [-18, 40],
  [-52, 46],
  [-72, 14],
  [-64, -24],
  [-34, -40],
  [-30, -66],
];

export const TRACK_WIDTH = 18;

const curve = new THREE.CatmullRomCurve3(
  WAYPOINTS_2D.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true,
  "catmullrom",
  0.5,
);

const SAMPLE_COUNT = 260;
const TRACK_LENGTH = curve.getLength();
const samplePoints = curve
  .getSpacedPoints(SAMPLE_COUNT)
  .map((p) => new THREE.Vector2(p.x, p.z));

// Precompute per-sample tangents (forward direction along the track).
const sampleTangents = samplePoints.map((p, i) => {
  const next = samplePoints[(i + 1) % samplePoints.length];
  const prev =
    samplePoints[(i - 1 + samplePoints.length) % samplePoints.length];
  return next.clone().sub(prev).normalize();
});

/** Finds the closest track sample to a world (x, z) point. */
export function nearestTrackSample(x, z) {
  let bestIndex = 0;
  let bestDist = Infinity;
  for (let i = 0; i < samplePoints.length; i++) {
    const dx = x - samplePoints[i].x;
    const dz = z - samplePoints[i].y;
    const dist = dx * dx + dz * dz;
    if (dist < bestDist) {
      bestDist = dist;
      bestIndex = i;
    }
  }
  return {
    index: bestIndex,
    distance: Math.sqrt(bestDist),
    tangent: sampleTangents[bestIndex],
    point: samplePoints[bestIndex],
  };
}

export function isOnTrack(x, z, margin = 0) {
  return nearestTrackSample(x, z).distance < TRACK_WIDTH / 2 + margin;
}

/** The track surface is kept flat/plain — only the surrounding mountains provide elevation. */
export function trackElevationAt(index) {
  return 0;
}

export function getStartPose() {
  const point = samplePoints[0];
  const tangent = sampleTangents[0];
  return {
    x: point.x,
    z: point.y,
    heading: Math.atan2(tangent.x, tangent.y),
  };
}

// A finish line gate: a short segment perpendicular to the track direction
// at the start point, spanning the full track width (with a little extra).
const startPoint = samplePoints[0];
const startTangent = sampleTangents[0];
const perpendicular = new THREE.Vector2(-startTangent.y, startTangent.x);
const gateHalfWidth = TRACK_WIDTH / 2 + 1;
export const FINISH_LINE = {
  a: startPoint.clone().addScaledVector(perpendicular, gateHalfWidth),
  b: startPoint.clone().addScaledVector(perpendicular, -gateHalfWidth),
  forward: startTangent.clone(),
};

/** 2D segment intersection test, returns true if (p1,p2) crosses (p3,p4). */
function segmentsIntersect(p1, p2, p3, p4) {
  const d1x = p2.x - p1.x;
  const d1y = p2.y - p1.y;
  const d2x = p4.x - p3.x;
  const d2y = p4.y - p3.y;
  const denom = d1x * d2y - d1y * d2x;
  if (Math.abs(denom) < 1e-9) return false;

  const dx = p3.x - p1.x;
  const dy = p3.y - p1.y;
  const t = (dx * d2y - dy * d2x) / denom;
  const u = (dx * d1y - dy * d1x) / denom;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

/**
 * Returns true if moving from prevPos to currPos (both THREE.Vector2-like
 * {x, y}) crosses the finish line gate in the forward driving direction.
 */
export function crossedFinishLine(prevPos, currPos) {
  const crossed = segmentsIntersect(
    prevPos,
    currPos,
    FINISH_LINE.a,
    FINISH_LINE.b,
  );
  if (!crossed) return false;
  const movement = new THREE.Vector2(
    currPos.x - prevPos.x,
    currPos.y - prevPos.y,
  );
  return movement.dot(FINISH_LINE.forward) > 0;
}

export function trackBounds() {
  let maxRadius = 0;
  for (const p of samplePoints) {
    maxRadius = Math.max(maxRadius, Math.hypot(p.x, p.y));
  }
  return maxRadius;
}

export { samplePoints, TRACK_LENGTH };
