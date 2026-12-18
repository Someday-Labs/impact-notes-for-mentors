import type { Citation, Draft, Grouped, Person, PullRequest } from "./types.ts";

/** Seam: replace with an LLM-backed drafter later. */
export interface Drafter {
  draft(person: Person, groups: Grouped, notes: string): Promise<Draft>;
}

const firstSentence = (s: string) => {
  const m = s.trim().match(/^.*?[.?!](\s|$)/);
  return (m ? m[0] : s).trim();
};
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const trimEnd = (s: string) => s.replace(/[.\s]+$/, "");

/**
 * FAKE: fills in fixed sentence templates. Each sentence (one per line) ends
 * with at least one PR or issue URL. No scores, counts or comparisons.
 */
export class TemplateDrafter implements Drafter {
  async draft(person: Person, g: Grouped, notes: string): Promise<Draft> {
    const first = person.name.split(" ")[0];
    const lines: string[] = [];
    const cites = new Map<string, string>();
    const cite = (url: string, label: string) => {
      if (!cites.has(url)) cites.set(url, label);
      return url;
    };
    const prLabel = (p: PullRequest) => `${p.repo}#${p.number}: ${p.title}`;
    const issueNote = (p: PullRequest) => {
      const i = p.linkedIssues[0];
      return i ? ` and closed the linked issue "${i.title}" (${cite(i.url, `${i.repo}#${i.number}: ${i.title}`)})` : "";
    };

    for (const p of g.features) {
      lines.push(`${first} shipped "${p.title}" (${cite(p.url, prLabel(p))})${issueNote(p)}.`);
    }
    for (const p of g.bugFixes) {
      const i = p.linkedIssues[0];
      const why = i ? `, resolving "${i.title}" (${cite(i.url, `${i.repo}#${i.number}: ${i.title}`)})` : "";
      lines.push(`${first} fixed a bug with "${p.title}" (${cite(p.url, prLabel(p))})${why}.`);
    }
    for (const p of g.other) {
      lines.push(`${first} also did maintenance work: "${p.title}" (${cite(p.url, prLabel(p))}).`);
    }
    for (const r of g.impactfulReviews) {
      lines.push(
        `In review of "${r.prTitle}" (${cite(r.prUrl, `${r.repo}#${r.prNumber}: ${r.prTitle}`)}), ${first} raised a point that led to a code change: ${lower(trimEnd(firstSentence(r.body)))}.`,
      );
    }

    // Fold in mentor notes; each note line is cited against the best-matching PR.
    const all: PullRequest[] = [...g.features, ...g.bugFixes, ...g.other];
    const noteLines = notes.split("\n").map((l) => l.trim()).filter(Boolean);
    for (const n of noteLines) {
      const target = this.matchPr(n, all);
      const url = target ? target.url : g.impactfulReviews[0]?.prUrl;
      if (!url) continue; // nothing to cite in this range; note stays saved but is not drafted
      const label = target ? prLabel(target) : `${g.impactfulReviews[0].repo}#${g.impactfulReviews[0].prNumber}: ${g.impactfulReviews[0].prTitle}`;
      lines.push(`Mentor's note: ${trimEnd(n)} (${cite(url, label)}).`);
    }

    if (lines.length === 0) lines.push(`No matching activity found for ${first} in this range and these repos.`);
    return {
      username: person.username,
      name: person.name,
      text: lines.join("\n"),
      citations: [...cites].map(([url, label]) => ({ url, label }) as Citation),
    };
  }

  private matchPr(note: string, prs: PullRequest[]): PullRequest | undefined {
    const num = note.match(/#(\d+)/);
    if (num) {
      const hit = prs.find((p) => p.number === Number(num[1]));
      if (hit) return hit;
    }
    const words = new Set(note.toLowerCase().match(/[a-z]{5,}/g) ?? []);
    let best: PullRequest | undefined;
    let bestScore = 0;
    for (const p of prs) {
      const score = (p.title.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter((w) => words.has(w)).length;
      if (score > bestScore) [best, bestScore] = [p, score];
    }
    return best ?? prs[0];
  }
}
