const { existsSync } = require('node:fs');
const path = require('node:path');
const { calculateMatch } = require('../controllers/matchController');
const { rankCandidates, nativeRank } = require('../utils/rankCandidates');

const requirements = Array.from({ length: 8 }, (_, index) => ({
  skillKey: String(index), importance: index % 4 + 1, minimumLevel: 20 + index * 10,
}));
const rows = Array.from({ length: 180 }, (_, i) => [String(i),
  requirements.slice(i % 5).map(({ skillKey }, j) => ({ skillKey, level: (i * j + 12) % 100 })),
]);
const expected = rows.map(([userId, skills]) => {
  const { percentage, gaps } = calculateMatch(skills, requirements);
  return { userId, matchPercentage: percentage, gapCount: gaps.length };
}).sort((a, b) => b.matchPercentage - a.matchPercentage).slice(0, 50);

test('bulk rankings preserve weighted scores, gap counts, ties and the top 50 cutoff', async () => {
  expect(await rankCandidates(new Map(rows), requirements, calculateMatch)).toEqual(expected);
  if (existsSync(path.join(__dirname, '../native/rank'))) {
    expect(await nativeRank(rows, requirements)).toEqual(expected);
  }
});
