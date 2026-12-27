import { useEffect, useRef } from "react";
import { day, dusk } from "./adriatic-palette";
import { depth, horizon, lampPower, overlap, paintCoast, paintShip, width } from "./adriatic-scene";
import { createWater } from "./adriatic-water";

export function AdriaticSea({ footer = false }: { footer?: boolean }) {
  const coastRef = useRef<HTMLCanvasElement>(null);
  const seaRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = seaRef.current;
    if (!canvas) return;
    const coast = coastRef.current?.getContext("2d");

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let painted = 0;
    let water: ReturnType<typeof createWater>;
    let started = false;
    let patch: ImageData | undefined;
    const root = document.documentElement;
    const timeOfDay = () => (root.dataset.theme === "dark" ? dusk : day);
    let palette = timeOfDay();
    let left = 0;
    let right = width;

    let touched = false;

    const spot = (event: MouseEvent) =>
      [
        (event.offsetX / canvas.clientWidth) * width,
        (event.offsetY / canvas.clientHeight) * depth,
      ] as const;
    const stir = (event: PointerEvent) => {
      if (!visible || reducedMotion.matches || event.pointerType === "touch") return;
      water?.stir(...spot(event), event.timeStamp / 1000);
    };
    const splash = (event: MouseEvent) => {
      if (!visible || reducedMotion.matches || event.button !== 0) return;
      water?.drop(...spot(event));
    };
    const press = (event: PointerEvent) => {
      touched = event.pointerType === "touch";
      if (!touched) splash(event);
    };
    // A finger landing on the water may be starting a scroll. Only a tap ends in
    // a click, so touch waits for that.
    const tap = (event: MouseEvent) => {
      if (touched) splash(event);
    };
    const lift = () => water?.lift();

    const animate = (now: number) => {
      // A frame can see the preference change first, and then Chromium skips its
      // event. Draw the calm still rather than stopping on a stirred sea.
      if (now > 0 && reducedMotion.matches) {
        sync();
        return;
      }
      if (now > 0) frame = requestAnimationFrame(animate);
      // Water this slow looks the same at 60 frames a second as at 120, for half
      // the power. The margin keeps a late frame on a 60 Hz screen.
      if (now > 0 && now - painted < 1000 / 60 - 4) return;
      painted = now;
      if (!started) {
        started = true;
        water = createWater(canvas);
      }

      const time = now / 1000;
      const lights = lampPower(time);
      water?.draw(time, lights, palette.lit, left, right);
      if (coast) {
        // Only the small patch behind the ship needs repainting above the sea.
        if (patch) {
          coast.putImageData(patch, 1370, 340);
        } else {
          paintCoast(coast, palette);
          patch = coast.getImageData(1370, 340, 250, horizon + overlap - 340);
        }
        paintShip(coast, palette, time, lights, water?.sway());
      }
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
    // The browser can reclaim the GPU at any time. Start again when it returns.
    const lose = (event: Event) => event.preventDefault();
    const restore = () => {
      started = false;
      sync();
    };
    const theme = new MutationObserver(() => {
      if (palette === timeOfDay()) return;
      palette = timeOfDay();
      patch = undefined;
      sync();
    });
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
    resize.observe(root);
    observer.observe(canvas);
    theme.observe(root, { attributeFilter: ["data-theme"] });
    canvas.addEventListener("pointermove", stir, { passive: true });
    canvas.addEventListener("pointerdown", press, { passive: true });
    canvas.addEventListener("click", tap);
    canvas.addEventListener("pointerleave", lift);
    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", restore);
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      theme.disconnect();
      resize.disconnect();
      canvas.removeEventListener("pointermove", stir);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("click", tap);
      canvas.removeEventListener("pointerleave", lift);
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, [footer]);

  return (
    <div className="adriatic" aria-hidden="true">
      <div className="adriatic-frame">
        {!footer && <canvas ref={coastRef} width={width} height={horizon + overlap} />}
        <canvas ref={seaRef} className="adriatic-water" />
      </div>
    </div>
  );
}
