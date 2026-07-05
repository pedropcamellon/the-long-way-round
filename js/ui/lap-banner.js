// Big animated banner + confetti burst shown on race start and lap
// completions. Pure DOM/CSS driven so it layers cleanly over the canvas.

const banner = document.getElementById("lap-banner");
const bannerText = document.getElementById("lap-banner-text");
const confettiLayer = document.getElementById("confetti-layer");

const CONFETTI_COLORS = [
  "#ff5566",
  "#ffd166",
  "#4f8cff",
  "#4fd17f",
  "#ff9f4f",
  "#e685ff",
];

let hideTimeout = null;

function spawnConfetti(count = 60) {
  const width = window.innerWidth;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    const startX = Math.random() * width;
    const drift = (Math.random() - 0.5) * 200;
    const duration = 1.6 + Math.random() * 1.2;
    const delay = Math.random() * 0.3;
    const size = 6 + Math.random() * 6;
    const color =
      CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];

    piece.style.left = `${startX}px`;
    piece.style.width = `${size}px`;
    piece.style.height = `${size * 0.4}px`;
    piece.style.background = color;
    piece.style.setProperty("--drift", `${drift}px`);
    piece.style.animationDuration = `${duration}s`;
    piece.style.animationDelay = `${delay}s`;

    confettiLayer.appendChild(piece);
    piece.addEventListener("animationend", () => piece.remove());
  }
}

/** Shows the big banner with the given text and fires a confetti burst. */
export function triggerLapBanner(text) {
  if (!banner) return;

  bannerText.textContent = text;
  banner.classList.remove("show");
  // Force reflow so re-triggering the animation restarts it.
  void banner.offsetWidth;
  banner.classList.add("show");

  spawnConfetti();

  clearTimeout(hideTimeout);
  hideTimeout = setTimeout(() => {
    banner.classList.remove("show");
  }, 1800);
}
