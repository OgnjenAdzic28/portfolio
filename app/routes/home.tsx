import {
  Suspense,
  type CSSProperties,
  useEffect,
  useRef,
  useState,
} from "react";
import { Await } from "react-router";
import { AdriaticSea } from "@/components/adriatic-sea";
import { ProductMention } from "@/components/product-mentions";
import { CharacterSwapText } from "@/components/character-swap-text";
import { ContributionGraph } from "@/components/contribution-graph";
import { MediaShelf } from "@/components/media-shelf";
import { AudioLink } from "@/components/audio-link";
import { ReadingProgressDate } from "@/components/reading-progress-date";
import { SectionViewAll } from "@/components/section-view-all";
import {
  emptyContributions,
  parseHomeData,
  toHomeWriting,
} from "@/lib/home-data";
import { cloudflareEnvContext } from "@/lib/cloudflare-context";
import { featuredShelfItems } from "@/lib/shelf";
import { getSubstackPosts } from "@/lib/substack.server";
import { readPrefetchedWriting, watchWriting } from "@/lib/writing-prefetch";
import type { Route } from "./+types/home";

const projects = [
  {
    description:
      "An agent can read a window, click, type and read it again in 178 ms on my Mac, all in the background.",
    href: "https://github.com/OgnjenAdzic28/hush",
    name: "Hush",
    tags: ["Agents", "Computer use", "Rust"],
    year: "2026",
  },
  {
    description:
      "A git-native rules layer for AI agents. I've landed CLI diagnostics, editor guides, CI fixes and a bunch of tests.",
    href: "https://github.com/gnt-ai/gnt",
    name: "gnt",
    tags: ["Core contributor", "Agents", "TypeScript"],
    year: "2026",
  },
  {
    description:
      "A benchmark for agents doing real chores across email, calendar, tasks, memory and approvals.",
    href: "https://github.com/OgnjenAdzic28/agent-workflow-benchmark",
    name: "Agent Workflow Benchmark",
    tags: ["Agents", "Evaluation", "TypeScript"],
    year: "2026",
  },
  {
    description:
      "Water, sky, and obstacle segmentation with vessel tracking and radar demos.",
    href: "https://github.com/OgnjenAdzic28/maritime-perception-mvp",
    name: "Maritime Perception MVP",
    tags: ["Computer vision", "PyTorch", "Maritime"],
    year: "2026",
  },
  {
    description:
      "KITTI verification, YOLO detection, sparse LiDAR depth, tracking, and BEV replay.",
    href: "https://github.com/OgnjenAdzic28/autonomous-perception-lab",
    name: "Autonomous Perception Lab",
    tags: ["Autonomy", "LiDAR", "Tracking"],
    year: "2026",
  },
];

type RevealStyle = CSSProperties & {
  "--reveal-delay": string;
};

function revealStyle(index: number): RevealStyle {
  return { "--reveal-delay": `${(index - 1) * 18}ms` };
}

export async function loader({ context }: Route.LoaderArgs) {
  const env = context.get(cloudflareEnvContext);
  const posts = await getSubstackPosts(env.PORTFOLIO_WRITING_FEED);

  return {
    contributions: emptyContributions,
    writing: toHomeWriting(posts),
  };
}

export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  const data = await readPrefetchedWriting();
  return data ? { contributions: emptyContributions, writing: data.recent } : serverLoader();
}

