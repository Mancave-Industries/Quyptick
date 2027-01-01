> For the production schedule, testing, signed reserve and recovery see [Daily release](DAILY.md). The following notes describe the historical preview.

# Operating the editorial preview

[Release dashboard](RELEASE.md) · [Workbench](../cryptic-setter/v2/) · [Audit](audit.md) · [Benchmark](research.md)

The playtest is independent of the public schedule. Use Node 24 and run from the repository root. The v2 programs use Node built-ins. Installing the locked packages also allows you to test the existing TypeScript code.

```sh
cd cryptic-setter
npm ci --ignore-scripts
npm run typecheck
npm test
npm run playtest -- dist/playtest
node v2/ledger.mjs > dist/editorial-ledger.json
node v2/release.mjs check 2026-12-29
```

Use a fresh playtest directory each time. Serve the resulting folder over HTTP. Only its contents are meant for the private playtest. Never deploy the entire dist folder, which can include answer keys, rejected drafts or old proposals. The last command validates every scheduled file against the manifest, its ID, tier and six entries. It intentionally returns 2 where the starting date has no Standard puzzle. Omit the date to check today in UTC. Run this before each release and after confirming the deployed Daily screen. This branch installs no background job.

## Replenish the bank

1. **Collect different ideas first.** Choose familiar answers with multiple useful senses or letter patterns. Grade answers, surfaces, components and teaching text in [vocabulary.json](../cryptic-setter/v2/vocabulary.json). A means everyday and B means common educated English. C needs Hard review. Neither D nor E belongs in a production batch. Unknown material is held. Keep the British sound pairs, abbreviations and pronunciation exceptions small and auditable.
2. **Write the entire clue.** Generate a setting brief with `node v2/setter.mjs brief STAR standard`. Seek ten alternatives and four different devices when the word permits. The optional `demo` command produces 24 template drafts for STAR. Its job is to expose possibilities, including weak ones. The prototype used individually authored candidates. It did not run ten drafts for every answer. The `audition` function accepts separate setter, solver, editor and novice workers supplied by the operator. There is no paid model connection in this path.
3. **Check before review.** Use one UTF-8 line per draft. The format is `ANSWER|device|surface|definition|indicator|material|nudge`. Leave the indicator empty when none is appropriate. Keep the surface free of enumeration. For a retained Hard record append `|hard` and pass hard to intake. [Setter instructions](../cryptic-setter/v2/setter.mjs) give the notation for each mechanism. Run `node v2/setter.mjs intake path/to/drafts.txt standard` and retain the returned rejections and reasons in the batch working records. Do not share this full output with a solver.
4. **Preserve versions.** Append one finalist per answer to [desk.txt](../cryptic-setter/v2/desk.txt). Line numbers are stable numeric IDs. Do not reorder them. Register the ID range, date, version and source in [lifecycle.json](../cryptic-setter/v2/lifecycle.json). Keep unsuccessful alternatives in the batch report. The current finalist lookup is by answer, so use a fresh version of the desk for a second accepted wording of the same answer and retain the old records. The ledger is a derived report. Edit the source records, never the export.
5. **Solve without the key.** Export `node v2/setter.mjs blind`. Send only the requests to an isolated solver with no setter conversation, answer file, other solutions or repository context. Request guess, alternatives, confidence from 0 to 1, a parse, difficulty and possible novice obstacles. Store the returned IDs in [solves.json](../cryptic-setter/v2/solves.json). A second novice read can flag unfamiliar conventions before the editor sees the key. No role playing or simulation establishes a human solve time.
6. **Edit separately.** Read the surface aloud, then check each meaning, indicator, grammatical link, every letter, spelling, ambiguity, duplication and the usefulness of the nudge. A technically correct but implausible clue goes back. In [review.json](../cryptic-setter/v2/review.json) record marks in the order below, a note, any veto and a reason if over 14 words. Copy the exact reviewed line to [reviewed.json](../cryptic-setter/v2/reviewed.json) only after both reviews. Changed text invalidates the association. Record unresolved concerns as vetoes. A later withdrawal belongs in lifecycle.retired under the stable review ID with its reason.

