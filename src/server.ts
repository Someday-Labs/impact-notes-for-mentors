import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { FixtureGitHubSource, type GitHubSource } from "./github.ts";
import { RuleBasedClassifier, group, type Classifier } from "./classifier.ts";
import { TemplateDrafter, type Drafter } from "./drafter.ts";
import { FileStore } from "./store.ts";
import type { Draft, Query } from "./types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export interface Deps {
  source: GitHubSource;
  classifier: Classifier;
  drafter: Drafter;
  store: FileStore;
}

const send = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

const readJson = async (req: IncomingMessage): Promise<any> => {
  let s = "";
  for await (const c of req) s += c;
  return s ? JSON.parse(s) : {};
};

const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : [];

export function createApp(deps: Deps): Server {
  const { source, classifier, drafter, store } = deps;

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const path = url.pathname;

      if (req.method === "GET" && (path === "/" || path === "/index.html")) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        return res.end(await readFile(join(root, "public", "index.html")));
      }
      if (req.method === "GET" && path === "/api/people") {
        const data = store.load();
        return send(res, 200, {
          people: await source.listPeople(),
          repos: await source.listRepos(),
          defaults: { from: "2026-10-01", to: "2026-11-30" },
          notes: data.notes,
        });
      }
      if (req.method === "POST" && path === "/api/drafts") {
        const b = await readJson(req);
        const q: Query = {
          usernames: strList(b.usernames),
          repos: strList(b.repos),
          from: String(b.from ?? ""),
          to: String(b.to ?? ""),
        };
        const people = await source.listPeople();
        const activity = await source.fetchActivity(q);
        const data = store.load();
        const drafts: (Draft & { notes: string; savedEdit: string | null })[] = [];
        for (const username of q.usernames) {
          const person = people.find((p) => p.username === username) ?? { username, name: username };
          const d = await drafter.draft(
            person,
            group(activity[username] ?? { prs: [], reviews: [] }, classifier),
            data.notes[username] ?? "",
          );
          drafts.push({ ...d, notes: data.notes[username] ?? "", savedEdit: b.useSaved ? (data.edits[username] ?? null) : null });
        }
        return send(res, 200, { drafts });
      }
      const m = path.match(/^\/api\/(notes|edits)\/([\w.-]+)$/);
      if (req.method === "PUT" && m) {
        const b = await readJson(req);
        const text = String(b.text ?? "");
        if (m[1] === "notes") store.setNotes(m[2], text);
        else store.setEdit(m[2], text);
        return send(res, 200, { ok: true });
      }
      send(res, 404, { error: "not found" });
    } catch (e) {
      send(res, 500, { error: String((e as Error).message) });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  const app = createApp({
    source: new FixtureGitHubSource(),
    classifier: new RuleBasedClassifier(),
    drafter: new TemplateDrafter(),
    store: new FileStore(process.env.DATA_FILE ?? join(root, "data", "mentor-data.json")),
  });
  app.listen(port, "127.0.0.1", () => console.log(`Impact notes running at http://localhost:${port} (fixture data)`));
}
