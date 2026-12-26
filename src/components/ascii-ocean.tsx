import { useEffect, useRef } from "react";

type Grid = {
  cols: number;
  rows: number;
};

type Ripple = { x: number; y: number; start: number; strength: number };

type Pointer = {
  ripples: Ripple[];
  /** Pointer position across the canvas, 0 to 1 on each axis. */
  x: number;
  y: number;
  /** Recent pointer movement, 0 when still and up to 1 when swept fast. */
  energy: number;
  inside: boolean;
};

type Put = (
  col: number,
  row: number,
  char: string,
  alpha: number,
  glint?: boolean,
) => void;

type AsciiRenderer = (
  grid: Grid,
  time: number,
  put: Put,
  pointer: Pointer | null,
) => void;

type AsciiCanvasOptions = {
  className: string;
  fontSize: number;
  lineHeight: number;
  render: AsciiRenderer;
  /** Seconds into the animation to show when motion is reduced. */
  stillTime: number;
};

// Cells are drawn in alpha buckets so each frame sets fillStyle and
// globalAlpha a couple of dozen times instead of once per character.
const ALPHA_STEPS = 14;

type Bucket = { x: number[]; y: number[]; ch: string[] };

function fract(value: number) {
  return value - Math.floor(value);
}

function hash(a: number, b = 0, c = 0) {
  return fract(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453);
}

function clamp01(value: number) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function readPalette(element: HTMLElement) {
  const styles = getComputedStyle(element);

  const boost = Number.parseFloat(styles.getPropertyValue("--ocean-boost"));

  return {
    // Light backgrounds need denser marks to read as clearly as dark ones.
    boost: Number.isFinite(boost) ? boost : 1,
    glint: styles.getPropertyValue("--ocean-glint").trim() || "#0e8fb0",
    ink: styles.getPropertyValue("--ocean-ink").trim() || "#3c6e88",
  };
}

