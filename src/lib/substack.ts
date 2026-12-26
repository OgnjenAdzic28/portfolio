export const substackUrl = "https://ognjenadzic.substack.com";

export type SubstackPost = {
  slug: string;
  title: string;
  description: string;
  content: string;
  url: string;
  publishedAt: string;
  author: string;
  coverImage?: string;
};

export function formatPostDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  }).format(new Date(date));
}

function cleanExcerpt(description: string) {
  return description
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function toArchiveWriting(posts: SubstackPost[]) {
  return posts.map((post) => ({
    description: cleanExcerpt(post.description),
    formattedDate: formatPostDate(post.publishedAt),
    publishedAt: post.publishedAt,
    slug: post.slug,
    title: post.title,
  }));
}