| Criterion | Fairness | Surface | Definition | Accessibility | Wit | Economy | Misdirection | Originality | Explanation |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Maximum | 20 | 20 | 15 | 10 | 10 | 10 | 5 | 5 | 5 |

95–100 is exceptional, 90–94 excellent and 85–89 eligible for review. Revise 75–84 and reject lower scores. The implementation holds anything below 85 or below 17/20 for fairness, 14/20 for surface or 12/15 for definition. Blind guesses must be correct with confidence of at least 0.65. A veto or mechanical failure blocks selection regardless of score. The figures are initial editorial settings. Audit them against human feedback.

## Compile and test the grid

```sh
node v2/release.mjs select 2026-12-30 1 standard
node v2/build.mjs dist/blind-with-crossings.json --blind
node v2/release.mjs proofs 2026-12-30 > dist/proofs.json
```

These dates are examples only. The first command returns masked, numbered requests for an automatically proposed group. The selector uses a rolling 30-day device balance and a bounded search. Resolve the IDs locally against the desk. Save the chosen groups in [selection.txt](../cryptic-setter/v2/selection.txt), one line per day with six uppercase answers separated by spaces, easy opening first and bonus last. The preview has ten curated groups. The second command places the **saved groups** and exports their final blind requests. Use a new session for the crossing solve. Record the exact masks and returned guesses and alternatives in [crossings.json](../cryptic-setter/v2/crossings.json). Repeat the trial if the grid changes.

Do not count locked bonus letters towards the first five clues. The five entries must connect and the bonus must cross at least twice. Look for alternative solutions that still fit, repeated roots, similar joke structures, predictable bonus devices and regional pronunciation issues. Automated checks cover literal repeats, 180-day answer reuse, 90-day textual or construction similarity and adjacent indicators where metadata exists. Legacy records have less metadata. This is not a comprehensive semantic plagiarism check.

The final command exports dated proofs of the saved groups in awaiting-review state. Check each clue on its phone-sized grid and verify that every hint still makes sense. Require a mean score of at least 88 per grid. Keep the ten sample regression cases when extending the fixtures. The tests also pin the historical calendar and bank counts, so update those assertions alongside a reviewed content change.

## Stage, verify and roll back

- The production approval file [signoffs.json](../cryptic-setter/v2/signoffs.json) is deliberately empty. An authorised final editor can retain each accepted proof under its dated ID, adding their name in `approvedBy` and changing `status` to `approved`. Keep the snapshot intact. The audit trail relies on repository review. A name is not proof of identity.
- Only after final approval, run `node v2/release.mjs stage 2026-12-30 dist/proposal` with the approved start date and a new output folder. Unapproved, stale, repeated or colliding records must fail. Hard requires Standard already scheduled for that day. Output consists of new puzzle files and proposed manifest and calendar copies. The command never publishes. Stage Standard first, then validate Hard against that updated calendar in a release checkout.
- Review generated files in a separate release change. Preserve old puzzles, progress keys and the previous manifest and calendar. Only copy reviewed puzzle JSON and the two checked indexes to app/puzzles. Run type checking, all tests, coverage, a cold browser launch and saved-game reload. The existing Pages workflow deploys app changes on main. Keep the draft unmerged until the release decision.
- After an authorised release, compare the live Daily screen and archive with the planned date, tier, opening clue, bonus and saved progress. Record evidence under lifecycle.published by review ID and ISO date. The ledger counts use only when calendar and release evidence agree.
- For a rejected preview keep production untouched. Rebuild the last good private copy and redeploy it to the same owner-only project if required. For a live regression, revert the release commit on a new branch, restore the last working app and indexes, preserve issued IDs and files for players with saved progress, rerun the checks and verify the restored date and archive on the real origin. Never renumber or reuse an issued ID.

The private game needs no credentials, paid API or inference service. Avoid the legacy generation CLI when testing offline. Its model path is separate and can incur charges if configured.