export function headers() {
  return {
    "Cache-Control": "no-store",
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const [contributions, setContributions] = useState(loaderData.contributions);
  const homeDataTriggerRef = useRef<HTMLElement>(null);
  const { writing } = loaderData;
  const emptyWritingSlots = Array.from(
    { length: Math.max(0, 3 - writing.length) },
    (_, index) => index,
  );

  useEffect(() => {
    const trigger = homeDataTriggerRef.current;

    if (!trigger) {
      return;
    }

    let controller: AbortController | null = null;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) {
        return;
      }

      observer.disconnect();
      controller = new AbortController();

      void fetch("/resources/home-data", {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      })
        .then((response) => (response.ok ? response.json() : null))
        .then((value: unknown) => {
          const parsed = parseHomeData(value);

          if (parsed) {
            setContributions(parsed.contributions);
          }
        })
        .catch((error: unknown) => {
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            console.error("Unable to refresh the Portfolio home data", error);
          }
        });
    });

    observer.observe(trigger);

    return () => {
      observer.disconnect();
      controller?.abort();
    };
  }, []);

  return (
    <main className="site-shell page-reveal-root home-reveal-root" id="top">
      <AdriaticSea />
      <section className="hero editorial-section" aria-labelledby="intro-title">
        <header className="hero-heading reveal" style={revealStyle(1)}>
          <h1 id="intro-title">Hi, I&apos;m Ognjen Adzic</h1>
          <p className="hero-kicker">
            <CharacterSwapText text="Founder at ArchiStella" />
          </p>
        </header>

        <div className="prose-stack">
          <p className="reveal" style={revealStyle(2)}>
            I&apos;m building{" "}
            <ProductMention
              href="https://archistella.app"
              icon="/archistella-icon.svg"
              label="ArchiStella"
              product="archistella"
            />
            , one place for everything a fleet buys. A crew member can snap a
            photo of a broken part at sea. Our agent finds suppliers who can
            reach the ship in time and checks the bill against what actually
            made it on board.{" "}
            <AudioLink
              className="editorial-link"
              href="https://archistella.app/demo"
            >
              Try the demo
            </AudioLink>
            .
          </p>
          <p className="reveal" style={revealStyle(3)}>
            I started coding at 12. At 13, I built the first version of
            ArchiStella on WordPress. Our marketplace grew to 60 shipping
            companies, 150+ suppliers and 50,000+ products in beta. We made it
            to the final round at Techstars Chicago, but suppliers kept taking
            deals offline to skip our fee. We shut it down.
          </p>
          <p className="reveal" style={revealStyle(4)}>
            In the new version, shipowners pay per ship and suppliers join for
            free. Three weeks into the rebuild, a shipowner sent me a few
            invoices and ArchiStella flagged about $5,000 in overcharges.
            Now they want to check the whole year.
          </p>
          <p className="reveal" style={revealStyle(5)}>
            A few days later I won $5,000 for{" "}
            <AudioLink
              className="editorial-link"
              href="https://www.linkedin.com/feed/update/urn:li:share:7541515555044933632/"
            >
              second place at Horowitz Andreessen Academy&apos;s SideQuest
              Sundays W26
            </AudioLink>
            .
          </p>
          <p className="reveal" style={revealStyle(6)}>
            Between the two versions of ArchiStella, I co-founded{" "}
            <ProductMention
              icon="/pingless-icon.webp"
              label="Pingless"
              product="pingless"
            />
            , a web agency, and{" "}
            <ProductMention
              href="https://www.pennyone.app"
              icon="/pennyone-icon.svg"
              label="PennyOne"
              product="pennyone"
            />
            , an email and scheduling assistant.
          </p>
          <p className="reveal" style={revealStyle(7)}>
            I also built{" "}
            <ProductMention
              href="https://github.com/OgnjenAdzic28/hush"
              icon="/hush-icon.svg"
              label="Hush"
              product="hush"
            />{" "}
            so my agents can use my computer while I&apos;m working,{" "}
            <ProductMention
              href="https://invokeable.com"
              icon="/invokeable-icon.svg"
              label="Invokeable"
              product="invokeable"
            />{" "}
            to test what they actually get done, and{" "}
            <ProductMention
              href="https://usedoorman.app"
              icon="/doorman-icon.webp"
              label="Doorman"
              product="doorman"
            />{" "}
            to stop their windows from stealing focus while I type.
          </p>
          <p className="reveal" style={revealStyle(8)}>
            I&apos;m on{" "}
            <AudioLink
              className="editorial-link"
              href="https://github.com/OgnjenAdzic28"
              rel="noreferrer"
              target="_blank"
            >
              GitHub
            </AudioLink>
            ,{" "}
            <AudioLink
              className="editorial-link"
              href="https://x.com/OgnjenAdzic"
              rel="noreferrer"
              target="_blank"
            >
              X
            </AudioLink>
            ,{" "}
            <AudioLink
              className="editorial-link"
              href="https://www.linkedin.com/in/ognjenadzic"
              rel="noreferrer"
              target="_blank"
            >
              LinkedIn
            </AudioLink>
            ,{" "}
            <AudioLink
              className="editorial-link"
              href="https://www.reddit.com/user/OgnjenAdzic/"
              rel="noreferrer"
              target="_blank"
            >
              Reddit
            </AudioLink>
            , and{" "}
            <AudioLink
              className="editorial-link"
              href="https://ognjenadzic.substack.com"
              rel="noreferrer"
              target="_blank"
            >
              Substack
            </AudioLink>
            . You can also read{" "}
            <AudioLink
              className="editorial-link"
              href="/Ognjen_Adzic_Resume.pdf"
              rel="noreferrer"
              target="_blank"
            >
              my CV
            </AudioLink>
            .
          </p>
        </div>
      </section>

      {writing.length > 0 ? (
        <>
          <section className="editorial-section" id="writing" ref={watchWriting}>
            <header className="section-heading section-heading-with-link">
              <span>
                <h2>Recent writing</h2>
              </span>
              <SectionViewAll href="/writing">View all writing</SectionViewAll>
            </header>

            <div className="wide-bleed article-grid">
              {writing.map((post) => (
                <AudioLink
                  className="editorial-card article-card"
                  href={`/writing/${post.slug}`}
                  prefetch="viewport"
                  key={post.slug}
                >
                  <span className="card-copy">
                    <span className="card-title">{post.title}</span>
                    <span className="card-description">{post.description}</span>
                  </span>
                  <span className="card-meta">
                    <ReadingProgressDate
                      dateTime={post.publishedAt}
                      formattedDate={post.formattedDate}
                      slug={post.slug}
                    />
                  </span>
                </AudioLink>
              ))}
              {emptyWritingSlots.map((slot) => (
                <span
                  aria-hidden="true"
                  className="editorial-card article-card writing-empty-slot"
                  key={slot}
                >
                  <span className="writing-empty-mark" />
                </span>
              ))}
            </div>
            {emptyWritingSlots.length > 0 ? (
              <p className="writing-coming-soon">
                More writing is on the way. The empty space is intentional.
              </p>
            ) : null}
          </section>
        </>
      ) : null}

      <section className="editorial-section" id="work" ref={homeDataTriggerRef}>
        <header className="section-heading section-heading-with-link">
          <span>
            <h2>On GitHub</h2>
            <p>
              Stuff you can actually read and run. Most of it I built, some of
              it I help out with.
            </p>
          </span>
          <SectionViewAll external href="https://github.com/OgnjenAdzic28">
            View all on GitHub
          </SectionViewAll>
        </header>

        <div className="wide-bleed project-grid">
          {projects.map((project) => (
            <AudioLink
              className="editorial-card project-card"
              href={project.href}
              key={project.name}
              rel="noreferrer"
              target="_blank"
            >
              <span className="card-copy">
                <span className="card-title">{project.name}</span>
                <span className="card-description">{project.description}</span>
              </span>
              <span className="card-meta">
                <span className="card-year">{project.year}</span>
                <span className="project-tags">
                  {project.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </span>
              </span>
            </AudioLink>
          ))}
        </div>
      </section>

      <Suspense
        fallback={
          <section className="editorial-section" id="contributions">
            <header className="section-heading">
              <h2>Code over time</h2>
              <p>A live view of my past year on GitHub.</p>
            </header>
            <div className="wide-bleed contribution-panel">
              <div className="contribution-heatmap" />
            </div>
          </section>
        }
      >
        <Await resolve={contributions}>
          {(resolvedContributions) => (
            <section className="editorial-section" id="contributions">
              <header className="section-heading">
                <h2>Code over time</h2>
                <p>
                  {resolvedContributions.available &&
                  resolvedContributions.total !== null
                    ? `${resolvedContributions.total.toLocaleString()} contributions across the past year on GitHub. It measures activity, not whether the code was useful.`
                    : (
                      <AudioLink
                        className="editorial-link"
                        href="https://github.com/OgnjenAdzic28?tab=overview"
                      >
                        See my contributions on GitHub
                      </AudioLink>
                    )}
                </p>
              </header>

              {resolvedContributions.columns.length > 0 ? (
                <div className="wide-bleed contribution-panel">
                  <ContributionGraph
                    counts={resolvedContributions.counts}
                    data={resolvedContributions.columns}
                  />
                </div>
              ) : null}
            </section>
          )}
        </Await>
      </Suspense>

      <MediaShelf items={featuredShelfItems} />
    </main>
  );
}
