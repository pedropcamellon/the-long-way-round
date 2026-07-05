import { triggerLapBanner } from "./ui/lap-banner.js";

/**
 * Wraps the HUD DOM elements and lap/timer bookkeeping so main.js doesn't
 * need to touch the DOM directly.
 */
export class RaceHud {
  constructor() {
    this.overlay = document.getElementById("overlay");
    this.startBtn = document.getElementById("start-btn");
    this.speedEl = document.getElementById("speed-value");
    this.lapEl = document.getElementById("lap-value");
    this.lapCountEl = document.getElementById("lap-count-value");
    this.bestLapEl = document.getElementById("best-lap-value");

    this.running = false;
    this.elapsed = 0;
    this.lapCount = 0;
    this.bestLap = null;
  }

  /** Registers the callback fired when the player clicks "Start Engine". */
  onStart(callback) {
    this.startBtn.addEventListener("click", () => {
      this.elapsed = 0;
      this.lapCount = 0;
      this.bestLap = null;
      this.lapCountEl.textContent = "0";
      this.bestLapEl.textContent = "--";
      this.overlay.style.display = "none";
      this.running = true;
      callback();
      triggerLapBanner("Go!");
    });
  }

  /** Advances lap timing; returns true if this tick completed a lap. */
  tick(delta, truck) {
    if (!this.running) return;

    this.elapsed += delta;
    this.speedEl.textContent = truck.speedKmh.toFixed(0);
    this.lapEl.textContent = this.elapsed.toFixed(1);

    if (truck.justCrossedFinish && this.elapsed > 2) {
      this.lapCount += 1;
      const isBest = this.bestLap === null || this.elapsed < this.bestLap;
      if (isBest) {
        this.bestLap = this.elapsed;
        this.bestLapEl.textContent = this.bestLap.toFixed(1);
      }
      this.lapCountEl.textContent = String(this.lapCount);
      triggerLapBanner(
        isBest ? `Lap ${this.lapCount} — Best!` : `Lap ${this.lapCount}`,
      );
      this.elapsed = 0;
    }
  }
}
