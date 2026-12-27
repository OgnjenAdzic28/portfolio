import { cell, cols, createRipples } from "./adriatic-ripples";
import { depth, lamps, seededRandom, swellPhase, width } from "./adriatic-scene";

// A seamless wind-driven surface. Build its spectrum once so each frame only
// has to sample the passing swells, not generate new noise for every pixel.
const size = 512;
const mask = size - 1;
function surface() {
  const random = seededRandom(422);
  const field = new Float32Array(size * size);
  for (let scale = 64; scale >= 2; scale /= 2) {
    const cells = size / scale;
    const grid = Float32Array.from({ length: cells * cells }, () => random() - 0.5);
    const weight = (scale / 64) ** 0.33;
    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / scale) * cells;
      const next = (row + cells) % grid.length;
      const v = (y % scale) / scale;
      for (let x = 0; x < size; x++) {
        const a = Math.floor(x / scale);
        const b = (a + 1) % cells;
        const u = (x % scale) / scale;
        const top = grid[row + a] + (grid[row + b] - grid[row + a]) * u;
        const bottom = grid[next + a] + (grid[next + b] - grid[next + a]) * u;
        field[y * size + x] += (top + (bottom - top) * v) * weight;
      }
    }
  }
  return field;
}

let waves: Float32Array | undefined;
export function createWater() {
  const field = (waves ??= surface());
  // Horizontal ripples are much wider than they are tall. Retain the full
  // vertical detail and let the compositor interpolate between columns.
  const sea = document.createElement("canvas");
  const step = 3;
  sea.width = width / step;
  sea.height = depth;
  const brush = sea.getContext("2d")!;
  const frame = brush.createImageData(sea.width, depth);
  const pixels = frame.data;

  const ripples = createRipples();
  const facing = new Float32Array(cols);
  let last = 0;

  function sample(x: number, z: number) {
    const row = Math.floor(z);
    const index = (row & mask) * size + (x & mask);
    return field[index] + (field[(index + size) & (field.length - 1)] - field[index]) * (z - row);
  }

  function draw(time: number, lights: number[], left: number, right: number) {
    const start = Math.max(0, Math.floor(left / step) - 1);
    const end = Math.min(sea.width, Math.ceil(right / step) + 1);
    // A tab that was hidden resumes where it left off instead of catching up.
    const disturbed = ripples.advance(Math.min(Math.max(time - last, 0), 0.05));
    last = time;
    for (let y = 0; y < depth; y++) {
      // Compress wavelengths and apparent travel near the horizon.
      const d = y / depth;
      const distance = Math.log(1 + d * 7) * 790;
      const scale = 0.43 - 0.06 * d;
      const haze = Math.exp(-y / 18);
      const contrast = (1 - Math.exp(-y / 25)) * 10 + 3;
      const beam = 5 + d * 16;
      const brightness = 230 * Math.exp(-3.1 * d);
      if (disturbed) ripples.facing(y, facing);
      let p = (y * sea.width + start) * 4;
      for (let x = start * step; x < end * step; x += step) {
        const u = (x - width / 2) * scale + 4000;
        const swell = sample(u, distance - time * 40);
        const wavelets = sample(u * 2.65, distance * 2.1 + time * 42 + swell * 37 + 256);
        const chop = sample(u * 6.2, distance * 4.3 - time * 62 + wavelets * 35);
        let wake = 0;
        if (disturbed) {
          const col = Math.floor(x / cell);
          const tilt = facing[col] + (facing[col + 1] - facing[col]) * (x / cell - col);
          // Steep water breaks into chop, so a fresh wake can't outshine the swells.
          wake = (tilt * 5) / (1 + Math.abs(tilt) * 3);
        }
        const crest = Math.sin(
          swellPhase(x, time) + distance * 0.11 + swell * 4.2 + wavelets * 0.92,
        );
        // Wind ripples roughen the wake, which breaks its glints up like the rest.
        const slope =
          crest * 0.5 + swell * 0.8 + wavelets * 0.64 + chop * 0.48 + wake * (1 + wavelets);
        const west = 1 - x / width;
        const specular = Math.max(0, slope + chop * 0.45 - 0.39);
        const luma = (slope + specular * specular * 1.9) * contrast;
        const blue = 28 + 5 * west - 15 * d + luma;
        // Only crests facing the viewer catch the bow and mast lights.
        let light = 0;
        if (x > 1340 && x < 1640) {
          const i = x < 1487 ? 0 : 1;
          const dx = (x - lamps[i]) / beam + wavelets * 1.9 + swell;
          const flash = Math.max(0, 1 - Math.abs(slope - 0.28) * 3);
          light =
            (brightness * lights[i] * (0.09 + 1.8 * flash * flash * flash)) /
            (1 + dx * dx * dx * dx);
        }
        pixels[p++] = blue * 0.85 - 20 + 8 * west + haze * 24 * west + light;
        pixels[p++] = blue + haze * 13 * west + light * 0.56;
        pixels[p++] = blue + 30 + haze * 12 - d * 8 + light * 0.25;
        pixels[p++] = 255;
      }
    }
    brush.putImageData(frame, 0, 0, start, 0, end - start, depth);
    return sea;
  }

  return { draw, stir: ripples.stir, lift: ripples.lift, settle: ripples.settle };
}
