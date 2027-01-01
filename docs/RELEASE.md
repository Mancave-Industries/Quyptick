# Quyptick 2.0 | Private playtest

**29 December 2026 · Ready for playtesting · Hold production**

[Play ten puzzles](https://quyptick-editorial-preview-mci-26.markymid.chatgpt.site) · [Draft pull request](https://github.com/Mancave-Industries/Quyptick/pull/1) · [Archive audit and ten trial edits](audit.md) · [Research and costs](research.md)

**The live game has run out of dated puzzles.** On 29 December the [live Daily screen](https://mancaveindustries.store/Quyptick/) displayed “catching up · 2026-10-17” and opened the clue containing “terces”. The repository schedule ends on the same date. That leaves 73 calendar dates without a new puzzle through 29 December. The draft labels a reused puzzle as archive practice and excludes that fallback from league updates. No production records or player data have been changed.

## Management dashboard

| Measure | Evidence |
|---|---|
| Published puzzles studied | 641 clues across 24 puzzles in seven series. A subset of 231 Quick clues was classified by mechanism. |
| Archive review | [282/282 entries](archive.csv) across all 42 Standard and five Hard puzzles. [434 stored records](bank.csv) also reviewed. The inventories overlap, giving 479 distinct clues. |
| Archive decisions | Keep 3 unchanged, refine 108, rewrite 155, replace 9, retire 7. These are recommendations. Zero archive entries overwritten. |
| Production candidates | 79 original drafts, 74 shortlisted by model review, five held. 60 selected and 14 reserves awaiting grid checks. **Zero approved for production.** |
| Playtest | Ten complete Standard puzzles, 14 different primary techniques, five or six per puzzle. 22 categories have setting instructions and structural tests. |
| Editorial scores | Mean 94.63/100, minimum 86, independent model assessment. Human calibration outstanding. |
| Letter checks | 44/44 mechanically checkable constructions passed. Nine double definitions, five sound clues and two cryptic definitions also need judgement. |
| Layout and teaching | All ten grids passed connectivity and crossing checks. 60/60 entries have matching lengths, four prompts, a fifth step for an unknown letter and an explanation. |
| Blind model trials | [79/79 without crossings](../cryptic-setter/v2/solves.json) and [60/60 with final crossings](../cryptic-setter/v2/crossings.json). No human results. |
| Local verification | TypeScript passed. 144 Vitest and 52 additional Node tests passed. A clean build matched all files in the deployed preview. |
| Costs | £0 new expenditure, no AI requests during play. The illustrative mixed-model batch budget is £58.68 per Standard year or £117.36 for both tiers at 60% yield, excluding labour and VAT. No subscription or API billing enabled. |
| Production coverage | 0 consecutive Standard days, 0 Hard. The target of 90 Standard and 30 Hard remains open. Test approvals existed only in memory. |
| Preview deployment | Private to the owner. Site source `44b55f589955e3a685e6540eed48bcc02911f999`. Verified deployment `appgdep_6b34180089bc8191a5205f495ac50f6f`. |

## What changed for a solver

| Standard | Archive | Playtest |
|---|---:|---:|
| Hidden words plus anagrams | 189/252 (75%) | 13/60 (21.7%) |
| Mean words per clue | 10.66 | 6.47 |
| Mean letters per answer | 7.88 | 5.17 |
| Grids with at least four mechanisms | 13/42 | 10/10 |
| Double definitions | 0 | 9 |

Try **“Joint below, dislocated (5)”**. The surface describes an injury. Dislocating the letters of BELOW gives ELBOW. Both readings have a reason to be there. In the playtest, open **Hint** for one step at a time, or **Why?** after solving. A reveal records assistance and still leaves the player to enter the word. Shared results report assistance and keep the bonus answer private. The fifth correct ordinary entry unlocks the bonus, which always has at least two crossings. The five shared incorrect guesses remain in place pending playtests.

The initial grid for “Tool returned to plunder” supplied a common O and did little to distinguish TOOL from LOOT. The replacement supplies the final T. A fresh solver received the revised pattern and selected LOOT. Retain both candidate answers when checking future grids.

## Release decisions in priority order

1. **Restore fresh dates without spoiling history.** Start from a future UTC day once the proposed puzzles pass review. Preserve every prior ID and result. The rehearsal schedules ten dates in a temporary calendar. The public calendar still has no new entries. Never backdate the trial set to fill 73 missed dates.
2. **Observe real players.** Test beginners and regular solvers separately. Give each a fresh grid without coaching, then let them choose hints. Record time, wrong attempts, first hint, any plausible alternative and whether the explanation makes sense. Ask which clue they would keep or cut. Separate assisted and unaided completions. Revisit the five-guess limit and the 3–7 minute Standard goal using those results. No participants were available in this session.
3. **Check devices and production integration.** Browser checks covered phone, tablet and desktop layouts at 390×844, 820×1180 and 1440×900, including on-screen input, reload and explanations. Physical iPhone and iPad Safari, screen readers, sound, native sharing and the host navigation still need an end-to-end pass. The standalone preview omits the external Gameshed navigation and uses its own practice archive. The product branch retains the host navigation.
4. **Grow the bank in reviewed batches.** The 90 + 30 target requires 720 selected entries plus reserves. No Hard playtest set has been cleared. Build a separate Hard pilot, test combined wordplay, UK accents and 8–15 minute timing, and repeat the blind checks before scaling. Do not count the 14 reserves as replacements until they fit a grid and survive crossing review.
5. **Calibrate judgement.** The small vocabulary list and pronunciation pairs are manually curated. Device signals are heuristics. Tests can prove letter operations, yet synonyms, sense separation, accents, original humour, unfair padding, semantic repetition and similarity to third-party work need an editor. The model score has a narrow range and is provisional. Keep the human verdict and rejection reason even when a draft scores highly.

## Why the setter changed

Grid-first selection constrains the answer before quality is known. Answer-first improves familiarity but can leave the writer stranded with weak material. Clue-first allows a good surface to emerge but may leave six incompatible words. The new compiler searches for a legal grid among shortlisted clues and can return no solution. The ten demo groups were chosen editorially, then placed by code. The automatic selector separately ranks candidates by score, recent mechanism mix and compatibility.

The legacy surface writer kept the original wordplay during retries. The original assembler could also read unapproved queue entries for several devices. **55 archive entries match the queue exactly.** That establishes overlap, not each clue’s historical approval state. The draft limits the legacy assembler to verified bank records without pending review and moves its output and the old scheduler’s proposals outside the public app.

[Operator instructions, release checks and rollback](OPERATIONS.md)
