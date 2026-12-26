import { play, type SoundName } from "cuelume";
import type { ComponentPropsWithRef } from "react";
import { prefetchWriting } from "@/lib/writing-prefetch";
import { Link, type LinkProps } from "react-router";

type AudioLinkProps = ComponentPropsWithRef<"a"> & {
  hoverSound?: SoundName | false;
  prefetch?: LinkProps["prefetch"];
  pressSound?: SoundName | false;
  releaseSound?: SoundName | false;
  sound?: "default" | "home";
  toggleSound?: SoundName | false;
};

function isInternalHref(href: string | undefined) {
  return (
    href?.startsWith("/") === true && href.startsWith("//") === false
  );
}

export function AudioLink({
  hoverSound,
  sound = "default",
  href,
  target,
  download,
  onClick,
  prefetch,
  pressSound,
  ref,
  releaseSound,
  toggleSound = "sparkle",
  ...props
}: AudioLinkProps) {
  const resolvedHoverSound =
    hoverSound === false
      ? undefined
      : (hoverSound ?? (sound === "home" ? "bloom" : "release"));
  const shouldUseRouter =
    isInternalHref(href) &&
    (target === undefined || target === "" || target === "_self") &&
    (download === undefined || download === false);

  if (shouldUseRouter && href !== undefined) {
    const warm = href.startsWith("/writing") ? prefetchWriting : undefined;
    return (
      <Link
        data-cuelume-hover={resolvedHoverSound}
        data-cuelume-press={pressSound || undefined}
        data-cuelume-release={releaseSound || undefined}
        onMouseEnter={warm}
        onFocus={warm}
        onClick={(event) => {
          onClick?.(event);
          if (toggleSound && !event.defaultPrevented) {
            // Starting the audio device can block the first tap. Let the
            // router paint before synthesizing the click on internal links.
            requestAnimationFrame(() => requestAnimationFrame(() => play(toggleSound)));
          }
        }}
        prefetch={prefetch ?? "intent"}
        ref={ref}
        target={target}
        to={href}
        {...props}
      />
    );
  }

  return (
    <a
      data-cuelume-hover={resolvedHoverSound}
      data-cuelume-press={pressSound || undefined}
      data-cuelume-release={releaseSound || undefined}
      data-cuelume-toggle={toggleSound || undefined}
      download={download}
      href={href}
      onClick={onClick}
      ref={ref}
      target={target}
      {...props}
    />
  );
}
