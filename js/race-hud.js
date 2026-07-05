import { triggerLapBanner } from "./ui/lap-banner.js";

/**
 * Wraps the HUD DOM elements and lap/timer bookkeeping so main.js doesn't
 * need to touch the DOM directly.
 */
export class RaceHud {
  constructor() {
    this.overlay = document.getElementById("overlay");
    this.startBtn = document.getElementById("start-btn");
    this.pauseBtn = document.getElementById("pause-btn");
    this.pauseOverlay = document.getElementById("pause-overlay");
    this.resumeBtn = document.getElementById("resume-btn");
    this.restartBtn = document.getElementById("restart-btn");
    this.exitBtn = document.getElementById("exit-btn");
    this.speedEl = document.getElementById("speed-value");
    this.lapEl = document.getElementById("lap-value");
    this.lapCountEl = document.getElementById("lap-count-value");
    this.bestLapEl = document.getElementById("best-lap-value");

    this.running = false;
    this.paused = false;
    this.elapsed = 0;
    this.lapCount = 0;
    this.bestLap = null;
  }

  /** Registers the callback fired when the player clicks "Start Engine". */
  onStart(callback) {
    this.startBtn.addEventListener("click", () => {
      this.resetLapState();
      this.overlay.style.display = "none";
      this.running = true;
      callback();
      triggerLapBanner("Go!");
    });
  }

  /** Resets lap/timer bookkeeping without touching running/paused state. */
  resetLapState() {
    this.elapsed = 0;
    this.lapCount = 0;
    this.bestLap = null;
    this.lapCountEl.textContent = "0";
    this.bestLapEl.textContent = "--";
  }

  /** Shows/hides the pause overlay. Ignored unless a race is running. */
  setPaused(paused) {
    if (!this.running) return;
    this.paused = paused;
    this.pauseOverlay.style.display = paused ? "flex" : "none";
  }

  /** Registers the pause button / Escape key to toggle the pause overlay. */
  onPauseToggle(callback) {
    const toggle = () => {
      if (!this.running) return;
      this.setPaused(!this.paused);
      callback(this.paused);
    };
    this.pauseBtn.addEventListener("click", toggle);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") toggle();
    });
  }

  /** Registers the callback fired when the player clicks "Resume". */
  onResume(callback) {
    this.resumeBtn.addEventListener("click", () => {
      this.setPaused(false);
      callback();
    });
  }

  /** Registers the callback fired when the player clicks "Restart". */
  onRestart(callback) {
    this.restartBtn.addEventListener("click", () => {
      this.setPaused(false);
      this.resetLapState();
      callback();
    });
  }

  /** Registers the callback fired when the player clicks "Exit". */
  onExit(callback) {
    this.exitBtn.addEventListener("click", () => {
      this.paused = false;
      this.running = false;
      this.pauseOverlay.style.display = "none";
      this.overlay.style.display = "flex";
      callback();
    });
  }

  /** Advances lap timing; returns true if this tick completed a lap. */
  tick(delta, truck) {
    if (!this.running || this.paused) return;

    this.elapsed += delta;
    this.speedEl.textContent = truck.speedMph.toFixed(0);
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
