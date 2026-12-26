import { getGitHubContributions } from "@/lib/github-contributions.server";

export async function loader() {
  const contributions = await getGitHubContributions();
  return Response.json(
    { contributions },
    {
      headers: {
        "Cache-Control": contributions.available ? "private, max-age=60" : "no-store",
      },
    },
  );
}