function AsciiCanvas({
  className,
  fontSize,
  lineHeight,
  render,
  stillTime,
}: AsciiCanvasOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const colorScheme = matchMedia("(prefers-color-scheme: dark)");
    const font = `${fontSize}px "Geist Mono Variable", "Geist Mono", ui-monospace, monospace`;
    const buckets: Bucket[] = Array.from({ length: ALPHA_STEPS * 2 }, () => ({
      ch: [],
      x: [],
      y: [],
    }));
    const grid: Grid = { cols: 0, rows: 0 };
    let cellWidth = fontSize * 0.6;
    let width = 0;
    let height = 0;
    let palette = readPalette(canvas);
    const pointerState: Pointer = {
      energy: 0,
      inside: false,
      x: 0.5,
      y: 0.5,
      ripples: [],
    };
    let frame = 0;
    let lastTime = 0;
    let visible = false;
    const start = performance.now();

    const put: Put = (col, row, char, alpha, glint = false) => {
      const step = Math.round(clamp01(alpha * palette.boost) * ALPHA_STEPS);

      if (step === 0 || char === " ") {
        return;
      }

      const bucket = buckets[(glint ? ALPHA_STEPS : 0) + step - 1];
      bucket.x.push(col * cellWidth);
      bucket.y.push(row * lineHeight);
      bucket.ch.push(char);
    };

    const draw = (time: number) => {
      if (!width || !height) return;

      for (const bucket of buckets) {
        bucket.x.length = 0;
        bucket.y.length = 0;
        bucket.ch.length = 0;
      }

      const { ripples } = pointerState;
      while (ripples.length && time - ripples[0].start > 2) ripples.shift();
      pointerState.energy *= Math.exp(-2.5 * Math.max(0, time - lastTime));
      lastTime = time;
      const active =
        pointerState.inside || pointerState.energy > 0.01 || ripples.length > 0;
      const pointer = active && !reducedMotion.matches ? pointerState : null;
      render(grid, time, put, pointer);

      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.font = font;
      context.textBaseline = "top";

      buckets.forEach((bucket, index) => {
        if (bucket.ch.length === 0) {
          return;
        }

        const glint = index >= ALPHA_STEPS;
        context.fillStyle = glint ? palette.glint : palette.ink;
        context.globalAlpha = ((index % ALPHA_STEPS) + 1) / ALPHA_STEPS;

        for (let i = 0; i < bucket.ch.length; i += 1) {
          context.fillText(bucket.ch[i], bucket.x[i], bucket.y[i]);
        }
      });

      context.globalAlpha = 1;
    };

    const drawNow = () => {
      draw(
        reducedMotion.matches ? stillTime : (performance.now() - start) / 1000,
      );
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);

      draw((now - start) / 1000);
    };

    const sync = () => {
      const shouldRun = visible && !document.hidden && !reducedMotion.matches;

      if (shouldRun && !frame) {
        frame = requestAnimationFrame(loop);
      } else if (!shouldRun && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }

      if (!shouldRun) {
        drawNow();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.font = font;
      cellWidth = context.measureText("M").width || fontSize * 0.6;
      grid.cols = Math.ceil(width / cellWidth);
      grid.rows = Math.ceil(height / lineHeight);
      drawNow();
    };

    const refreshPalette = () => {
      palette = readPalette(canvas);
      drawNow();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!visible || reducedMotion.matches) return;
      const rect = canvas.getBoundingClientRect();

      const inside =
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom &&
        event.clientX >= rect.left &&
        event.clientX <= rect.right;

      if (!inside) {
        pointerState.inside = false;
        return;
      }

      const x = clamp01((event.clientX - rect.left) / rect.width);
      const y = clamp01((event.clientY - rect.top) / rect.height);

      if (pointerState.inside) {
        const travel = Math.hypot(
          (x - pointerState.x) * rect.width,
          (y - pointerState.y) * rect.height,
        );
        pointerState.energy = Math.min(1, pointerState.energy + travel / 160);
      }

      // Entering the canvas alone should not make a splash.
      if (render === renderSea) {
        const { ripples, energy } = pointerState;
        const last = ripples.at(-1);
        const now = (performance.now() - start) / 1000;
        const tap = event.type === "pointerdown";
        const moved =
          pointerState.inside &&
          energy > 0.06 &&
          (!last ||
            (now - last.start > 0.22 &&
              Math.hypot((x - last.x) * width, (y - last.y) * height) > 28));
        if (tap || moved) {
          const strength = tap ? 0.48 : 0.09 + energy * 0.09;
          if (ripples.length >= 3) ripples.shift();
          ripples.push({ x, y, start: now, strength });
        }
      }

      pointerState.x = x;
      pointerState.y = y;
      pointerState.inside = true;

      if (!frame) {
        drawNow();
      }
    };

    const onPointerLeave = () => {
      pointerState.inside = false;
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") onPointerLeave();
    };

    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const themeObserver = new MutationObserver(refreshPalette);

    resizeObserver.observe(canvas);
    intersectionObserver.observe(canvas);
    themeObserver.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });
    colorScheme.addEventListener("change", refreshPalette);
    reducedMotion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerMove, { passive: true });
    window.addEventListener("pointercancel", onPointerLeave);
    window.addEventListener("pointerup", onPointerUp);
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    void document.fonts.ready.then(resize);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      colorScheme.removeEventListener("change", refreshPalette);
      reducedMotion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerMove);
      window.removeEventListener("pointercancel", onPointerLeave);
      window.removeEventListener("pointerup", onPointerUp);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave,
      );
    };
  }, [fontSize, lineHeight, render, stillTime]);

  return <canvas aria-hidden="true" className={className} ref={canvasRef} />;
}

