import { cell, cols, createRipples, perspective, rows } from "./adriatic-ripples";
import { depth, lamps, seededRandom, shipX, swellPhase, width } from "./adriatic-scene";

// A seamless wind-driven surface. Build its spectrum once so each frame only
// has to sample the passing swells, not generate new noise for every pixel.
const size = 512;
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

// Horizontal ripples are much wider than they are tall. Retain the full
// vertical detail and let the compositor interpolate between columns.
const step = 3;

const vertex = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1);
}`;

const fragment = `#version 300 es
precision highp float;
uniform sampler2D waves;
uniform sampler2D ripples;
uniform vec3 drift; // How far each band of wind waves has traveled.
uniform float phase;
uniform vec2 lights;
uniform bool disturbed;
uniform bool lit;
out vec4 color;

float wind(float x, float z) {
  return texture(waves, vec2(floor(x) + 0.5, z + 0.5) / ${size}.0).r;
}

float level(vec2 at) {
  return texture(ripples, (at + 0.5) / vec2(${cols}, ${rows})).r;
}

void main() {
  float x = floor(gl_FragCoord.x) * ${step}.0;
  float y = ${depth - 1}.0 - floor(gl_FragCoord.y);
  // Compress wavelengths and apparent travel near the horizon.
  float d = y / ${depth}.0;
  float range = log(1.0 + d * 7.0);
  float distance = range * 790.0;
  float haze = exp(-y / 18.0);
  float contrast = (1.0 - exp(-y / 25.0)) * 10.0 + 3.0;
  float west = 1.0 - x / ${width}.0;

  float u = (x - ${width / 2}.0) * (0.43 - 0.06 * d) + 4000.0;
  float swell = wind(u, distance - drift.x);
  float wavelets = wind(u * 2.65, distance * 2.1 + drift.y + swell * 37.0 + 256.0);
  float chop = wind(u * 6.2, distance * 4.3 - drift.z + wavelets * 35.0);
  float crest = sin(x * 0.011 + phase + distance * 0.11 + swell * 4.2 + wavelets * 0.92);
  float slope = crest * 0.5 + swell * 0.8 + wavelets * 0.64 + chop * 0.48;

  float glow = 0.0;
  if (disturbed) {
    // Passing swells carry the ripples back and forth as they roll through.
    vec2 at = vec2(x / ${cell}.0, range * ${perspective}.0);
    at += vec2(swell * 3.0 + wavelets, wavelets * 1.6 + chop);
    float facing = level(at + vec2(0, 1.5)) - level(at - vec2(0, 1.5));
    float sideways = level(at + vec2(1.5, 0)) - level(at - vec2(1.5, 0));
    // Steep water breaks into chop, so a fresh wake can't outshine the swells.
    slope += facing * 5.0 / (1.0 + abs(facing) * 3.0) * (1.0 + wavelets);
    // Faces turned to the west pick up the last of the sunset.
    glow = clamp(sideways * 2.0 + facing * 0.5, 0.0, 1.0) * west * west * (1.0 + wavelets);
  }

  float specular = max(0.0, slope + chop * 0.45 - 0.39);
  float luma = (slope + specular * specular * 1.9) * contrast;
  float blue = 28.0 + 5.0 * west - 15.0 * d + luma;
  if (!lit) {
    // Daylight reaches into the water, and the low haze pales it far out.
    vec3 sea = mix(vec3(126, 174, 200), vec3(48, 122, 164), 1.0 - exp(-y / 34.0));
    sea = mix(sea, vec3(30, 118, 150), d) + luma * vec3(1.5, 1.5, 1.3);
    // The sun is high in the west, so its glitter is widest on that side.
    float path = (x - 600.0) / 520.0;
    float sparkle = smoothstep(0.6, 1.45, slope + chop * 0.5);
    // Small facets break the glare up, so a steep wake glitters too.
    sparkle *= clamp(0.55 + chop * 1.3 + wavelets * 0.8, 0.12, 1.0);
    sparkle *= (0.2 + 0.8 * exp(-path * path)) * contrast / 13.0;
    sea = mix(sea, vec3(250, 251, 247), min(sparkle, 0.92));
    sea += glow * vec3(60, 58, 52);
    // The hull darkens the water it sits in.
    float under = smoothstep(116.0, 92.0, abs(x - ${shipX}.0 + wavelets * 9.0));
    sea = mix(sea, vec3(38, 74, 98), under * 0.75 * exp(-y / 13.0));
    color = vec4(sea / 255.0, 1);
    return;
  }
  // Only crests facing the viewer catch the bow and mast lights.
  float light = 0.0;
  if (x > 1340.0 && x < 1640.0) {
    bool bow = x < 1487.0;
    float dx = (x - (bow ? ${lamps[0]}.0 : ${lamps[1]}.0)) / (5.0 + d * 16.0) + wavelets * 1.9 + swell;
    float flash = max(0.0, 1.0 - abs(slope - 0.28) * 3.0);
    light = 230.0 * exp(-3.1 * d) * (bow ? lights.x : lights.y)
      * (0.09 + 1.8 * flash * flash * flash) / (1.0 + dx * dx * dx * dx);
  }
  color = vec4(vec3(
    blue * 0.85 - 20.0 + 8.0 * west + haze * 24.0 * west + light + glow * 34.0,
    blue + haze * 13.0 * west + light * 0.56 + glow * 13.0,
    blue + 30.0 + haze * 12.0 - d * 8.0 + light * 0.25 + glow * 8.0
  ) / 255.0, 1);
}`;

function compile(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

// Half floats blend between texels on every WebGL 2 device; full floats don't.
function texture(gl: WebGL2RenderingContext, unit: number, wrap: number) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
    gl.texParameteri(gl.TEXTURE_2D, axis, wrap);
  }
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
    gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
  }
}

let waves: Float32Array | undefined;

/** Draws the sea on the GPU. Without WebGL 2 the canvas keeps its calm backdrop. */
export function createWater(canvas: HTMLCanvasElement) {
  canvas.width = width / step;
  canvas.height = depth;
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;

  const program = compile(gl);
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const drift = uniform("drift");
  const phase = uniform("phase");
  const lamplight = uniform("lights");
  const stirred = uniform("disturbed");
  const lamplit = uniform("lit");
  gl.uniform1i(uniform("ripples"), 1);
  gl.enable(gl.SCISSOR_TEST);

  texture(gl, 0, gl.REPEAT);
  waves ??= surface();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, size, size, 0, gl.RED, gl.FLOAT, waves);
  texture(gl, 1, gl.CLAMP_TO_EDGE);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, cols, rows);

  const ripples = createRipples();
  let last = 0;

  return {
    ...ripples,

    draw(time: number, lights: number[], lit: boolean, left: number, right: number) {
      // A tab that was hidden resumes where it left off instead of catching up.
      const disturbed = ripples.advance(Math.min(Math.max(time - last, 0), 0.05));
      last = time;
      if (disturbed) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RED, gl.FLOAT, ripples.height);
      }
      const start = Math.max(0, Math.floor(left / step) - 1);
      const end = Math.min(canvas.width, Math.ceil(right / step) + 1);
      gl.scissor(start, 0, Math.max(0, end - start), depth);
      // Wrap the travel so that it stays precise on a page left open for days.
      gl.uniform3f(drift, (time * 40) % size, (time * 42) % size, (time * 62) % size);
      gl.uniform1f(phase, swellPhase(0, time) % (Math.PI * 2));
      gl.uniform2f(lamplight, lights[0], lights[1]);
      gl.uniform1i(stirred, Number(disturbed));
      gl.uniform1i(lamplit, Number(lit));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
