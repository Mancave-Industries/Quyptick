# QUYPTICK daily release

The legacy files inside app/puzzles are the immutable baseline of 47 games. Production is the GitHub Pages **artifact**, never a direct upload of app. The launch compiler verifies the original signed batch, then the approved reserve under cryptic-setter/v2/reserve. All approved dated grids are preloaded into the public artifact. The UK date selects today's puzzle and all preceding reviewed puzzles; future dates are excluded from the player menu, not hidden from direct file requests. The legacy baseline and editorial review tools are never published. The receipt is a build-time snapshot; compute current coverage from the live calendar and the current UK date.

## Check a release locally with Node 24

From the repository root, use a fresh directory outside app for each build.

```sh
node --test cryptic-setter/v2/*.checks.mjs
node cryptic-setter/v2/launch.mjs
node cryptic-setter/v2/launch.mjs export "$(TZ=Europe/London date +%F)" dist
cat dist/release.json
```

The deploy workflow runs on qualifying main pushes and manual dispatch, not at midnight. The app selects the correct grid at UK midnight (GMT or BST), even with no new deployment, and keeps previous reviewed puzzles available in the archive. A deliberately opened archive puzzle is not interrupted. If today's date is uncovered or a sign-off fails, preserve the previous good deployment and notify the owner. The release warning threshold is 30 approved future days excluding today.

## Replenishment

The existing Inventor CIO task owns the hopper. Keep a minimum of 30 approved, deployed future days excluding today; target 42. Check coverage daily using the live calendar, and replenish to 42 with a weekly batch (usually seven accepted grids). If below 30, prioritise recovery immediately, creating only as many candidates as needed. Do not trade quality for quota. Avoid daily bulk generation after the target is met. Verify the current date and the contiguous published reserve independently of the build receipt. Check draft clues with mechanisms.mjs and grid.mjs, using fit, valid and mask. Separately send only IDs, clues and enumerations for independent solving, then the crossing masks. Keep drafts and rejected answers out of the signed reserve. The editor must compare the exact final wording, definitions, answers, guidance and matching blind evidence, and resolve or recheck edits before approval. Check wordplay with teach and manually test fairness. Use at least five different mechanisms per grid. A date must follow the last approved day with no gap.

Use the first reserve record as a schema example. Save one reviewed record per q2-standard-YYYY-MM-DD.json, with distinct solver and editor roles, six review records, mechanical proof from teach, material, reasoning and final crossing guess. Use digest(snapshot) from publish.mjs. Never create an approval from a checksum alone. Re-run the tests, build today and the last day in separate directories and atomically add only the approved records to main. Check the exact Actions result, release.json revision and through date, the live calendar and actual current, oldest and last preloaded grids. Never include a future date in the player's archive. Confirm published coverage from today's UK date, not the receipt's build date. Record the date, batch, exceptions and coverage privately. On failure verify permissions and prerequisites, repair or rerun, alert the owner immediately and record resolution. No automated marketing posts.

## Recovery

Re-run a transient failed Actions job on the current main. For a bad app release revert the affected changes in a new commit, retaining approved content and player storage keys. For a complete launch rollback revert the merge with main as first parent. Confirm the previous deployment and archive are available. The old version lacks the new daily schedule, so treat this as an emergency rollback and restore dated coverage promptly. Never force-push or rewrite an already played puzzle.