// Sample a single surface at increasing distances. The shorter waves run
// more slowly than the swell (deep-water dispersion, omega² = g k).
const waves = [
  { length: 58, height: 1.48, direction: 0.84 },
  { length: 39, height: 0.82, direction: -0.64 },
  { length: 24, height: 0.43, direction: 0.92 },
  { length: 13, height: 0.17, direction: -0.73 },
  { length: 7, height: 0.09, direction: 0.86 },
].map(({ length, height, direction }) => {
  const k = (2 * Math.PI) / length;
  return {
    height,
    kx: k * direction,
    kz: k * Math.sqrt(1 - direction ** 2),
    omega: Math.sqrt(12 * k),
  };
});

const freighter = [
  "     |>",
  "    _|_",
  "  _[:::]_",
  "   | : | [#][#][#]    /",
  " __|___|_[#][#][#][#]/",
  "  \\_________________/",
];

const renderSea: AsciiRenderer = ({ cols, rows }, time, put, pointer) => {
  if (cols < 1 || rows < 1) return;
  const layers = Math.max(1, Math.round(rows * 0.49));
  // Fixed so the waterline meets the sky image; keep --sea-horizon in sync.
  const horizon = 5.9;
  const shipX = Math.min(cols * 0.64, cols - 16) + Math.sin(time * 0.12) * 1.5;
  const scale = Math.min(1, cols / 105);
  const light = shipX + Math.sin(time * 0.35) * 1.5;
  const front = new Float32Array(cols).fill(rows + 1);
  const surface = new Float32Array(cols + 2);

  // Near crests hide the water behind them. Keep fractional rows all the way
  // to the canvas so that even a sub-cell swell can lift the waterline.
  for (let layer = layers; layer >= 0; layer--) {
    const depth = layer / layers;
    const projection = 0.23 + 0.77 * depth;
    const base = horizon + rows * 0.69 * depth ** 1.45;
    const z = 30 / projection;
    const amplitude = (projection * rows) / 28;
    const alpha = 0.37 + depth * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = (col - cols / 2) / (projection * (0.65 + 0.35 * scale));
      let height = 0;
      for (const wave of waves) {
        const phase = x * wave.kx + z * wave.kz - time * wave.omega;
        const h = Math.cos(phase);
        // The second harmonic sharpens crests and rounds out troughs.
        height += wave.height * (h + 0.15 * (2 * h * h - 1));
      }

      let y = base - amplitude * height;
      if (pointer?.ripples.length) {
        for (const ripple of pointer.ripples) {
          const age = Math.max(0, time - ripple.start);
          const dx = col - ripple.x * cols;
          if (Math.abs(dx) > age * 15 + 12) continue;
          const dy = (base - ripple.y * rows) * 3;
          const radius = Math.sqrt(dx * dx + dy * dy);
          const distance = radius - age * 15;
          if (Math.abs(distance) < 12) {
            y -=
              ripple.strength *
              Math.exp(-age * 2.15 - distance ** 2 / 44) *
              Math.cos(distance * 0.56);
          }
        }
      }
      surface[col + 1] = y;
    }

    for (let col = 0; col < cols; col++) {
      const y = surface[col + 1];
      const gap = front[col] - y;
      if (gap < 0.62) continue;
      front[col] = y;
      const slope = (surface[col + 2] - surface[col]) / 2;
      const crest = clamp01((base - y) / amplitude * 0.55);
      const offset = (col - light) / (4 + depth * cols * 0.07);
      const reflection = Math.exp(-offset * offset);
      const glitter = Math.sin(time * 3 + col * 1.17 + layer * 4 + y * 2);
      const chop = Math.sin(col * 0.44 + z * 1.7 - time * 1.4 + y);
      const lit = reflection * (0.46 + 0.42 * glitter) + crest * 0.4;
      let glyph = chop < -0.47 ? "." : "-";
      if (crest > 0.68) glyph = "~";
      if (Math.abs(slope) > 0.48) glyph = slope > 0 ? "\\" : "/";
      const opacity = alpha * (0.78 + slope * 0.52 + chop * 0.18) + lit * 0.55;
      if (layer === 0 && cols >= 34 && Math.abs(col - shipX) < 9) continue;
      put(col, y, lit > 1.13 ? "*" : glyph, opacity, lit > 0.6);

      // Short broken strokes catch the light on the face of each swell.
      if (gap > 1.55) {
        const fleck = Math.sin(col * 0.51 - time * 1.5 + y * 2.6);
        put(col, y + 0.78, fleck > 0.24 ? "-" : ".", opacity * 0.52, lit > 0.68);
        if (gap > 2.5 && fleck > 0.25) {
          put(col, y + 1.68, lit > 0.64 ? "~" : ".", opacity * 0.36);
        }
      }
    }
  }

  // Follow the water under the bow and stern without pitching on every ripple.
  if (cols < 34) return;
  const sample = (x: number) => {
    const i = Math.floor(x) + 1;
    return surface[i] + (surface[i + 1] - surface[i]) * fract(x);
  };
  const stern = sample(shipX - 5);
  const bow = sample(shipX + 5);
  const waterline = (stern + bow) / 2 + Math.sin(time * 1.2) * 0.13;
  const pitch = (bow - stern) / 19;
  freighter.forEach((line, row) => {
    for (let i = 0; i < line.length; i++) {
      const dx = i - 11;
      const y = waterline + (row - 5) * 0.86 + pitch * dx - 0.46;
      // Only the masthead and bridge windows are lit; the hull stays in shadow.
      const lit = row === 0 || line[i] === ":";
      put(shipX + dx, y, line[i], 1, lit);
    }
  });
};

