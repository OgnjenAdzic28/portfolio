import { depth, width } from "./adriatic-scene";

// The pointer pushes on a height field lying flat on the sea. Its rows bunch up
// toward the horizon like the swells do, so round ripples foreshorten correctly.
export const cell = 12;
const perspective = 78;
export const cols = Math.ceil(width / cell) + 1;
const rows = Math.ceil(Math.log(8) * perspective) + 2;

const speed = 260; // Squared speed of the longest waves, in cells per second.
const dispersion = 1.4; // Short waves trail long ones, which fans out the wake.
const drag = 0.8;
const viscosity = 0.8;
const reach = 8; // Cells around the pointer that feel its push.

const rowAt = (y: number) => Math.log(1 + (y / depth) * 7) * perspective;

export function createRipples() {
  const height = new Float32Array(cols * rows);
  const velocity = new Float32Array(cols * rows);
  const acceleration = new Float32Array(cols * rows);
  let pointer: { x: number; z: number; time: number } | undefined;
  let awake = false;

  // The curvature of a soft bump sums to nothing: what sinks under the pointer
  // rises around it, and the sea keeps its level.
  function press(x: number, z: number, impulse: number) {
    const left = Math.max(1, Math.ceil(x - reach));
    const right = Math.min(cols - 2, Math.floor(x + reach));
    const far = Math.max(1, Math.ceil(z - reach));
    const near = Math.min(rows - 2, Math.floor(z + reach));
    for (let row = far; row <= near; row++) {
      for (let col = left; col <= right; col++) {
        const distance = ((col - x) ** 2 + (row - z) ** 2) / 9;
        velocity[row * cols + col] += impulse * (distance - 1) * Math.exp(-distance);
      }
    }
  }

  function step(dt: number) {
    const keep = Math.exp(-drag * dt);
    const inertia = 1 / (1 + 4 * dispersion);
    // Dispersion makes each cell's acceleration depend on its neighbors'. The
    // last step's answer is a close guess, so a few passes settle it.
    for (let pass = 0; pass < 3; pass++) {
      for (let row = 1; row < rows - 1; row++) {
        for (let i = row * cols + 1, end = i + cols - 2; i < end; i++) {
          const curve =
            height[i - 1] + height[i + 1] + height[i - cols] + height[i + cols] - 4 * height[i];
          const around =
            acceleration[i - 1] +
            acceleration[i + 1] +
            acceleration[i - cols] +
            acceleration[i + cols];
          acceleration[i] = (speed * curve + dispersion * around) * inertia;
        }
      }
    }
    let peak = 0;
    for (let row = 1; row < rows - 1; row++) {
      for (let col = 1, i = row * cols + 1; col < cols - 1; col++, i++) {
        // Open water has no walls, so waves fade out before the edges.
        const edge = Math.min(col, row, cols - 1 - col, rows - 1 - row);
        const calm = edge < 8 ? 1 - 7 * dt * (1 - edge / 8) ** 2 : 1;
        const smoothing =
          velocity[i - 1] +
          velocity[i + 1] +
          velocity[i - cols] +
          velocity[i + cols] -
          4 * velocity[i];
        velocity[i] =
          (velocity[i] + (acceleration[i] + viscosity * smoothing) * dt) * keep * calm;
      }
    }
    for (let i = 0; i < height.length; i++) {
      height[i] += velocity[i] * dt;
      peak = Math.max(peak, Math.abs(height[i]), Math.abs(velocity[i]) * 0.1);
    }
    return peak;
  }

  function settle() {
    for (const field of [height, velocity, acceleration]) field.fill(0);
    awake = false;
  }

  return {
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
        const impulse = (Math.min(distance, 40) * 10 * pace) / (pace + 10);
        const count = Math.ceil(distance);
        for (let i = 1; i <= count; i++) {
          press(pointer.x + (dx * i) / count, pointer.z + (dz * i) / count, impulse / count);
        }
        awake ||= count > 0;
      }
      pointer = next;
    },

    /** Forgets the pointer so that its next entry doesn't cut across the sea. */
    lift() {
      pointer = undefined;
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

    /** Copies the slope facing the viewer along one screen row. */
    facing(y: number, out: Float32Array) {
      const z = Math.max(1, rowAt(y));
      const row = Math.min(rows - 3, Math.floor(z));
      const near = z - row;
      for (let col = 0, i = row * cols; col < cols; col++, i++) {
        const back = height[i] - height[i - cols];
        const middle = height[i + cols] - height[i];
        const front = height[i + 2 * cols] - height[i + cols];
        out[col] = (back + middle + (front - back) * near) / 2;
      }
    },
  };
}
