# What went wrong with the archive

**Review date 29 December 2026 · [Source revision e88857e](https://github.com/Mancave-Industries/Quyptick/tree/e88857e41f25e2e08b9b704f36143e91fc02ec1c/app/puzzles) · [All 282 individual decisions](archive.csv)**

The strongest change would be to let the editor reject the *construction*. Rewriting the sentence around GASTREA or TERCES still leaves a solver trying to recognise an obscure word. A common answer like TREASURE has two everyday meanings and needs neither trick.

## Scope and disposition

I read each clue and answer in the 47 JSON puzzles listed in the archive, including all bonuses. This is a model-assisted editorial assessment against the proposed British beginner standard, with allowance for a wider vocabulary on Hard. It is neither a player trial nor an independent blind solve. All decisions concern future reuse. The original files, puzzle IDs and progress records stay intact.

| Decision | Standard | Hard | Total | What the decision means |
|---|---:|---:|---:|---|
| KEEP | 2 | 1 | 3 | Good candidate for unchanged wording after normal release checks |
| REFINE | 93 | 15 | 108 | Keep the central trick and improve wording, definition or indicator |
| REWRITE | 143 | 12 | 155 | Keep the answer and find a new way to clue it |
| REPLACE | 9 | 0 | 9 | Change the grid entry, for example to restore British spelling |
| RETIRE | 5 | 2 | 7 | Remove this exact construction from future circulation |
| **Total** | **252** | **30** | **282** | **100% of the archive** |

No changes to live puzzles are implied. Three unchanged candidates are PRECISE, LATITUDE and STATEMENTS. Their material is accessible, the letters account for the answer and the surface helps the misdirection. RETIRE includes invalid letter instructions, direct spoilers and one unsuitable bonus. This decision does not permanently ban a word.

## Distribution

| Primary mechanism as stored | Standard | Hard |
|---|---:|---:|
| Hidden | 114 (45.2%) | 5 (16.7%) |
| Anagram | 75 (29.8%) | 15 (50.0%) |
| Charade | 39 (15.5%) | 3 (10.0%) |
| Container | 16 (6.3%) | 0 |
| Alternate letters | 6 (2.4%) | 0 |
| Reversal | 2 (0.8%) | 2 (6.7%) |
| Double definition | 0 | 5 (16.7%) |

- The preliminary 75% is exact for Standard. **Twelve** puzzles use exactly two mechanisms. Two more, 025 and 030, are entirely hidden words. Only 13 of 42 reach four mechanisms. Just eight have exactly one hidden entry, two have none and the remaining 32 exceed the proposed cap.
- There are 282 distinct answer strings, yet inflections recur. THUMBNAIL in 029 returns as THUMBNAILS in 065. The bonus repeats the wider pattern, with 16 hidden entries and 11 anagrams across 42 Standard grids.
- Standard answers average 7.88 letters. Of 252 entries, 100 are eight letters and none are shorter than six. Standard clues average 10.66 words, with a median of 11. Only 120 meet the 4–10 word target and 24 exceed 14. Hard averages 8.87 words and 7.87 letters. These counts treat hyphenated words and contractions as one token and omit enumeration.
- Every printed length matches. No crossing disagreements were found. Every hidden string occurs after removing spaces and punctuation. These successes conceal severe editorial failures. In puzzle 014 the answer STATIONS even appears in full.
- STRAIN in 028 and CLOSES in 035 say “evenly”. Even positions yield AUNLA and ALUNS. Both answers need **odd** positions. The right answer being available somewhere in the material does not validate the indicated operation.
- The Hard clue for SENATORS in h-004 offers ASSENTORS, which has an extra S. In 043 the clue tells LI to surround REGION, but only RE(LI)GION yields RELIGION. The stored mechanisms alone cannot certify direction or precision.

## Stored bank and queue

[The second ledger](bank.csv) covers 434 unique record IDs from the legacy setter’s `clues.json` and `review-queue.json`. I joined records by the exact answer and displayed wording, including punctuation. Existing editorial decisions carry across exact matches. I read and classified the other 197 clues separately. The two inventories overlap.

| Inventory | Records | Match archive | KEEP | REFINE | REWRITE | REPLACE | RETIRE |
|---|---:|---:|---:|---:|---:|---:|---:|
| Stored bank | 318 | 182 | 3 | 131 | 163 | 15 | 6 |
| Review queue | 116 | 55 | 1 | 54 | 52 | 2 | 7 |
| Additional unique clues outside archive | 197 | 0 | 1 | 89 | 89 | 10 | 8 |
| **Combined distinct clues, including archive** | **479** | **282** | **4** | **197** | **244** | **19** | **15** |

The 479 distinct clues cover 436 distinct answer strings. The stored bank already contains 22 homophone records, yet none appears in the archive. This is evidence of a gap between stored variety and playable variety. FAVOUR, for example, cues two senses of the same spelling and needs no spoken operation. A more productive pairing is LESSON and LESSEN.

**55 playable Standard clues match the review queue**, including 18 anagrams, 16 charades, 14 hidden words and seven containers. A further 45 archived clues match neither file. These numbers establish the overlap at the captured revision. They cannot establish the status of a record on its original release date. Store the reviewed version ID with each scheduled entry and make a queue-only record ineligible. Even the queue’s promising CIRCLE should follow normal approval checks.

## Why this happened

1. In [the legacy CLI](../cryptic-setter/src/cli.ts) the automatic shortlist has just six techniques. It excludes initials and deletions after poor results on long answers. The automatic selection counter starts charades and containers at two while other devices start at zero. It increments the attempt before generation, so failed attempts count towards balancing. This rewards the easiest available constructions on short runs. The Hard archive goes beyond the shortlist, so more than one generation path may have contributed.
2. [The generation loop](../cryptic-setter/src/pipeline/generateClue.ts) picks a construction and a definition before calling the surface writer. The retry loop keeps the original material fixed. Fluency judging exists, but the writer can only do so much when the input is “latex pensivenesses”. An unconfirmed definition can be referred for review. The public JSON lacks the historical approvals needed to establish whether every published entry passed those checks.
3. [The existing bank](../cryptic-setter/src/bank/clueBank.ts) and checks are useful starting points. Archive files retain the clue, answer and device but lack the full parse. Enforce checks against the actual player text and retain a versioned explanation for every new entry. Compare complete alternatives before fixing the grid. Make the compiler retry if it can only fill a slot with a poor clue.
4. The [original schedule](https://github.com/Mancave-Industries/Quyptick/blob/e88857e41f25e2e08b9b704f36143e91fc02ec1c/app/puzzles/daily.json) covers 47 dates, 1 September through 17 October 2026. Five dates contain only Hard. There are **73 subsequent calendar dates** through 29 December without a scheduled puzzle. The original daily loader reuses the latest past date. A separate browser check on 29 December confirmed that the live game displayed “catching up · 2026-10-17”. No traffic or engagement data was available.

## Trial edits on the same answers

These are 10 editorial drafts, outside the production bank and the counts of approved puzzles. Each can be tested without altering a grid.

| Existing issue | Proposed clue | Check |
|---|---|---|
| 067 SECRET reverses unfamiliar “terces” | Confidential information held by those Cretan officials (6) | tho**SE CRET**an. “Held by” signals concealment. |
| 067 TREASURE uses a gastrea and museum story | Cherish a pirate’s loot (8) | Two senses, a verb and a noun. |
| 009 TRIANGLE uses “campestrian glen art” | Altering arrangement for a percussion instrument (8) | Rearrange ALTERING. Both readings concern music. |
| 067 HARDWARE prints both parts and suggests a sound clue | Tough pottery or computer equipment? (8) | HARD for tough and WARE for pottery. |
| 067 DIRECTIONS adds judges and an extra apparent indicator | Instructions from misplaced discretion (10) | Rearrange DISCRETION. |
| 053 POINTER uses two indicators | Hunting dog’s protein shake (7) | Shake PROTEIN. The possessive reads as “dog is”. |
| 035 SURGEONS puts town between the container and its contents | Sons harbouring desire to become doctors (8) | S(URGE)ONS. |
| 048 ASSIGN prints AS and SIGN | Allocate a second autograph (6) | A + S for second + SIGN as a verb. |
| 057 TRANSMIT uses 20 words for a sports result | Broadcast part of “Jones outran Smith” (8) | ou**TRAN SMIT**h. |
| h-004 SENATORS has one surplus S | No Tasers distributed to legislators (8) | Rearrange NO TASERS, using each letter once. |
