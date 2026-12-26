import { useEffect, useRef } from "react";

// The water occupies the bottom 40% of the 2172 × 724 panorama. Keep the
// light sources in image coordinates so their reflections survive any crop.
const width = 2172;
const height = 290;
// The image's waterline is at y=434. Extend the header canvas just above
// the mast, leaving the water simulation in its original coordinate space.
const mastHeight = 84;
const lamps = [
  { x: 1408, y: -35, color: "#ffbc86", phase: 0 },
  { x: 1566, y: -58, color: "#ffd09a", phase: 2.4 },
];

function lampGlow(context: CanvasRenderingContext2D, x: number, y: number) {
  const glow = context.createRadialGradient(x, y, 0, x, y, 22);
  glow.addColorStop(0, "#fffce6");
  glow.addColorStop(0.14, "#ffda90d9");
  glow.addColorStop(0.4, "#ff954554");
  glow.addColorStop(1, "#ff803000");
  return glow;
}

function drawReflections(
  context: CanvasRenderingContext2D,
  time: number,
  glows: CanvasGradient[],
) {
  // Nearer crests appear wider and further apart. Two crossing swells
  // alternately expose and hide the reflection on each crest.
  for (const [index, { x: lamp, y: lampY, color, phase: offset }] of lamps.entries()) {
    // Offset slow, overlapping pulses so the lamps never blink in unison.
    const pulse = 0.5 + 0.32 * Math.sin(time * 2.2 + offset)
      + 0.12 * Math.sin(time * 4.7 + offset * 2)
      + 0.06 * Math.sin(time * 8.1 + offset);
    if (glows[index]) {
      context.fillStyle = glows[index];
      context.globalAlpha = 0.85 * pulse;
      context.fillRect(lamp - 22, lampY - 22, 44, 44);
    }
    context.fillStyle = color;
    for (let i = 0; i < 90; i++) {
      const depth = (i + 1) / 90;
      const phase = i * 2.4 + lamp;
      const swell = Math.sin(phase + time * 2.1);
      const chop = Math.sin(phase * 3.7 - time * 3.4);
      const x = lamp + (swell + chop) * (3 + depth * 14);
      const y = depth ** 1.5 * height + depth * swell * 3;
      const glint = Math.max(0, Math.cos(phase * 1.7 + time * 2.8));
      context.globalAlpha = glint ** 3 * (1 - depth) * (0.32 + pulse * 0.46);
      const span = (1 + depth * 8) * (1.2 + chop);
      context.fillRect(x - span, y, span * 2, 1 + depth);
    }
  }
}

export function AdriaticSea({ footer = false }: { footer?: boolean }) {
  const headroom = footer ? 0 : mastHeight;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    context.setTransform(1, 0, 0, 1, 0, headroom);
    const glows = footer ? [] : lamps.map(({ x, y }) => lampGlow(context, x, y));
    const clear = () => context.clearRect(0, -headroom, width, canvas.height);
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;

    // A soft, tapered crest keeps the surface free of hard-edged strokes.
    const crest = document.createElement("canvas");
    crest.width = 64;
    crest.height = 8;
    const brush = crest.getContext("2d");
    if (!brush) return;
    brush.scale(8, 1);
    const glow = brush.createRadialGradient(4, 4, 0, 4, 4, 4);
    glow.addColorStop(0, "#acc9ee");
    glow.addColorStop(1, "transparent");
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 8, 8);

    const pointer = { x: 0, y: 0, last: -Infinity };
    const stir = (event: PointerEvent) => {
      if (!visible || reducedMotion.matches) return;
      const y = (event.offsetY / canvas.clientHeight) * canvas.height - headroom;
      if (y < 0) return;
      pointer.x = (event.offsetX / canvas.clientWidth) * width;
      pointer.y = y;
      pointer.last = performance.now();
    };

    const animate = (now: number) => {
      const time = now / 1000;
      clear();
      drawReflections(context, time, glows);
      const wake = Math.max(0, 1 - (now - pointer.last) / 1400);
      for (let i = 1; i <= 420; i++) {
        const depth = i / 420;
        const x = (i * 829) % width;
        const y = depth ** 1.5 * height;
        const swell = Math.sin(y * 0.24 + x * 0.017 - time * 1.8);
        const chop = Math.sin(y * 0.77 - x * 0.064 + time * 2.6);
        const light = Math.max(0, (swell + chop) / 2);
        if (!light) continue;
        const distance = ((x - pointer.x) / 180) ** 2 + ((y - pointer.y) / 60) ** 2;
        context.globalAlpha = light ** 2 * (0.12 + wake * 0.22 / (1 + distance));
        context.drawImage(crest, x - 20, y + swell * depth * 6, 18 + depth * 65, 2 + depth * 6);
      }
      frame = requestAnimationFrame(animate);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !reducedMotion.matches) {
        frame = requestAnimationFrame(animate);
      } else {
        clear();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(canvas);
    canvas.addEventListener("pointermove", stir, { passive: true });
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointermove", stir);
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, [footer, headroom]);

  return (
    <div className="adriatic" aria-hidden="true">
      <div className="adriatic-frame">
        <img
          src="/adriatic.webp"
          alt=""
          width={width}
          height={724}
          loading={footer ? "lazy" : "eager"}
          draggable={false}
        />
        <canvas ref={canvasRef} width={width} height={height + headroom} />
      </div>
    </div>
  );
}
