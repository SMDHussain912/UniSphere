const path = require('node:path');
const { execFile } = require('node:child_process');
const binary = path.join(__dirname, '..', 'native', 'rank');
let unavailable = false;

function nativeRank(rows, requirements) {
  const keys = new Map(requirements.map((r, i) => [r.skillKey, i]));
  return new Promise((resolve, reject) => {
    const child = execFile(binary, [], { timeout: 15000, maxBuffer: 65536 }, (err, stdout) => {
      if (err) return reject(err);
      const ranked = stdout.trim().split('\n').map(line => {
        const [index, matchPercentage, gapCount] = line.split(' ').map(Number);
        return { userId: rows[index]?.[0], matchPercentage, gapCount };
      });
      if (ranked.length !== Math.min(rows.length, 50) || ranked.some(row =>
        !row.userId || !Number.isInteger(row.matchPercentage) || !Number.isInteger(row.gapCount))) {
        return reject(new Error('Invalid ranking result'));
      }
      resolve(ranked);
    });
    child.stdin.on('error', () => {}); // execFile reports launch and exit errors
    child.stdin.write(requirements.map(r => r.minimumLevel + ':' + (r.importance || 1)).join(' ') + '\n');
    let index = 0;
    function writeBatch() {
      while (index < rows.length) {
        const skills = rows[index++][1];
        const row = skills.filter(s => keys.has(s.skillKey)).map(s => keys.get(s.skillKey) + ':' + s.level);
        if (!child.stdin.write(row.join(' ') + '\n')) return child.stdin.once('drain', writeBatch);
      }
      child.stdin.end();
    }
    writeBatch();
  });
}

async function rankCandidates(userMap, requirements, calculateMatch) {
  const rows = [...userMap];
  if (!unavailable && rows.length * requirements.length >= 200000) {
    try { return await nativeRank(rows, requirements); }
    catch (error) {
      if (error.code === 'ENOENT') unavailable = true;
      console.warn('Using JavaScript ranking fallback:', error.code || error.message);
    }
  }
  return rows.map(([userId, skills]) => {
    const match = calculateMatch(skills, requirements);
    return { userId, matchPercentage: match.percentage, gapCount: match.gaps.length };
  }).sort((a, b) => b.matchPercentage - a.matchPercentage).slice(0, 50);
}
module.exports = { rankCandidates, nativeRank };
