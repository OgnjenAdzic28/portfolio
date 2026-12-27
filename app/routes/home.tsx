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
import { emailHref } from "@/lib/social-links";
import { featuredShelfItems } from "@/lib/shelf";
import { getSubstackPosts } from "@/lib/substack.server";
import { readPrefetchedWriting, watchWriting } from "@/lib/writing-prefetch";
import type { Route } from "./+types/home";

const hushRepo = "https://github.com/OgnjenAdzic28/hush";
const hushVoice = `${hushRepo}/tree/main/mac`;

const projects = [
  {
    description:
      "On my Mac, an agent can read a window, click, type and read it again in 178 ms, all in the background. I built Hush Voice into the Mac app so I can talk to my agents. My Mac transcribes everything locally.",
    href: hushRepo,
    name: "Hush",
    tags: ["AI computer use", "Rust", "Swift"],
    year: "2026",
  },
  {
    description:
      "gnt checks what AI agents are allowed to do. I built gnt doctor and fixed CI timeouts by isolating 79 test files.",
    href: "https://github.com/gnt-ai/gnt",
    name: "gnt",
    tags: ["Core contributor", "Agents", "TypeScript"],
    year: "2026",
  },
  {
    description:
      "30 tests for agent memory, privacy, prompt injection and whether agents ask before acting.",
    href: "https://github.com/OgnjenAdzic28/agent-workflow-benchmark",
    name: "Agent Workflow Benchmark",
    tags: ["Agents", "Evaluation", "TypeScript"],
    year: "2026",
  },
  {
    description:
      "I trained a model to tell sky, water and obstacles apart, then added vessel tracking and simulated radar.",
    href: "https://github.com/OgnjenAdzic28/maritime-perception-mvp",
    name: "Maritime Perception MVP",
    tags: ["Computer vision", "PyTorch", "Maritime"],
    year: "2026",
  },
  {
    description:
      "I combined YOLO and LiDAR to track objects in KITTI driving footage and wrote a Rust parser for replays.",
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
            <CharacterSwapText text="Founder, developer, allegedly a writer." />
          </p>
          <p className="hero-contact">
            <AudioLink className="editorial-link" href={emailHref}>
              Email me
            </AudioLink>
            <AudioLink
              className="editorial-link"
              href="/Ognjen_Adzic_Resume.pdf"
              rel="noreferrer"
              target="_blank"
            >
              My CV
            </AudioLink>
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
            photo of a broken part at sea. Our agent finds suppliers at the next
            port and compares their quotes. The cheapest one is no good if the
            ship leaves before the part gets there. The buyer approves the order
            and our agent checks the bill against what actually made it on board.{" "}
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
            I&apos;m also building{" "}
            <ProductMention
              href="https://invokeable.com"
              icon="/invokeable-icon.svg"
              label="Invokeable"
              product="invokeable"
            />{" "}
            to test what AI agents actually do in your app. Say an agent
            retries a refund and ends up paying someone twice. Invokeable
            catches that, proposes a fix and runs the same test again.
          </p>
          <p className="reveal" style={revealStyle(7)}>
            I built{" "}
            <ProductMention
              href={hushRepo}
              icon="/hush-icon.svg"
              label="Hush"
              product="hush"
            />{" "}
            so my AI agents and I could use the same computer at the same time.
            I&apos;ve had 10 agents working in 10 apps on one Mac and still had
            my mouse to myself. Hush was the{" "}
            <AudioLink
              className="editorial-link"
              href={`${hushRepo}/blob/main/docs/comparison.md`}
            >
              fastest of the five computer use tools I tested
            </AudioLink>
            . I added{" "}
            <AudioLink className="editorial-link" href={hushVoice}>
              Hush Voice
            </AudioLink>{" "}
            so I can just say “Codex, check my mail” while Claude reads my notes.
          </p>
          <p className="reveal" style={revealStyle(8)}>
            I also made{" "}
            <ProductMention
              href="https://usedoorman.app"
              icon="/doorman-icon.webp"
              label="Doorman"
              product="doorman"
            />{" "}
            because my agents kept opening windows on top of whatever I was
            typing.
          </p>
          <p className="reveal" style={revealStyle(9)}>
            Between the two versions of ArchiStella, I co-founded{" "}
            <ProductMention
              icon="/pingless-icon.webp"
              label="Pingless"
              product="pingless"
            />
            , a web agency, and{" "}
            <ProductMention
              icon="/pennyone-icon.svg"
              label="PennyOne"
              product="pennyone"
            />
            , a proactive email and scheduling assistant. It would notice I owed
            someone a reply and draft it before I asked.
          </p>
          <p className="reveal" style={revealStyle(10)}>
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
            .
          </p>
        </div>
      </section>

      <section className="editorial-section" id="work" ref={homeDataTriggerRef}>
        <header className="section-heading section-heading-with-link">
          <span>
            <h2>Open source</h2>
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
