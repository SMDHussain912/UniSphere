const router = require('express').Router();
const { authenticate } = require('../middlewares/authMiddleware');
const asyncHandler = require('../middlewares/asyncHandler');
const { success } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');
const { getCourses } = require('../utils/courseLoader');
const { catalog, describe } = require('../utils/challengeCatalog');
const State = require('../models/LearningState');
const Progress = require('../models/CourseProgress');
const Attempt = require('../models/ChallengeAttempt');
const Submission = require('../models/ProjectSubmission');

router.use(authenticate, (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

function activities() {
  const entries = new Map();
  for (const course of getCourses()) {
    for (const module of course.modules) {
      for (const lesson of module.lessons) {
        const path = 'learn/' + course.slug + '/' + lesson.id;
        entries.set(path, { path, title: lesson.title, course: course.slug, id: lesson.id, minutes: lesson.durationMinutes });
      }
    }
  }
  for (const { slug, title, version, minutes } of catalog) {
    const path = 'challenges/' + slug;
    entries.set(path + '/' + version, { path, title, slug, minutes });
  }
  return entries;
}

router.get('/', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const [records, progress, solved, attempts, work, requests, submissionCount] = await Promise.all([
    State.find({ userId }).select('key visited').sort('-visited').lean(),
    Progress.find({ userId }).sort('-updatedAt').lean(),
    Attempt.distinct('slug', { userId, passed: true }),
    Attempt.find({ userId }).sort('-createdAt').limit(5).select('slug matched total passed feedback createdAt'),
    Submission.find({ userId }).select('projectId submittedAt score maxScore reviews status reviewedAt').populate('projectId','title slug').sort('-submittedAt').limit(30),
    Submission.find({ invited: userId, 'reviews.reviewerId': { $ne: userId } }).select('projectId submittedAt').populate('projectId','title slug').sort('-updatedAt').limit(20),
    Submission.countDocuments({ userId }),
  ]);
  const goal = await State.findOne({ userId, key: 'goal' });
  const entries = activities();
  const pending = item => item && (item.slug ? !solved.includes(item.slug) :
    !progress.some(p => p.courseSlug === item.course && p.completedLessons.includes(item.id)));
  const last = records.map(r => entries.get(r.key)).find(pending);
  const courses = getCourses().map(c => {
    const record = progress.find(p => p.courseSlug === c.slug);
    const next = [...entries.values()].find(i => i.course === c.slug && pending(i));
    return { slug: c.slug, title: c.title, count: c.lessonCount, done: record?.completedLessons.length || 0, next };
  });
  const focus = courses.find(c => c.slug === goal?.value && c.next) ||
    courses.find(c => c.next && c.done) || courses.find(c => c.next);
  const resume = last || focus?.next;
  const challenges = catalog.map(describe);
  const practice = challenges.find(t => !solved.includes(t.slug) && t.slug !== resume?.slug &&
    progress.some(p => p.courseSlug === 'javascript-fundamentals' && p.completedLessons.includes(t.lesson)));
  const build = challenges.find(t => solved.includes(t.slug) && !work.some(s => s.projectId?.slug === t.project));
  return success(res, { data: {
    courses, goal: goal?.value, resume, started: !!last || !!progress.length || !!solved.length,
    practice, build, solved, attempts, challenges, work, requests, submissionCount,
  } });
}));

router.put('/goal', asyncHandler(async (req, res) => {
  const value = req.body?.slug;
  if (!getCourses().some(c => c.slug === value)) throw new AppError('Choose a published course.', 400);
  await State.updateOne({ userId: req.user.id, key: 'goal' }, { $set: { value } }, { upsert: true });
  return success(res, { data: { goal: value } });
}));

router.use('/activity', (req, res, next) => {
  if (req.body?.userId !== req.user.id) return next(new AppError('Account changed. Reload to continue.', 403));
  if (!activities().has(req.body?.key)) return next(new AppError('Activity unavailable.', 404));
  req.activity = { userId: req.user.id, key: req.body.key };
  next();
});
router.post('/activity', asyncHandler(async (req, res) => {
  const item = await State.findOneAndUpdate(req.activity, { $set: { visited: new Date() } },
    { upsert: true, returnDocument: 'after' });
  return success(res, { data: { value: item.value, revision: item.revision } });
}));
router.put('/activity', asyncHandler(async (req, res) => {
  const { value, revision, key } = req.body;
  const limit = key.startsWith('learn/') ? 4000 : 40000;
  if (typeof value !== 'string' || value.length > limit || !Number.isSafeInteger(revision) || revision < 0) {
    throw new AppError('Invalid draft or revision.', 400);
  }
  const item = await State.findOneAndUpdate({ ...req.activity, revision },
    { $set: { value, visited: new Date() }, $inc: { revision: 1 } }, { returnDocument: 'after' });
  if (!item) throw new AppError('Changed on another device. Copy your edits before reloading.', 409);
  return success(res, { data: { revision: item.revision } });
}));

module.exports = router;
