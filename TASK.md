# Task: Impact Notes for Mentors

Build a local web app for a staff engineer who mentors a few engineers: it loads fixture GitHub PR, review and issue activity for chosen usernames and date range, groups it into work categories, and drafts an editable, cited, plain-language impact summary per person with no scores.

## Build
- Define data types for PR, review comment, linked issue, person and draft, plus a fixture dataset of 3 engineers with realistic activity
- Create a GitHubSource interface with a fixture-backed implementation that filters by usernames, repos and date range
- Implement grouping into shipped features, bug fixes and impactful reviews, using a Classifier interface with a deterministic rule-based fake
- Implement a Drafter interface with a fake template-based drafter that writes a short summary where every claim carries a PR or issue link, and folds in the mentor's notes
- Build a small Node HTTP server with JSON endpoints to list people, generate drafts and save notes and edits to a local JSON file
- Build a single-page UI: setup form (repos, usernames, date range), per-person card with notes box, Regenerate button, editable draft textarea, citation list and copy-to-clipboard
- Add tests for date and user filtering, grouping, citation presence in every draft claim, and notes being included in the draft
- Write README with the one-command run, What works, What's faked and Next steps, and add .env.example listing optional variables for a future real adapter

## Include
- One command to start the app (e.g. npm start) serving on localhost with fixture data by default
- Fixture data of about 3 engineers with 5-10 PRs each, review comments and linked issues, including a bug fix, a feature and a review that led to a code change
- Named seams: GitHubSource, Classifier and Drafter interfaces, with the fakes clearly labeled in code and the README
- Every sentence in a draft links to at least one PR or issue URL
- Notes text per person is stored in a local file and appears in the regenerated draft
- Drafts are plain prose with no numeric scores, rankings or cross-person comparison
- A visible UI note that drafts are a starting point for the mentor to edit and that teammates should know this is being used
- Local file storage only, nothing sent to external services

## Out of scope
- Real GitHub API calls and personal token handling
- Real LLM calls
- Jira or Linear integration
- Scores, rankings, dashboards or comparisons between people
- Multi-user accounts, auth or team deployment
- Performance review templates and HR integrations
- Product analytics, DORA metrics or release linking
- Consent or sharing workflow for the people being summarized

## Acceptance checks
- The test suite passes with one command
- Running the documented command starts the app and shows the setup form with fixture usernames prefilled
- Generating drafts shows one editable summary per person, with PR and issue links cited for each claim
- Adding a note for a person and regenerating changes that person's draft to reflect the note, and it persists after restart
- Copy-to-clipboard copies the edited draft text, and no scores or rankings appear anywhere in the UI

_Written by the Build Planner (plan.task/1) from the proposal for 2026-12-10-software-help-staff-engineers._
