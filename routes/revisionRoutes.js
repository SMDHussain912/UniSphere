const router = require('express').Router();
const { randomUUID } = require('node:crypto');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const asyncHandler = require('../middlewares/asyncHandler');
const AppError = require('../utils/AppError');
const { success } = require('../utils/apiResponse');
const Submission = require('../models/ProjectSubmission');
const Safety = require('../models/ReviewSafety');
const User = require('../models/User');
const { projectIdValidator, reviewValidator } = require('../validators/projectValidator');
const validate = require('../middlewares/validateRequest');

function preview(s) {
  const { submittedAt, rubricVersion, explanation, excerpt, status, score, maxScore } = s;
  return { title: s.projectId?.title, submittedAt, rubricVersion, explanation, excerpt, status, score, maxScore,
    checks: s.testResults.map(({ name, passed }) => ({ name, passed })) };
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});
router.get('/shared/:token', asyncHandler(async (req, res) => {
  const revision = await Submission.findOne({ shareId: req.params.token }).populate('projectId', 'title');
  if (!revision) throw new AppError('This link has expired or was revoked.', 404);
  return success(res, { data: preview(revision) });
}));

router.get('/reports', authenticate, authorize('admin'), asyncHandler(async (req, res) =>
  success(res, { data: await Safety.find({ action: 'report' }).sort('-createdAt').limit(100) })));

router.use('/:id', authenticate, projectIdValidator, validate, asyncHandler(async (req, res, next) => {
  const s = await Submission.findById(req.params.id).populate('projectId', 'title');
  if (!s) throw new AppError('Revision unavailable.', 404);
  req.revision = s;
  req.isOwner = s.userId.equals(req.user.id);
  next();
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const s = req.revision;
  if (!req.isOwner && !s.invited?.equals(req.user.id)) throw new AppError('Invitation required.', 403);
  return success(res, { data: { ...preview(s), owner: req.isOwner } });
}));

router.post('/:id/access', asyncHandler(async (req, res) => {
  const s = req.revision;
  if (!req.isOwner) throw new AppError('Only the author can manage access.', 403);
  const { action, email } = req.body || {};
  const filter = { _id: s._id, userId: req.user.id };
  let update;
  if (action === 'invite') {
    if (typeof email !== 'string' || email.length > 254) throw new AppError('Enter a reviewer email.', 400);
    const peer = await User.findOne({ email: email.trim().toLowerCase(), active: { $ne: false } });
    if (!peer || peer.id === req.user.id || await Safety.exists({ action: 'block',
      $or: [{ actor: peer.id, peer: req.user.id }, { actor: req.user.id, peer: peer.id }] })) {
      throw new AppError('Cannot invite this reviewer.', 400);
    }
    if (!s.excerpt) throw new AppError('Submit a revision with an excerpt first.', 400);
    filter.invited = null;
    update = { invited: peer._id };
  } else if (action === 'revoke') update = { $unset: { invited: 1 } };
  else if (action === 'share' && s.status === 'passed') update = { shareId: randomUUID() };
  else if (action === 'unshare') update = { $unset: { shareId: 1 } };
  else if (action === 'read') update = { reviewedAt: new Date() };
  else throw new AppError('This action is unavailable.', 400);
  const result = await Submission.findOneAndUpdate(filter, update, { returnDocument: 'after' });
  if (!result) throw new AppError('Revoke the existing invitation first.', 409);
  return success(res, { data: result });
}));

router.post('/:id/review', reviewValidator, validate, asyncHandler(async (req, res) => {
  if (req.isOwner) throw new AppError('You cannot review your own submission.', 400);
  const review = { reviewerId: req.user.id, rating: req.body.rating, feedback: req.body.feedback || '' };
  const result = await Submission.updateOne({ _id: req.revision._id, invited: req.user.id,
    'reviews.reviewerId': { $ne: req.user.id } }, { $push: { reviews: review } }, { runValidators: true });
  if (!result.modifiedCount) throw new AppError('An active invitation is required for a new review.', 403);
  return success(res, { data: { rating: Number(review.rating), feedback: review.feedback } });
}));

router.post('/:id/safety', asyncHandler(async (req, res) => {
  const s = req.revision;
  const { action, reviewId, reason } = req.body || {};
  const actor = req.user.id;
  const peer = req.isOwner ? s.reviews.find(r => r.id === reviewId)?.reviewerId :
    s.invited?.equals(actor) && s.userId;
  if (!peer) throw new AppError('Review unavailable.', 403);
  if (!['block','report'].includes(action) || (action === 'report' &&
    (typeof reason !== 'string' || !reason.trim() || reason.length > 500))) throw new AppError('Invalid safety request.', 400);
  await Safety.updateOne({ actor, peer, submission: s._id, action },
    { $set: { reason: action === 'report' ? reason.trim() : '' } }, { upsert: true });
  if (action === 'block') {
    await Submission.updateMany({ $or: [{ userId: actor, invited: peer }, { userId: peer, invited: actor }] },
      { $unset: { invited: 1 } });
  }
  return success(res, { message: action === 'block' ? 'Peer blocked for reviews.' : 'Report recorded.' });
}));

module.exports = router;
