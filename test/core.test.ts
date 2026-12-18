import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FixtureGitHubSource } from "../src/github.ts";
import { group, RuleBasedClassifier } from "../src/classifier.ts";
import { TemplateDrafter } from "../src/drafter.ts";
import { FileStore } from "../src/store.ts";
import { createApp } from "../src/server.ts";
import { PEOPLE } from "../src/fixtures.ts";

const src = new FixtureGitHubSource();
const full = { repos: [], from: "2026-10-01", to: "2026-11-30" };
const URL_RE = /https:\/\/github\.com\/\S+\/(pull|issues)\/\d+/;

test("filters by user", async () => {
  const a = await src.fetchActivity({ ...full, usernames: ["jokafor"] });
  assert.deepEqual(Object.keys(a), ["jokafor"]);
  assert.ok(a.jokafor.prs.length > 0);
  assert.ok(a.jokafor.prs.every((p) => p.author === "jokafor"));
  assert.ok(a.jokafor.reviews.every((r) => r.reviewer === "jokafor"));
});

test("filters by date range (inclusive) and repo", async () => {
  const a = await src.fetchActivity({ usernames: ["jokafor"], repos: [], from: "2026-10-13", to: "2026-10-22" });
  assert.deepEqual(a.jokafor.prs.map((p) => p.number).sort(), [237, 241]);
  const web = await src.fetchActivity({ usernames: ["jokafor"], repos: ["acme/web"], ...{ from: "2026-10-01", to: "2026-11-30" } });
  assert.ok(web.jokafor.prs.every((p) => p.repo === "acme/web"));
});

test("groups into features, bug fixes and impactful reviews", async () => {
  const a = await src.fetchActivity({ ...full, usernames: ["jokafor", "mpatel"] });
  const g = group(a.jokafor, new RuleBasedClassifier());
  assert.ok(g.bugFixes.some((p) => p.number === 228));
  assert.ok(g.features.some((p) => p.number === 237));
  assert.ok(g.other.some((p) => p.number === 256)); // refactor
  assert.ok(g.impactfulReviews.length > 0 && g.impactfulReviews.every((r) => r.ledToChange));
  assert.ok(group(a.mpatel).features.some((p) => p.number === 412));
});

test("every draft sentence cites a PR or issue URL; no scores", async () => {
  const a = await src.fetchActivity({ ...full, usernames: PEOPLE.map((p) => p.username) });
  for (const p of PEOPLE) {
    const d = await new TemplateDrafter().draft(p, group(a[p.username]), "Great mentoring of juniors.");
    const lines = d.text.split("\n");
    assert.ok(lines.length > 3);
    for (const l of lines) assert.match(l, URL_RE, l);
    assert.ok(d.citations.length > 0);
    assert.doesNotMatch(d.text, /score|rank|rating|\d+\s*\/\s*10/i);
  }
});

test("mentor notes appear in the draft", async () => {
  const a = await src.fetchActivity({ ...full, usernames: ["lchen"] });
  const d = await new TemplateDrafter().draft(PEOPLE[2], group(a.lchen), "Led the accessibility push on dark mode.");
  assert.match(d.text, /Led the accessibility push on dark mode/);
  assert.match(d.text.split("\n").find((l) => l.includes("Mentor's note"))!, URL_RE);
});

test("server saves notes, regenerates with them, and persists across restart", async () => {
  const file = join(mkdtempSync(join(tmpdir(), "inm-")), "d.json");
  const boot = async () => {
    const app = createApp({ source: src, classifier: new RuleBasedClassifier(), drafter: new TemplateDrafter(), store: new FileStore(file) });
    await new Promise<void>((r) => app.listen(0, "127.0.0.1", r));
    return { app, base: `http://127.0.0.1:${(app.address() as any).port}` };
  };
  let s = await boot();
  await fetch(`${s.base}/api/notes/mpatel`, { method: "PUT", body: JSON.stringify({ text: "Unblocked support with saved filters." }) });
  const body = JSON.stringify({ ...full, usernames: ["mpatel"] });
  let r = await fetch(`${s.base}/api/drafts`, { method: "POST", body }).then((x) => x.json());
  assert.match(r.drafts[0].text, /Unblocked support with saved filters/);
  s.app.close();

  s = await boot();
  r = await fetch(`${s.base}/api/drafts`, { method: "POST", body }).then((x) => x.json());
  assert.match(r.drafts[0].text, /Unblocked support/);
  s.app.close();
});
