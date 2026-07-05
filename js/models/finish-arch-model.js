import * as THREE from "three";

/**
 * Builds a start/finish arch: two poles, a crossbeam with a checkered
 * "START • FINISH" banner texture (drawn on a canvas), and a row of bulbs
 * along the crossbeam that chase/blink over time for a bit of life.
 */
export function buildFinishArch(position, tangentAngle, trackWidth) {
  const group = new THREE.Group();
  group.position.set(position.x, 0, position.y);
  group.rotation.y = tangentAngle;

  const poleHeight = 6.5;
  const poleMaterial = new THREE.MeshStandardMaterial({
    color: 0x2b2b33,
    roughness: 0.6,
    metalness: 0.3,
  });
  const poleGeo = new THREE.CylinderGeometry(0.25, 0.3, poleHeight, 10);

  const halfSpan = trackWidth / 2 + 1.2;
  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(poleGeo, poleMaterial);
    pole.position.set(side * halfSpan, poleHeight / 2, 0);
    pole.castShadow = true;
    group.add(pole);
  }

  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(halfSpan * 2 + 0.6, 0.5, 0.5),
    poleMaterial,
  );
  beam.position.set(0, poleHeight, 0);
  beam.castShadow = true;
  group.add(beam);

  // Banner: a plane with a canvas-drawn checkered pattern + text.
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  const checkerSize = 32;
  for (let y = 0; y < canvas.height; y += checkerSize) {
    for (let x = 0; x < canvas.width; x += checkerSize) {
      const isDark = (x / checkerSize + y / checkerSize) % 2 === 0;
      ctx.fillStyle = isDark ? "#111" : "#f5f5f5";
      ctx.fillRect(x, y, checkerSize, checkerSize);
    }
  }
  ctx.fillStyle = "rgba(230, 40, 40, 0.92)";
  ctx.fillRect(0, 60, canvas.width, 72);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 64px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("START / FINISH", canvas.width / 2, 96);

  const bannerTexture = new THREE.CanvasTexture(canvas);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(halfSpan * 1.7, 1.4),
    new THREE.MeshStandardMaterial({
      map: bannerTexture,
      side: THREE.DoubleSide,
      roughness: 0.8,
    }),
  );
  banner.position.set(0, poleHeight - 1.1, 0);
  group.add(banner);

  // Chasing bulb lights along the crossbeam.
  const bulbCount = 12;
  const bulbGeo = new THREE.SphereGeometry(0.1, 8, 8);
  const bulbs = [];
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    const bulbMaterial = new THREE.MeshStandardMaterial({
      color: 0xffe08a,
      emissive: 0xffb300,
      emissiveIntensity: 0.6,
    });
    const bulb = new THREE.Mesh(bulbGeo, bulbMaterial);
    bulb.position.set(-halfSpan + t * halfSpan * 2, poleHeight + 0.35, 0);
    group.add(bulb);
    bulbs.push(bulb);
  }

  return {
    group,
    /** Animate the chasing lights; call every frame with elapsed seconds. */
    update(elapsed) {
      const speed = 3.2;
      for (let i = 0; i < bulbs.length; i++) {
        const phase = elapsed * speed - i * 0.5;
        const glow = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(phase));
        bulbs[i].material.emissiveIntensity = glow;
      }
    },
  };
}
