import { VEHICLE_OPTIONS, PREVIEW_BASE_URL } from "./models/truck-model.js";

/**
 * Renders the vehicle strip (all vehicles shown inline, the active one
 * enlarged/highlighted, browsed with A/D or Left/Right arrow keys) into
 * the welcome overlay. Purely DOM — no Three.js dependency. Fires an
 * onConfirm callback (with a little pulse animation) when Enter is
 * pressed.
 */
export class VehiclePicker {
  constructor() {
    this.strip = document.getElementById("vehicle-strip");
    this.previewName = document.getElementById("vehicle-preview-name");
    this.prevBtn = document.getElementById("vehicle-prev");
    this.nextBtn = document.getElementById("vehicle-next");

    this.vehicleIndex = 0;
    this.selected = {
      model: VEHICLE_OPTIONS[this.vehicleIndex].id,
    };
    this._confirmCallback = null;
    this.active = true;

    this._renderVehicleStrip();
    this._bindEvents();
  }

  /** Registers a callback fired when the player presses Enter to confirm. */
  onConfirm(callback) {
    this._confirmCallback = callback;
  }

  /** Enable/disable keyboard browsing (disabled once the race has started). */
  setActive(active) {
    this.active = active;
  }

  _bindEvents() {
    this.prevBtn.addEventListener("click", () => this._step(-1));
    this.nextBtn.addEventListener("click", () => this._step(1));

    window.addEventListener("keydown", (e) => {
      if (!this.active || e.repeat) return;
      if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft")
        this._step(-1);
      else if (e.key === "d" || e.key === "D" || e.key === "ArrowRight")
        this._step(1);
      else if (e.key === "Enter") this._confirm();
    });
  }

  _step(direction) {
    this.vehicleIndex =
      (this.vehicleIndex + direction + VEHICLE_OPTIONS.length) %
      VEHICLE_OPTIONS.length;
    this.selected.model = VEHICLE_OPTIONS[this.vehicleIndex].id;
    this._updateActiveThumb();
  }

  _renderVehicleStrip() {
    this.strip.innerHTML = "";
    for (const vehicle of VEHICLE_OPTIONS) {
      const thumb = document.createElement("button");
      thumb.type = "button";
      thumb.className = "vehicle-thumb";
      thumb.dataset.id = vehicle.id;
      thumb.title = vehicle.label;

      const img = document.createElement("img");
      img.src = PREVIEW_BASE_URL + vehicle.preview;
      img.alt = vehicle.label;
      thumb.appendChild(img);

      thumb.addEventListener("click", () => {
        this.vehicleIndex = VEHICLE_OPTIONS.indexOf(vehicle);
        this.selected.model = vehicle.id;
        this._updateActiveThumb();
      });

      this.strip.appendChild(thumb);
    }
    this._updateActiveThumb();
  }

  _updateActiveThumb() {
    const active = VEHICLE_OPTIONS[this.vehicleIndex];
    for (const thumb of this.strip.children) {
      thumb.classList.toggle("active", thumb.dataset.id === active.id);
    }
    this.previewName.textContent = active.label;
    // Keep the active thumbnail scrolled into view within the strip.
    const activeEl = this.strip.querySelector(".vehicle-thumb.active");
    activeEl?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }

  _confirm() {
    const activeEl = this.strip.querySelector(".vehicle-thumb.active");
    activeEl?.classList.remove("confirmed");
    void activeEl?.offsetWidth; // restart animation
    activeEl?.classList.add("confirmed");
    this._confirmCallback?.();
  }
}
