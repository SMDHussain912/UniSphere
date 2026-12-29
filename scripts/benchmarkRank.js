// Includes Rust startup, input serialization, and output parsing. Run on the target host.
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { nativeRank } = require('../utils/rankCandidates');
const { calculateMatch } = require('../controllers/matchController');

async function measure(count, width) {
  const requirements = Array.from({ length: width }, (_, n) => ({
    skillKey: String(n), minimumLevel: 20 + n % 8 * 10, importance: n % 4 + 1,
  }));
  const rows = Array.from({ length: count }, (_, i) => [String(i),
    requirements.slice(i % 5).map(({ skillKey }, j) => ({ skillKey, level: (i * (j + 1) + 12) % 100 })),
  ]);
  const javascript = () => rows.map(([userId, skills]) => {
    const { percentage, gaps } = calculateMatch(skills, requirements);
    return { userId, matchPercentage: percentage, gapCount: gaps.length };
  }).sort((a, b) => b.matchPercentage - a.matchPercentage).slice(0, 50);
  const times = [[], []];
  for (let i = 0; i < 6; i++) {
    const start = performance.now();
    const expected = javascript();
    const middle = performance.now();
    const result = await nativeRank(rows, requirements);
    const end = performance.now();
    assert.deepEqual(result, expected);
    if (i) {
      times[0].push(middle - start);
      times[1].push(end - middle);
    }
  }
  const [jsMs, rustMs] = times.map(t => Number(t.sort((a, b) => a - b)[2].toFixed(2)));
  return { count, width, jsMs, rustMs, nodePeakMiB: Math.round(process.resourceUsage().maxRSS / 1024) };
}
(async () => {
  const results = [];
  for (const [count, width] of [[100, 8], [1000, 8], [5000, 32], [5000, 80]]) results.push(await measure(count, width));
  console.table(results);
})().catch(e => { console.error(e); process.exitCode = 1; });
