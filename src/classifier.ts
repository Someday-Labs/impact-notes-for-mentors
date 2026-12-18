import type { Activity, Grouped, PullRequest, ReviewComment } from "./types.ts";

export type PrKind = "feature" | "bugfix" | "other";

/** Seam: replace with an LLM-backed classifier later. */
export interface Classifier {
  classifyPr(pr: PullRequest): PrKind;
  isImpactfulReview(review: ReviewComment): boolean;
}

/** FAKE: deterministic keyword/label rules, no model involved. */
export class RuleBasedClassifier implements Classifier {
  classifyPr(pr: PullRequest): PrKind {
    const labels = [...pr.labels, ...pr.linkedIssues.flatMap((i) => i.labels)].map((l) => l.toLowerCase());
    if (labels.includes("bug") || /^fix\b/i.test(pr.title)) return "bugfix";
    if (labels.includes("feature") || /^add\b/i.test(pr.title)) return "feature";
    return "other";
  }
  isImpactfulReview(review: ReviewComment): boolean {
    return review.ledToChange;
  }
}

export function group(activity: Activity, classifier: Classifier = new RuleBasedClassifier()): Grouped {
  const g: Grouped = { features: [], bugFixes: [], other: [], impactfulReviews: [] };
  for (const pr of activity.prs) {
    const kind = classifier.classifyPr(pr);
    (kind === "feature" ? g.features : kind === "bugfix" ? g.bugFixes : g.other).push(pr);
  }
  g.impactfulReviews = activity.reviews.filter((r) => classifier.isImpactfulReview(r));
  return g;
}
