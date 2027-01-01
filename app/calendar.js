// The same published UK dates drive today's grid and the entire player menu.
// An older cached calendar can contain retired puzzle IDs and difficulty tiers.
function dailyChoice(days, today) {
  const dates = Object.keys(days).filter(day =>
    /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= '2027-01-01' && day <= today &&
    days[day]?.standard === 'q2-standard-' + day
  ).sort();
  const key = dates.at(-1);
  return key ? { key, id: days[key].standard, stale: key !== today,
    puzzles: dates.map(day => days[day].standard) } : null;
}
if (typeof module !== 'undefined') module.exports = { dailyChoice };
