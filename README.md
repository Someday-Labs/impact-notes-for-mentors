# Impact notes for mentors

A local web app that loads fixture GitHub PR, review and issue activity for chosen usernames and a date range, groups it into shipped features, bug fixes and impactful reviews, and drafts an editable, cited, plain-language summary per person for a mentor to build on. No scores, rankings or comparisons.

## Run it

Requires Node 22.18+ (developed on Node 24). No dependencies, so there is no install step.

```sh
npm start        # http://localhost:3000 (PORT=... to change)
npm test         # runs the test suite
```

Notes and edits are stored in `data/mentor-data.json` (git-ignored; override with `DATA_FILE`). See `.env.example`.

## What works

- Setup form prefilled with the fixture usernames, repos and date range (Oct–Nov 2026).
- "Generate drafts" gives one card per person: a notes box, a Regenerate button, an editable draft, a citation list and Copy to clipboard (copies the textarea's current, edited text).
- Every draft sentence is one line ending in at least one PR or issue link.
- Notes are saved to the local JSON file when you leave the box (or press Regenerate). Regenerating folds each note line into the draft, cited against the best-matching PR (a `#123` reference or title-word overlap, otherwise the first PR). Notes and edits persist across restarts; generating again shows your saved edit, and Regenerate replaces it with a fresh draft.
- Filtering by username, repo and date range (inclusive); grouping; and the UI banner saying drafts are a starting point and teammates should know the tool is used.
- Tests (`node:test`): date/user/repo filtering, grouping, citation on every draft line, notes in draft, and notes persisting across a server restart.

## What's faked

- **`GitHubSource`** (`src/github.ts`): `FixtureGitHubSource` serves hard-coded data from `src/fixtures.ts` (3 engineers, 5–6 PRs each, review comments, linked issues). No GitHub API or tokens.
- **`Classifier`** (`src/classifier.ts`): `RuleBasedClassifier` uses labels and title keywords (`fix…`, `add…`). A review is "impactful" if the fixture flag `ledToChange` is true; that flag is hand-set, not detected.
- **`Drafter`** (`src/drafter.ts`): `TemplateDrafter` fills fixed sentence templates. There is no LLM. Wording is repetitive.
- Default date range is hard-coded in the server. There is no auth or multi-user support.
- Known gap: if a person has no activity in the range, a note can't be cited, so it stays saved but is left out of the draft.
- The server smoke run was not done in my sandbox; the HTTP flow is covered only by the automated server test, and the UI page was not exercised in a browser.

## Next steps

1. Real `GitHubSource` (GraphQL/REST with a token from `GITHUB_TOKEN`), including detecting which review comments led to follow-up commits.
2. LLM-backed `Drafter` that must still return a citation for every claim, with a post-check that rejects uncited sentences.
3. Better note placement: let the mentor tag a note to specific PRs in the UI instead of heuristic matching.
4. Show draft history/diffs so a regenerate doesn't overwrite a hand-edited draft without confirmation.
5. Browser-level test of the UI (copy, regenerate, persistence).

## License

PolyForm Strict 1.0.0 (see `LICENSE`): noncommercial use only, and no changes or redistribution. The code is public so its checks can run, not for reuse.
