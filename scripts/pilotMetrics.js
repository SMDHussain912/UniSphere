// Aggregate only. Count one completed path per learner over the last seven days.
const mongoose = require('mongoose');
const { mongoUrl } = require('../config/env');
const { catalog } = require('../utils/challengeCatalog');
const State = require('../models/LearningState');
const Progress = require('../models/CourseProgress');
const Attempt = require('../models/ChallengeAttempt');
const Submission = require('../models/ProjectSubmission');
const Project = require('../models/Project');

async function report() {
  await mongoose.connect(mongoUrl, { autoCreate: false, autoIndex: false });
  const end = new Date();
  const start = new Date(end.getTime() - 7 * 86400000);
  const range = { $gte: start, $lt: end };
  const eligible = new Set((await State.distinct('userId', {
    visited: range, key: /^(learn\/javascript-fundamentals\/|challenges\/)/,
  })).map(String));
  const learned = new Set(), practiced = new Set(), built = new Set();
  for (const task of catalog) {
    const field = 'lessonDates.' + task.lesson;
    const records = await Progress.find({ courseSlug: 'javascript-fundamentals', [field]: range })
      .select('userId ' + field).lean();
    const lessons = new Map(records.map(r => [String(r.userId), r.lessonDates[task.lesson]]));
    lessons.forEach((_, id) => { eligible.add(id); learned.add(id); });
    const passes = new Map();
    for await (const a of Attempt.find({ slug: task.slug, passed: true, createdAt: range }).select('userId createdAt').sort('createdAt')) {
      const id = String(a.userId);
      eligible.add(id);
      if (lessons.has(id) && a.createdAt >= lessons.get(id) && !passes.has(id)) {
        practiced.add(id);
        passes.set(id, a.createdAt);
      }
    }
    const project = await Project.findOne({ slug: task.project }).select('_id');
    if (!project) continue;
    for await (const revision of Submission.find({ projectId: project._id, submittedAt: range }).select('userId submittedAt')) {
      const id = String(revision.userId);
      eligible.add(id);
      if (passes.has(id) && revision.submittedAt >= passes.get(id)) built.add(id);
    }
  }
  console.log(JSON.stringify({ start, end, eligible: eligible.size, linkedLesson: learned.size,
    followedByPass: practiced.size, followedBySubmission: built.size }, null, 2));
}

report().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
