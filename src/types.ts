export interface Person {
  username: string;
  name: string;
}

export interface LinkedIssue {
  repo: string;
  number: number;
  title: string;
  url: string;
  labels: string[];
}

export interface PullRequest {
  repo: string;
  number: number;
  title: string;
  body: string;
  author: string;
  url: string;
  mergedAt: string; // ISO date
  labels: string[];
  linkedIssues: LinkedIssue[];
}

export interface ReviewComment {
  id: string;
  repo: string;
  prNumber: number;
  prTitle: string;
  prAuthor: string;
  prUrl: string;
  reviewer: string;
  body: string;
  createdAt: string; // ISO date
  /** True when the author changed the code in response to this comment. */
  ledToChange: boolean;
}

export interface Activity {
  prs: PullRequest[];
  reviews: ReviewComment[];
}

export interface Query {
  usernames: string[];
  repos: string[]; // empty = all repos
  from: string; // YYYY-MM-DD inclusive
  to: string; // YYYY-MM-DD inclusive
}

export interface Grouped {
  features: PullRequest[];
  bugFixes: PullRequest[];
  other: PullRequest[];
  impactfulReviews: ReviewComment[];
}

export interface Citation {
  url: string;
  label: string;
}

export interface Draft {
  username: string;
  name: string;
  text: string;
  citations: Citation[];
}
