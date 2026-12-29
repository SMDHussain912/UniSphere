const router = require('express').Router();
const { createHash } = require('node:crypto');
const { authenticate } = require('../middlewares/authMiddleware');
const { runCodeLimiter } = require('../middlewares/rateLimiters');
const { runCode } = require('../utils/labRunner');
const User = require('../models/User');
const Attempt = require('../models/ChallengeAttempt');
const { success } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middlewares/asyncHandler');

const { catalog, describe } = require('../utils/challengeCatalog');

router.get('/', (req, res) => success(res, { data: { challenges: catalog.map(describe) } }));
router.get('/mine', authenticate, asyncHandler(async (req, res) => {
  const solved = await Attempt.distinct('slug', { userId: req.user.id, passed: true });
  return success(res, { data: { solved } });
}));

router.param('slug', (req, res, next, slug) => {
  req.challenge = catalog.find(c => c.slug === slug);
  next(req.challenge ? undefined : new AppError('Challenge not found', 404));
});
router.get('/:slug', (req, res) => success(res, { data: { challenge: describe(req.challenge) } }));

router.post('/:slug/submit', authenticate, runCodeLimiter, asyncHandler(async (req, res) => {
  const { code, version } = req.body || {};
  const task = req.challenge;
  if (task.version !== version) throw new AppError('Challenge changed. Refresh before submitting.', 409);
  if (typeof code !== 'string' || !code.trim() || code.length > 40000) throw new AppError('Enter 1–40000 characters of JavaScript.', 400);
  const { slug, cases, signature, points } = task;
  const userId = req.user.id;
  const key = { userId, slug, version, digest: createHash('sha256').update(code).digest('hex') };
  let attempt = await Attempt.findOne(key);
  if (!attempt) {
    const inputs = JSON.stringify(cases.map(([args]) => args));
    const program = code + `\n;console.log(JSON.stringify(${inputs}.map(args => ${signature.split('(')[0]}(...args))))`;
    const result = await runCode({ language: 'javascript', code: program }, userId);
    if (result.exitCode === 124) throw new AppError('Time limit exceeded. Check your loops and retry.', 408);
    let actual;
    if (!result.exitCode && !result.error) {
      try { actual = JSON.parse(result.output.trim().split('\n').pop()); }
      catch { actual = null; }
    }
    const valid = Array.isArray(actual) && actual.length === cases.length;
    const matched = valid ? cases.filter(([, expected], i) => actual[i] === expected).length : 0;
    const passed = matched === cases.length;
    const feedback = passed ? 'All checks passed.' : !valid ? 'Run the example to check for errors.' :
      actual[0] !== cases[0][1] ? 'Check the return value for the example.' : 'The example passed. Check boundary cases.';
    attempt = await Attempt.findOneAndUpdate(key, {
      $setOnInsert: { matched, total: cases.length, passed, feedback },
    }, { upsert: true, returnDocument: 'after' });
  }
  let awarded = 0;
  if (attempt.passed) {
    const badge = 'challenge-' + slug;
    const update = await User.updateOne({ _id: userId, badges: { $ne: badge } }, {
      $addToSet: { badges: badge }, $inc: { learningPoints: points },
    });
    if (update.modifiedCount) awarded = points;
  }
  const { passed, matched, total, feedback } = attempt;
  return success(res, { data: { attemptId: attempt.id, passed, matched, total, feedback, awarded } });
}));

module.exports = router;
