// Render evidence for editorial use. Only the much smaller player records go to the app.
import { pathToFileURL } from 'node:url';
import { json } from './grid.mjs';
import { bank, vocab } from './bank.mjs';
import { history } from './release.mjs';

export function ledger({
  entries = bank(),
  evidence = json('lifecycle.json'),
  signoffs = json('signoffs.json'),
  calendar = history(json('../../app/puzzles/daily.json').days),
} = {}) {
  const reviews = json('review.json'),
    first = json('solves.json'),
    second = json('crossings.json');
  return entries.map((c) => {
    const key = 'desk-2.0-' + c.id;
    const batch = evidence.batches.find((b) => c.id >= b.firstId && c.id <= b.lastId);
    const matches = (e) =>
      e.reviewId === key &&
      e.answer === c.answer &&
      e.clue === c.clue &&
      e.device === c.device &&
      JSON.stringify(e.guide) === JSON.stringify(c.guide);
    const dates = calendar
      .filter(matches)
      .map((e) => e.day)
      .sort();
    const approved = Object.values(signoffs).some(
      (s) =>
        s.status === 'approved' &&
        s.approvedBy?.trim() &&
        s.snapshot?.tier === c.tier &&
        s.snapshot.entries?.some(matches),
    );
    const live = dates.filter((day) => evidence.published[key]?.[day]?.trim());
    // A date on the calendar alone cannot establish that a release went live.
    const pending = c.issues.includes('missing review');
    const reason = evidence.retired[key];
    const status = reason
      ? 'retired'
      : pending
        ? 'awaiting review'
        : c.issues.length
          ? 'rejected'
          : live.length
            ? 'published'
            : dates.length
              ? 'scheduled'
              : approved
                ? 'approved'
                : 'shortlisted';
    const editorial = pending ? null : reviews[c.answer];
    const pos =
      c.definition === c.surface
        ? 'whole'
        : c.surface.toLowerCase().startsWith(c.definition.toLowerCase())
          ? 'start'
          : 'end';
    return {
      id: key,
      language: 'en-GB',
      tier: c.tier,
      answer: c.answer,
      clue: c.clue,
      enumeration: '(' + c.answer.length + ')',
      primaryMechanism: c.device,
      definition: c.definition,
      definitionPosition: pos,
      indicator: c.indicator,
      material: c.material,
      guide: c.guide,
      familiarity: vocab[c.answer.toLowerCase()],
      difficulty: c.difficulty,
      editorialScore: c.rating,
      editorial,
      verification: c.mechanical,
      blindSolve: pending ? null : first.find((r) => r.id === c.id),
      crossingSolve: pending ? null : (second.find((r) => r.id === c.id) ?? null),
      reviewStatus: status,
      reasons: reason ? [...c.issues, reason] : c.issues,
      generationVersion: batch?.version,
      provenance: batch?.provenance,
      createdAt: batch?.createdAt,
      scheduled: dates,
      lastUsed: live.at(-1) ?? null,
      usageCount: live.length,
    };
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(ledger(), null, 2));
