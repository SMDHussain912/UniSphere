const Project = require('../models/Project');
const ProjectSubmission = require('../models/ProjectSubmission');
const UserSkill = require('../models/UserSkill');
const runner = require('../utils/labRunner');
const User = require('../models/User');
const practice = require('../utils/projectPractice');
const { awardXp, awardXpBySkill, checkAchievements } = require('./gamificationController');
const AppError = require('../utils/AppError');
const { success } = require('../utils/apiResponse');
const asyncHandler = require('../middlewares/asyncHandler');

const getMySubmissions = asyncHandler(async (req, res) => {
  const submissions = await ProjectSubmission.find({ userId: req.user.id })
    .populate('projectId', 'title slug difficulty totalPoints')
    .sort({ submittedAt: -1 });
  return success(res, { data: submissions, message: 'Submissions retrieved successfully.' });
});

const getSubmission = asyncHandler(async (req, res, next) => {
  const submission = await ProjectSubmission.findById(req.params.id)
    .populate('projectId', 'title slug difficulty totalPoints testCriteria')
    .populate('reviews.reviewerId', 'fullname');
  if (!submission) {
    return next(new AppError('Submission not found', 404));
  }
  if (submission.userId.toString() !== req.user.id) {
    return next(new AppError('You do not have permission to view this submission', 403));
  }
  return success(res, { data: submission, message: 'Submission retrieved successfully.' });
});

const submitProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    return next(new AppError('Project not found', 404));
  }
  const { repoUrl, demoUrl, code, explanation = '', excerpt = '' } = req.body;
  if (!project.isPublished) throw new AppError('Project unavailable.', 404);
  if (typeof explanation !== 'string' || explanation.length > 1000 || typeof excerpt !== 'string' ||
      excerpt.length > 4000 || (excerpt && !code?.includes(excerpt))) {
    throw new AppError('Use a short explanation and an exact excerpt from the submitted code.', 400);
  }
  const submission = await ProjectSubmission.create({
    userId: req.user.id,
    projectId: project._id,
    explanation, excerpt, rubricVersion: practice(project.slug, '') ? 2 : 1,
    repoUrl: repoUrl || '',
    demoUrl: demoUrl || '',
    code: code || '',
    status: 'submitted',
    maxScore: project.totalPoints,
  });
  return success(res, {
    data: submission,
    message: 'Project submitted successfully.',
    status: 201,
  });
});

const runTests = asyncHandler(async (req, res, next) => {
  const submission = await ProjectSubmission.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });
  if (!submission) {
    return next(new AppError('Submission not found', 404));
  }
  if (submission.status !== 'submitted') {
    return next(new AppError('This submission has already been tested. Submit a new solution to try again.', 409));
  }
  const project = await Project.findById(submission.projectId);
  if (!project) {
    return next(new AppError('Project not found', 404));
  }
  const rubric = practice(project.slug, submission.code);
  const result = submission.code && project.testCriteria.some(test => test.command)
    ? await runner.runCode({ language: 'javascript', code: rubric?.code || submission.code }, req.user.id)
    : null;
  const results = [];
  let totalScore = 0;
  for (const [index, criteria] of project.testCriteria.entries()) {
    const output = result && criteria.command ? [result.output, result.error].filter(Boolean).join('\n') : '';
    const passed = Boolean(result?.exitCode === 0 && criteria.command && (rubric ? rubric.check(output, index) : criteria.expectedOutput
      ? output.includes(criteria.expectedOutput)
      : output.length > 0 && !output.toLowerCase().includes('error')));
    const points = passed ? criteria.points || 0 : 0;
    results.push({ name: criteria.name, passed, output, points });
    totalScore += points;
  }
  submission.testResults = results;
  submission.score = totalScore;
  submission.status = result?.exitCode === 0 && project.totalPoints > 0 && totalScore >= project.totalPoints * (rubric ? 1 : 0.6) ? 'passed' : 'failed';
  submission.rubricVersion = rubric ? 2 : 1;
  submission.testedAt = new Date();
  const updated = await ProjectSubmission.updateOne(
    { _id: submission._id, status: 'submitted' },
    { rubricVersion: submission.rubricVersion, testResults: results, score: totalScore, status: submission.status, testedAt: submission.testedAt }
  );
  if (!updated.modifiedCount) return next(new AppError('This submission has already been tested.', 409));
  const badge = 'project-' + project.id;
  const award = submission.status === 'passed' && await User.updateOne(
    { _id: req.user.id, badges: { $ne: badge } },
    { $addToSet: { badges: badge }, $inc: { learningPoints: totalScore } });
  if (award?.modifiedCount) {
    for (const skillKey of project.skillKeys) {
      let userSkill = await UserSkill.findOne({ userId: req.user.id, skillKey });
      if (!userSkill) {
        userSkill = await UserSkill.create({ userId: req.user.id, skillKey, evidence: [] });
      }
      userSkill.evidence.push({
        type: 'project',
        title: `Completed project: ${project.title}`,
        description: `Scored ${totalScore}/${project.totalPoints} on automated tests`,
        score: Math.round((totalScore / project.totalPoints) * 100),
        count: 1,
        earnedPoints: totalScore,
      });
      const evidence = userSkill.evidence;
      const total = evidence.reduce((sum, e) => {
        let contribution = (e.type === 'course_completed' ? 25 : e.type === 'project' ? 20 : 5) * (e.count || 1);
        if (e.score !== null) contribution = contribution * (e.score / 100);
        return sum + contribution;
      }, 0);
      userSkill.level = Math.min(100, Math.round(total));
      const types = new Set(evidence.map((e) => e.type));
      const hasProject = evidence.some((e) => e.type === 'project');
      userSkill.verified = evidence.length >= 3 && types.size >= 2 && hasProject;
      if (userSkill.verified && !userSkill.verifiedAt) userSkill.verifiedAt = new Date();
      await userSkill.save();
    }
    await awardXp(req.user.id, 100, `project: ${project.slug}`);
    for (const skillKey of project.skillKeys) {
      await awardXpBySkill(req.user.id, skillKey, 100);
    }
    await checkAchievements(req.user.id);
  }
  return success(res, {
    data: { submission, passed: submission.status === 'passed', score: totalScore, maxScore: project.totalPoints },
    message: submission.status === 'passed' ? 'Congratulations! All tests passed.' : 'Some tests failed. Review and resubmit.',
  });
});

const getProjectSubmissions = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const query = { projectId: req.params.id, shareId: { $exists: true } };
  if (status) query.status = status;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [submissions, total] = await Promise.all([
    ProjectSubmission.find(query)
      // Public listing: never expose private source code, repo/demo URLs, test
      // output, or reviews to other users.
      .select('projectId userId score maxScore status submittedAt')
      .populate('userId', 'fullname')
      .sort({ score: -1, submittedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    ProjectSubmission.countDocuments(query),
  ]);
  return success(res, {
    data: { submissions, pagination: { currentPage: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)), totalItems: total, itemsPerPage: parseInt(limit) } },
    message: 'Project submissions retrieved successfully.',
  });
});

module.exports = {
  getMySubmissions,
  getSubmission,
  submitProject,
  runTests,
  getProjectSubmissions,
};
