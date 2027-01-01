# QUYPTICK daily release

The legacy files inside app/puzzles are the immutable baseline of 47 games. Production is the GitHub Pages **artifact**, never a direct upload of app. The launch compiler verifies the original signed batch, then the approved reserve under cryptic-setter/v2/reserve. A UK calendar date selects the inclusive cutoff. A fresh export contains exactly the archive through that day, the normal app, icons and a release receipt. Future files and editorial review tools are excluded. This is a public source repository. A determined reader of the source can see the approved designs.

## Check a release locally with Node 24

From the repository root, use a fresh directory outside app for each build.

```sh
node --test cryptic-setter/v2/*.checks.mjs
node cryptic-setter/v2/launch.mjs
node cryptic-setter/v2/launch.mjs export "$(TZ=Europe/London date +%F)" dist
cat dist/release.json
```

The deploy workflow runs on qualifying main pushes, manual dispatch and at 23:04, 23:34, 00:04 and 00:34 UTC. The UK date is computed at execution, covering GMT and BST. The game checks again after midnight while open. Until the first successful upload it labels the previous grid as catching up. Do not mark a future day as published in advance. If the date is uncovered or a sign-off fails, the previous good deployment remains online. If fewer than fourteen future days remain, publication proceeds and verification fails to alert the owner. Never include a future date in the Pages archive.

## Replenishment

The Inventor's hourly CIO task owns the daily batch. Generate ten original grids per UK day. Check draft clues with mechanisms.mjs and grid.mjs, using fit, valid and mask. Separately send only IDs, clues and enumerations for independent solving, then the crossing masks. Keep drafts and rejected answers out of the signed reserve. The editor must compare the exact final wording, definitions, answers, guidance and matching blind evidence, and resolve or recheck edits before approval. Check wordplay with teach and manually test fairness. Use at least five different mechanisms per grid. A date must follow the last approved day with no gap.

Use the first reserve record as a schema example. Save one reviewed record per q2-standard-YYYY-MM-DD.json, with distinct solver and editor roles, six review records, mechanical proof from teach, material, reasoning and final crossing guess. Use digest(snapshot) from publish.mjs. Never create an approval from a checksum alone. Re-run the tests, build today and the last day in separate directories and atomically add only the approved records to main. Check the exact Actions result and release.json for the public commit, puzzle ID and forward days. Record the date, batch, exceptions and coverage privately. On failure verify permissions and prerequisites, repair or rerun, alert the owner immediately and record resolution. No automated marketing posts.

## Recovery

Re-run a transient failed Actions job on the current main. For a bad app release revert the affected changes in a new commit, retaining approved content and player storage keys. For a complete launch rollback revert the merge with main as first parent. Confirm the previous deployment and archive are available. The old version lacks the new daily schedule, so treat this as an emergency rollback and restore dated coverage promptly. Never force-push or rewrite an already played puzzle.
