import { depth, shipX, width } from "./adriatic-scene";

// Pointer waves live on a height field lying flat on the sea. Its rows bunch up
// toward the horizon like the swells do, so round ripples foreshorten correctly.
export const cell = 8;
export const perspective = 117;
export const cols = Math.ceil(width / cell) + 1;
export const rows = Math.ceil(Math.log(8) * perspective) + 2;

// Water waves disperse: gravity moves long ones faster, while surface tension
// speeds up the shortest. That turns one splash into a train of rings.
const gravity = 580; // Squared speed of the longest waves, in cells per second.
const tension = 60;
const inertia = 2.2; // Water below the surface that short waves drag along.
const drag = 0.65;
const viscosity = 2;
const shore = 12; // Open water has no walls: waves fade out over these cells.

const rowAt = (y: number) => Math.log(1 + (y / depth) * 7) * perspective;

export function createRipples() {
  const height = new Float32Array(cols * rows);
  const velocity = new Float32Array(cols * rows);
  const acceleration = new Float32Array(cols * rows);
  const curvature = new Float32Array(cols * rows);
  let pointer: { x: number; z: number; time: number } | undefined;
  let awake = false;
  // Only this part of the sea is moving. It follows the waves as they spread.
  let left = cols;
  let right = 0;
  let far = rows;
  let near = 0;

  // The curvature of a soft bump sums to nothing: what sinks under the pointer
  // rises around it, and the sea keeps its level.
  function press(x: number, z: number, radius: number, impulse: number) {
    const reach = radius * 3;
    const x0 = Math.max(2, Math.ceil(x - reach));
    const x1 = Math.min(cols - 3, Math.floor(x + reach));
    const z0 = Math.max(2, Math.ceil(z - reach));
    const z1 = Math.min(rows - 3, Math.floor(z + reach));
    for (let row = z0; row <= z1; row++) {
      for (let col = x0; col <= x1; col++) {
        const distance = ((col - x) ** 2 + (row - z) ** 2) / radius ** 2;
        velocity[row * cols + col] += impulse * (distance - 1) * Math.exp(-distance);
      }
    }
    left = Math.min(left, x0);
    right = Math.max(right, x1);
    far = Math.min(far, z0);
    near = Math.max(near, z1);
    awake = true;
  }

  function settle() {
    for (const field of [height, velocity, acceleration, curvature]) field.fill(0);
    awake = false;
    left = cols;
    right = 0;
    far = rows;
    near = 0;
  }

  function step(dt: number) {
    left = Math.max(2, left - 2);
    right = Math.min(cols - 3, right + 2);
    far = Math.max(2, far - 2);
    near = Math.min(rows - 3, near + 2);

    for (let row = far; row <= near; row++) {
      for (let i = row * cols + left, end = row * cols + right; i <= end; i++) {
        curvature[i] =
          height[i - 1] + height[i + 1] + height[i - cols] + height[i + cols] - 4 * height[i];
      }
    }
    // Each cell's acceleration depends on its neighbors'. The last step's answer
    // is a close guess, so two over-relaxed passes settle it.
    const share = 1.4 / (1 + 4 * inertia);
    for (let pass = 0; pass < 2; pass++) {
      for (let row = far; row <= near; row++) {
        for (let i = row * cols + left, end = row * cols + right; i <= end; i++) {
          const bend =
            curvature[i - 1] +
            curvature[i + 1] +
            curvature[i - cols] +
            curvature[i + cols] -
            4 * curvature[i];
          const around =
            acceleration[i - 1] +
            acceleration[i + 1] +
            acceleration[i - cols] +
            acceleration[i + cols];
          acceleration[i] +=
            (gravity * curvature[i] - tension * bend + inertia * around) * share -
            1.4 * acceleration[i];
        }
      }
    }
    const keep = Math.exp(-drag * dt);
    let peak = 0;
    let [x0, x1, z0, z1] = [cols, 0, rows, 0];
    for (let row = far; row <= near; row++) {
      const bank = Math.min(row, rows - 1 - row);
      for (let col = left, i = row * cols + left; col <= right; col++, i++) {
        const edge = Math.min(bank, col, cols - 1 - col);
        const calm = edge < shore ? 1 - 7 * dt * (1 - edge / shore) ** 2 : 1;
        const smoothing =
          velocity[i - 1] +
          velocity[i + 1] +
          velocity[i - cols] +
          velocity[i + cols] -
          4 * velocity[i];
        const speed =
          (velocity[i] + (acceleration[i] + viscosity * smoothing) * dt) * keep * calm;
        velocity[i] = speed;
        height[i] = (height[i] + speed * dt) * calm;
        const energy = Math.max(Math.abs(height[i]), Math.abs(speed) * 0.1);
        if (energy > 0.004) {
          if (energy > peak) peak = energy;
          if (col < x0) x0 = col;
          if (col > x1) x1 = col;
          if (row < z0) z0 = row;
          z1 = row;
        }
      }
    }
    [left, right, far, near] = [x0, x1, z0, z1];
    return peak;
  }

  return {
    height,

    /** Flattens the water at once, for the still picture. */
    settle,

    /** Drags the pointer across the water, in scene pixels below the horizon. */
    stir(x: number, y: number, time: number) {
      const next = { x: x / cell, z: rowAt(y), time };
      if (pointer) {
        const dx = next.x - pointer.x;
        const dz = next.z - pointer.z;
        const distance = Math.hypot(dx, dz);
        const pace = distance / Math.max(0.004, time - pointer.time);
        // Each stretch of water gets one push, however often the browser reports
        // the pointer. A slow hand barely breaks the surface.
        const impulse = (Math.min(distance, 60) * 8 * pace) / (pace + 15);
        const count = Math.ceil(distance / 2);
        for (let i = 1; i <= count; i++) {
          press(pointer.x + (dx * i) / count, pointer.z + (dz * i) / count, 4, impulse / count);
        }
      }
      pointer = next;
    },

    /** Drops a stone into the water. */
    drop(x: number, y: number) {
      press(x / cell, rowAt(y), 4, 90);
    },

    /** Forgets the pointer so that its next entry doesn't cut across the sea. */
    lift() {
      pointer = undefined;
    },

    /** How far the water has lifted under the freighter's bow and stern. */
    sway() {
      if (!awake) return [0, 0];
      const middle = Math.round(shipX / cell);
      return [-1, 1].map((side) => {
        let sum = 0;
        for (let i = 1; i <= 12; i++) sum += height[(shore + 2) * cols + middle + side * i];
        return Math.max(-3, Math.min(3, (sum / 12) * 1.5));
      });
    },

    /** Moves the water on and reports whether there is anything left to draw. */
    advance(elapsed: number) {
      if (!awake) return false;
      const steps = Math.max(1, Math.round(elapsed * 60));
      let peak = 0;
      for (let i = 0; i < steps; i++) peak = step(elapsed / steps);
      if (peak < 0.03) settle();
      return awake;
    },
  };
}
