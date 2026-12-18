import type { LinkedIssue, Person, PullRequest, ReviewComment } from "./types.ts";

export const PEOPLE: Person[] = [
  { username: "mpatel", name: "Maya Patel" },
  { username: "jokafor", name: "Jonah Okafor" },
  { username: "lchen", name: "Lin Chen" },
];

export const REPOS = ["acme/web", "acme/api"];

const issue = (repo: string, number: number, title: string, labels: string[]): LinkedIssue => ({
  repo,
  number,
  title,
  labels,
  url: `https://github.com/${repo}/issues/${number}`,
});

const pr = (
  repo: string,
  number: number,
  author: string,
  title: string,
  mergedAt: string,
  labels: string[],
  body: string,
  linkedIssues: LinkedIssue[] = [],
): PullRequest => ({
  repo,
  number,
  author,
  title,
  mergedAt,
  labels,
  body,
  linkedIssues,
  url: `https://github.com/${repo}/pull/${number}`,
});

export const PULL_REQUESTS: PullRequest[] = [
  // Maya: feature-leaning, one bug fix
  pr("acme/web", 412, "mpatel", "Add saved filters to the orders table", "2026-10-06", ["feature"], "Lets support staff save and share table filters.", [issue("acme/web", 388, "Support wants reusable order filters", ["enhancement"])]),
  pr("acme/web", 419, "mpatel", "Fix double-submit on checkout button", "2026-10-09", ["bug"], "Disable button while request is in flight.", [issue("acme/web", 401, "Customers charged twice when clicking Pay quickly", ["bug", "customer-impact"])]),
  pr("acme/api", 233, "mpatel", "Add cursor pagination to /orders", "2026-10-14", ["feature"], "Replaces offset pagination for large accounts."),
  pr("acme/web", 431, "mpatel", "Add CSV export for saved filters", "2026-10-21", ["feature"], "Export the filtered orders as CSV.", [issue("acme/web", 395, "Export filtered orders to CSV", ["enhancement"])]),
  pr("acme/web", 440, "mpatel", "Update dependency versions", "2026-10-28", ["chore"], "Routine bumps."),
  pr("acme/api", 250, "mpatel", "Add order search endpoint", "2026-11-12", ["feature"], "Full-text search over orders."),

  // Jonah: backend reliability / bug fixes
  pr("acme/api", 228, "jokafor", "Fix N+1 query in invoice listing", "2026-10-05", ["bug", "performance"], "Batches line item lookups; invoice page load drops from seconds to well under one.", [issue("acme/api", 210, "Invoice list times out for large customers", ["bug", "customer-impact"])]),
  pr("acme/api", 237, "jokafor", "Add retry with backoff to webhook delivery", "2026-10-13", ["feature"], "Failed webhooks are retried instead of dropped."),
  pr("acme/api", 241, "jokafor", "Fix timezone bug in monthly billing cutoff", "2026-10-22", ["bug"], "Cutoff was computed in server local time.", [issue("acme/api", 222, "Billing cutoff off by one day for APAC accounts", ["bug"])]),
  pr("acme/api", 247, "jokafor", "Fix crash when customer has no billing address", "2026-11-03", ["bug"], "Handle null address in receipts.", [issue("acme/api", 239, "500 on receipt for customers without address", ["bug"])]),
  pr("acme/web", 436, "jokafor", "Add rate limit banner for API errors", "2026-11-10", ["feature"], "Shows a friendly banner on 429 responses."),
  pr("acme/api", 256, "jokafor", "Refactor billing module into smaller files", "2026-11-18", ["refactor"], "No behaviour change."),

  // Lin: frontend + a lot of reviewing
  pr("acme/web", 415, "lchen", "Add keyboard navigation to the dashboard menu", "2026-10-07", ["feature", "accessibility"], "Arrow-key navigation and focus management.", [issue("acme/web", 380, "Menu not usable without a mouse", ["accessibility"])]),
  pr("acme/web", 424, "lchen", "Fix layout shift on slow image loads", "2026-10-15", ["bug"], "Reserve space for product images."),
  pr("acme/web", 433, "lchen", "Add dark mode toggle", "2026-10-27", ["feature"], "User-level preference stored locally."),
  pr("acme/web", 438, "lchen", "Fix stale cart count after removing an item", "2026-11-05", ["bug"], "Invalidate cart query on removal.", [issue("acme/web", 410, "Cart badge shows wrong count", ["bug"])]),
  pr("acme/api", 253, "lchen", "Add feature flag endpoint for the web client", "2026-11-14", ["feature"], "Serves flags per account."),
];

const rc = (
  id: string,
  p: PullRequest,
  reviewer: string,
  createdAt: string,
  body: string,
  ledToChange: boolean,
): ReviewComment => ({
  id,
  repo: p.repo,
  prNumber: p.number,
  prTitle: p.title,
  prAuthor: p.author,
  prUrl: p.url,
  reviewer,
  body,
  createdAt,
  ledToChange,
});

const find = (repo: string, n: number) => PULL_REQUESTS.find((p) => p.repo === repo && p.number === n)!;

export const REVIEW_COMMENTS: ReviewComment[] = [
  rc("r1", find("acme/api", 237), "mpatel", "2026-10-12", "Retries without jitter could stampede a recovering customer endpoint; can we add jitter?", true),
  rc("r2", find("acme/web", 424), "mpatel", "2026-10-14", "Nit: rename this variable.", false),
  rc("r3", find("acme/api", 241), "lchen", "2026-10-21", "Looks good, thanks!", false),
  rc("r4", find("acme/api", 233), "jokafor", "2026-10-13", "This query still scans the whole table when the cursor is null. An index on created_at would fix it.", true),
  rc("r5", find("acme/web", 419), "jokafor", "2026-10-08", "Is the button disabled for keyboard users too? Enter would still fire the handler.", true),
  rc("r6", find("acme/web", 412), "lchen", "2026-10-05", "Saved filters are stored unescaped in the URL; this would break on filter names with '&'. Please encode.", true),
  rc("r7", find("acme/web", 433), "jokafor", "2026-10-26", "Could we default to the OS preference?", true),
  rc("r8", find("acme/api", 250), "lchen", "2026-11-11", "Typo in the docstring.", false),
  rc("r9", find("acme/web", 431), "lchen", "2026-10-20", "Spreadsheet apps execute cells starting with '=' — CSV export should neutralise those values (CSV injection).", true),
  rc("r10", find("acme/web", 436), "lchen", "2026-11-09", "Approved.", false),
  rc("r11", find("acme/api", 247), "mpatel", "2026-11-02", "Could we add a test for the null-address case?", true),
  rc("r12", find("acme/api", 253), "mpatel", "2026-11-13", "LGTM", false),
];
