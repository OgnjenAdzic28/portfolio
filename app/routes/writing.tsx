import { readPrefetchedWriting } from "@/lib/writing-prefetch";
import { PageBackLink } from "@/components/page-back-link";
import { WritingArchive } from "@/components/writing-archive";
import { cloudflareEnvContext } from "@/lib/cloudflare-context";
import { toArchiveWriting } from "@/lib/substack";
import { getSubstackPosts } from "@/lib/substack.server";
import type { Route } from "./+types/writing";

const siteUrl = "https://ognjenadzic.com/writing";
const description =
  "Mostly AI, SWE, and whatever Ognjen Adzic is learning at the time.";

export const meta: Route.MetaFunction = () => [
  { title: "Writing | Ognjen Adzic" },
  { name: "description", content: description },
  { property: "og:title", content: "Writing | Ognjen Adzic" },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: siteUrl },
  { tagName: "link", rel: "canonical", href: siteUrl },
];

export async function loader({ context }: Route.LoaderArgs) {
  const env = context.get(cloudflareEnvContext);
  const posts = await getSubstackPosts(env.PORTFOLIO_WRITING_FEED);
  const writing = toArchiveWriting(posts);

  return { writing };
}

export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  const data = await readPrefetchedWriting();
  return data ? { writing: data.writing } : serverLoader();
}

export function headers() {
  return {
    "Cache-Control": "no-store",
  };
}

export default function WritingPage({ loaderData }: Route.ComponentProps) {
  return (
    <main className="writing-page">
      <div className="writing-shell page-reveal-root">
        <PageBackLink />

        <section className="writing-intro" aria-labelledby="writing-title">
          <h1 className="writing-title" id="writing-title">
            things i wrote
          </h1>
          <p className="writing-lede">
            Mostly AI, SWE, and whatever I&apos;m learning at the time. Sometimes I
            get distracted and write about something else.
          </p>
        </section>

        <WritingArchive posts={loaderData.writing} />
      </div>
    </main>
  );
}
