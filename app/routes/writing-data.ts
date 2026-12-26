import { cloudflareEnvContext } from "@/lib/cloudflare-context";
import { getWritingFeed } from "@/lib/substack.server";
import { toHomeWriting } from "@/lib/home-data";
import { toArchiveWriting } from "@/lib/substack";
import type { Route } from "./+types/writing-data";

// One bounded read for the links in view. Large articles still have their
// normal route loader, and failed prefetches never cache an outage snapshot.
export async function loader({ context }: Route.LoaderArgs) {
  const headers = { "Cache-Control": "no-store" };
  const env = context.get(cloudflareEnvContext);
  const feed = await getWritingFeed(env.PORTFOLIO_WRITING_FEED);
  if (!feed.posts.length) return new Response(null, { status: 204, headers });

  let remaining = 160 * 1024;
  const posts = feed.posts.filter((post) => {
    const size = Buffer.byteLength(post.content);
    if (size > remaining) return false;
    remaining -= size;
    return true;
  });

  return Response.json(
    {
      recent: toHomeWriting(feed.posts),
      writing: toArchiveWriting(feed.posts),
      posts,
      freshFor: feed.expiresAt === null ? null : Math.max(0, feed.expiresAt - Date.now()),
    },
    { headers },
  );
}
