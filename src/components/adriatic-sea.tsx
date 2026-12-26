import { useEffect, useRef } from "react";

// The water occupies the bottom 40% of the 2172 × 724 panorama. Keep the
// light sources in image coordinates so their reflections survive any crop.
const width = 2172;
const height = 290;
const lamps = [1408, 1566];

function drawReflections(context: CanvasRenderingContext2D, time: number) {
  context.clearRect(0, 0, width, height);

  // Nearer crests appear wider and further apart. Two crossing swells
  // alternately expose and hide the reflection on each crest.
  for (const lamp of lamps) {
    context.fillStyle = lamp === lamps[0] ? "#ffbc86" : "#ffd09a";
    for (let i = 0; i < 90; i++) {
      const depth = (i + 1) / 90;
      const phase = i * 2.4 + lamp;
      const swell = Math.sin(phase + time * 2.1);
      const chop = Math.sin(phase * 3.7 - time * 3.4);
      const x = lamp + (swell + chop) * (3 + depth * 14);
      const y = depth ** 1.5 * height + depth * swell * 3;
      const glint = Math.max(0, Math.cos(phase * 1.7 + time * 2.8));
      context.globalAlpha = glint ** 3 * (1 - depth) * 0.55;
      const span = (1 + depth * 8) * (1.2 + chop);
      context.fillRect(x - span, y, span * 2, 1 + depth);
    }
  }
}

export function AdriaticSea({ footer = false }: { footer?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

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
      pointer.x = (event.offsetX / canvas.clientWidth) * width;
      pointer.y = (event.offsetY / canvas.clientHeight) * height;
      pointer.last = performance.now();
    };

    const animate = (now: number) => {
      const time = now / 1000;
      drawReflections(context, time);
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
        context.clearRect(0, 0, width, height);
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
  }, []);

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
        <canvas ref={canvasRef} width={width} height={height} />
      </div>
    </div>
  );
}
