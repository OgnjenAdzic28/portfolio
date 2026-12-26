import { springValue, styleEffect, transformValue } from "motion";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type ShelfCoverInteractionProps = {
  children: ReactNode;
  className?: string;
};

const coverSpring = { damping: 28, mass: 1, stiffness: 400 };
const spotlightSpring = { damping: 4.1, mass: 0.2, stiffness: 26.7 };

// Only covers the mouse actually enters need springs or compositor layers.
function animateCover(cover: HTMLElement, spotlight: HTMLElement) {
  const tilt = springValue<number>(0, coverSpring);
  const turn = springValue<number>(0, coverSpring);
  const scale = springValue<number>(1, coverSpring);
  const x = springValue<number>(0, spotlightSpring);
  const y = springValue<number>(0, spotlightSpring);
  const opacity = springValue<number>(0, spotlightSpring);
  const transform = transformValue(
    () =>
      `perspective(900px) rotateX(${tilt.get()}deg) rotateY(${turn.get()}deg) scale(${scale.get()})`,
  );
  const stopCover = styleEffect(cover, { transform });
  const stopLight = styleEffect(spotlight, { x, y, opacity });

  return {
    move(event: PointerEvent) {
      const bounds = cover.getBoundingClientRect();
      const left = Math.min(Math.max(event.clientX - bounds.left, 0), bounds.width);
      const top = Math.min(Math.max(event.clientY - bounds.top, 0), bounds.height);
      tilt.set(6 - (12 * top) / bounds.height);
      turn.set((12 * left) / bounds.width - 6);
      x.set(left);
      y.set(top);
    },
    enter() {
      scale.set(1.08);
      opacity.set(1);
    },
    leave() {
      tilt.set(0);
      turn.set(0);
      scale.set(1);
      opacity.set(0);
    },
    destroy() {
      stopCover();
      stopLight();
      for (const value of [transform, tilt, turn, scale, x, y, opacity]) value.destroy();
      cover.style.removeProperty("transform");
      spotlight.style.opacity = "0";
    },
  };
}

export function ShelfCoverInteraction({
  children,
  className,
}: ShelfCoverInteractionProps) {
  const coverRef = useRef<HTMLSpanElement>(null);
  const spotlightRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const cover = coverRef.current;
    const spotlight = spotlightRef.current;
    if (!cover || !spotlight) return;
    const root = cover.closest<HTMLElement>("[data-shelf-interaction-root]") ?? cover;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let active: ReturnType<typeof animateCover> | undefined;

    const enter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || reduced.matches) return;
      active ??= animateCover(cover, spotlight);
      active.enter();
      active.move(event);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "mouse") active?.move(event);
    };
    const leave = () => active?.leave();
    const reset = () => {
      active?.destroy();
      active = undefined;
    };
    root.addEventListener("pointerenter", enter);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("pointercancel", leave);
    reduced.addEventListener("change", reset);
    return () => {
      root.removeEventListener("pointerenter", enter);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointercancel", leave);
      reduced.removeEventListener("change", reset);
      reset();
    };
  }, []);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "shelf-cover-interaction relative block [transform-style:preserve-3d]",
        className,
      )}
      ref={coverRef}
    >
      {children}
      <span className="shelf-cover-spotlight pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[4px]">
        <span ref={spotlightRef} className="absolute left-0 top-0 block opacity-0">
          <span className="block size-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/20 blur-2xl mix-blend-screen" />
        </span>
      </span>
    </span>
  );
}
