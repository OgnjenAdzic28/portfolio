import type { HomeWritingItem } from "./home-data";
import type { SubstackPost } from "./substack";

type WritingData = {
  writing: HomeWritingItem[];
  recent: HomeWritingItem[];
  posts: SubstackPost[];
  freshFor: number | null;
};

let pending: Promise<WritingData | null> | undefined;
let cached: { data: WritingData; expiresAt: number } | undefined;

export function readPrefetchedWriting() {
  if (cached && Date.now() < cached.expiresAt) return cached.data;
  return pending;
}

export function prefetchWriting() {
  if (readPrefetchedWriting()) return;
  const connection =
    typeof navigator !== "undefined" && "connection" in navigator
      ? navigator.connection
      : null;
  if (
    connection &&
    typeof connection === "object" &&
    "saveData" in connection &&
    connection.saveData
  )
    return;

  // Count transfer time against the remaining server TTL. A navigation can
  // join the in-flight request, but never extend the feed's freshness window.
  const start = Date.now();
  pending = fetch("/resources/writing", { signal: AbortSignal.timeout(2500) })
    .then(async (response) => {
      if (response.status !== 200) return null;
      const data: WritingData = await response.json();
      // A click already waiting on an outage snapshot can use it once.
      // The next navigation must retry the live feed.
      if (data.freshFor === null) return data;
      const expiresAt = start + data.freshFor;
      if (!(expiresAt > Date.now())) return null;
      cached = { data, expiresAt };
      return data;
    })
    .catch(() => null)
    .finally(() => {
      pending = undefined;
    });
}

export function watchWriting(element: HTMLElement | null) {
  if (!element) return;
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) prefetchWriting();
    },
    { rootMargin: "240px" },
  );
  observer.observe(element);
  return () => observer.disconnect();
}