const renderSeabed: AsciiRenderer = ({ cols, rows }, time, put, pointer) => {
  const sandTops: number[] = [];
  const pointerCol = pointer ? pointer.x * cols : -1000;
  const pointerRow = pointer ? pointer.y * rows : -1000;
  const presence = pointer?.inside ? 1 : 0;

  for (let col = 0; col < cols; col += 1) {
    const dune =
      Math.sin(col * 0.035 + 1.2) * 1.1 + Math.sin(col * 0.11 + 0.4) * 0.45;
    sandTops.push(rows - 4 + Math.round(dune));
  }

  // Marine snow: a sparse drift of particles settling toward the sand.
  const flakes = Math.floor(cols / 7);

  for (let index = 0; index < flakes; index += 1) {
    const speed = 0.012 + hash(index, 4) * 0.02;
    const fall = fract(hash(index, 2) + time * speed);
    const col = Math.floor(
      fract(hash(index, 1) + Math.sin(time * 0.15 + index) * 0.004) * cols,
    );
    const row = Math.floor(fall * rows);

    if (row < sandTops[col] - 1) {
      put(col, row, ".", 0.18 + hash(index, 3) * 0.2 * (1 - fall));
    }
  }

  // Sand with caustic light bands drifting across it.
  for (let col = 0; col < cols; col += 1) {
    const top = sandTops[col];

    for (let row = Math.max(0, top); row < rows; row += 1) {
      const band =
        Math.sin(
          col * 0.16 + Math.sin(col * 0.045 + time * 0.35) * 2.2 + time * 0.42,
        ) + Math.sin(col * 0.09 - time * 0.31 + row * 0.7);
      // Hovering casts a soft pool of light on the sand.
      const spotlight =
        presence *
        Math.exp(
          -((col - pointerCol) ** 2) / 90 - (row - pointerRow) ** 2 / 20,
        );
      const caustic = clamp01(
        Math.pow(clamp01(1 - Math.abs(band) * 0.9), 3) + spotlight * 0.8,
      );
      const depth = row - top;
      const ripple = Math.sin(
        col * 0.6 + row * 1.9 + Math.sin(col * 0.08) * 2.4,
      );
      const char =
        depth === 0
          ? ripple > 0.35
            ? "~"
            : "_"
          : ripple > 0.5
            ? ":"
            : hash(col, row) > 0.5
              ? "."
              : ",";
      put(
        col,
        row,
        char,
        (0.3 + 0.35 * hash(col, row, 3)) * (1 - depth * 0.12) + caustic * 0.35,
        caustic > 0.6,
      );
    }
  }

  // Seagrass anchored in the sand, bending with a slow current.
  let lastStalk = -4;

  for (let col = 2; col < cols - 2; col += 1) {
    // Blades grow in meadows separated by open sand.
    const meadow = Math.max(
      0,
      Math.sin(col * 0.075 + 2) * Math.sin(col * 0.021 + 0.5),
    );

    if (hash(col, 7) > meadow * 1.6 || col - lastStalk < 2) {
      continue;
    }

    lastStalk = col;
    const stalkHeight =
      2 + Math.floor((0.35 + 0.65 * hash(col, 3)) * meadow * rows * 0.75);
    const base = sandTops[col];
    let previous = 0;

    for (let segment = 1; segment <= stalkHeight; segment += 1) {
      const bend =
        Math.sin(time * 0.75 + col * 0.37 + segment * 0.45) *
          0.2 *
          Math.pow(segment, 1.1) +
        Math.sin(time * 0.22 + col * 0.013) * 0.14 * segment +
        // Blades lean away from the pointer and shiver when it sweeps by.
        Math.sign(col - pointerCol) *
          Math.exp(-Math.abs(col - pointerCol) / 7) *
          (presence * 0.3 + (pointer?.energy ?? 0) * 0.5) *
          segment;
      const delta = bend - previous;
      previous = bend;
      const char =
        segment === stalkHeight
          ? "'"
          : Math.abs(delta) < 0.18
            ? "|"
            : delta > 0
              ? "/"
              : "\\";
      put(
        col + bend,
        base - segment,
        char,
        (0.62 - (segment / stalkHeight) * 0.3) * (0.7 + hash(col, 9) * 0.3),
      );
    }
  }

  // A quick sweep shakes a few bubbles loose under the pointer.
  if (pointer && pointer.energy > 0.15) {
    for (let index = 0; index < 4; index += 1) {
      const progress = fract(time * 0.8 + index / 4);
      const col = Math.round(
        pointerCol + (hash(index, 21) - 0.5) * 6 + Math.sin(progress * 9) * 1.2,
      );
      const row = Math.round(pointerRow - progress * 6);
      const char = progress < 0.35 ? "." : progress < 0.7 ? "o" : "O";

      if (row >= 0 && col >= 0 && col < cols) {
        put(col, row, char, pointer.energy * (1 - progress) * 0.9, true);
      }
    }
  }

  // Bubbles let loose from the sand now and then, wobbling as they rise.
  const bubbles = Math.max(2, Math.floor(cols / 36));

  for (let index = 0; index < bubbles; index += 1) {
    const period = 6 + hash(index, 11) * 7;
    const cycle = time / period + hash(index, 12);
    const round = Math.floor(cycle);

    if (hash(index, round, 13) < 0.45) {
      continue;
    }

    const progress = fract(cycle);
    const sourceCol = Math.floor(hash(index, round, 14) * cols);
    const col = sourceCol + Math.sin(progress * 11 + index) * 1.1;
    const row = sandTops[sourceCol] - 1 - progress * (rows + 1);
    const char = progress < 0.25 ? "." : progress < 0.6 ? "o" : "O";

    if (row >= 0 && col >= 0 && col < cols) {
      put(col, row, char, 0.75 * (1 - progress * 0.7), true);
    }
  }
};

export function AsciiSea() {
  return (
    <div className="ascii-sea" aria-hidden="true">
      <AsciiCanvas
        className="ascii-canvas"
        fontSize={11}
        lineHeight={12}
        render={renderSea}
        stillTime={6}
      />
    </div>
  );
}

export function AsciiSeabed() {
  return (
    <div className="ascii-seabed" aria-hidden="true">
      <AsciiCanvas
        className="ascii-canvas"
        fontSize={11}
        lineHeight={13}
        render={renderSeabed}
        stillTime={8}
      />
    </div>
  );
}
