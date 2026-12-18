import { PEOPLE, PULL_REQUESTS, REPOS, REVIEW_COMMENTS } from "./fixtures.ts";
import type { Activity, Person, Query } from "./types.ts";

/** Seam: swap this for a real GitHub adapter (see .env.example). */
export interface GitHubSource {
  listPeople(): Promise<Person[]>;
  listRepos(): Promise<string[]>;
  fetchActivity(query: Query): Promise<Record<string, Activity>>;
}

const inRange = (day: string, from: string, to: string) => {
  const d = day.slice(0, 10);
  return (!from || d >= from) && (!to || d <= to);
};

/** FAKE: serves the hard-coded dataset in fixtures.ts. No network. */
export class FixtureGitHubSource implements GitHubSource {
  async listPeople() {
    return PEOPLE;
  }
  async listRepos() {
    return REPOS;
  }
  async fetchActivity(q: Query) {
    const repoOk = (r: string) => q.repos.length === 0 || q.repos.includes(r);
    const out: Record<string, Activity> = {};
    for (const username of q.usernames) {
      out[username] = {
        prs: PULL_REQUESTS.filter(
          (p) => p.author === username && repoOk(p.repo) && inRange(p.mergedAt, q.from, q.to),
        ),
        reviews: REVIEW_COMMENTS.filter(
          (r) => r.reviewer === username && repoOk(r.repo) && inRange(r.createdAt, q.from, q.to),
        ),
      };
    }
    return out;
  }
}
