import { useEffect, useRef } from "react";
import { depth, horizon, lampPower, paintCoast, paintShip, width } from "./adriatic-scene";
import { createWater } from "./adriatic-water";

export function AdriaticSea({ footer = false }: { footer?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let water: ReturnType<typeof createWater> | undefined;
    let patch: ImageData | undefined;
    let left = 0;
    let right = width;

    const stir = (event: PointerEvent) => {
      if (!visible || reducedMotion.matches) return;
      const y = (event.offsetY / canvas.clientHeight) * canvas.height - horizon;
      if (y < 0) water?.lift();
      else water?.stir((event.offsetX / canvas.clientWidth) * width, y, event.timeStamp / 1000);
    };
    const lift = () => water?.lift();

    const animate = (now: number) => {
      // A frame can see the preference change first, and then Chromium skips its
      // event. Draw the calm still rather than stopping on a stirred sea.
      if (now > 0 && reducedMotion.matches) {
        sync();
        return;
      }
      if (!water) {
        water = createWater();
        if (!footer) {
          paintCoast(context);
          patch = context.getImageData(1370, 340, 250, 94);
        }
      }
      const time = now / 1000;
      // Only the small patch behind the ship needs repainting above the sea.
      const lights = lampPower(time);
      if (patch) {
        context.putImageData(patch, 1370, 340);
        paintShip(context, time, lights);
      }
      context.drawImage(water.draw(time, lights, left, right), 0, horizon, width, depth);
      if (!reducedMotion.matches) frame = requestAnimationFrame(animate);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) {
        if (reducedMotion.matches) {
          water?.settle();
          animate(0);
        } else {
          frame = requestAnimationFrame(animate);
        }
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    // The panorama extends beyond the phone. Skip the cropped wave columns.
    const resize = new ResizeObserver(() => {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width) return;
      left = (-bounds.left * width) / bounds.width;
      right = ((window.innerWidth - bounds.left) * width) / bounds.width;
      sync();
    });
    resize.observe(canvas);
    resize.observe(document.documentElement);
    observer.observe(canvas);
    canvas.addEventListener("pointermove", stir, { passive: true });
    canvas.addEventListener("pointerleave", lift);
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      canvas.removeEventListener("pointermove", stir);
      canvas.removeEventListener("pointerleave", lift);
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, [footer]);

  return (
    <div className="adriatic" aria-hidden="true">
      <div className="adriatic-frame">
        <canvas ref={canvasRef} width={width} height={horizon + depth} />
      </div>
    </div>
  );
}
