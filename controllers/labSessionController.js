const config = require('../config/env');
const LabSession = require('../models/LabSession');
const AppError = require('../utils/AppError');
const { success } = require('../utils/apiResponse');
const asyncHandler = require('../middlewares/asyncHandler');

const getMySessions = asyncHandler(async (req, res) => {
  const sessions = await LabSession.find({ userId: req.user.id }).sort({ createdAt: -1 });
  return success(res, { data: sessions, message: 'Lab sessions retrieved successfully.' });
});

const getActiveSession = asyncHandler(async (req, res) => {
  const session = await LabSession.findOne({
    userId: req.user.id,
    status: LabSession.STATUS_ACTIVE,
  });
  return success(res, { data: session, message: 'Active session retrieved successfully.' });
});

const createSession = asyncHandler(async (req, res, next) => {
  if (!config.labEnabled) {
    return next(new AppError('Lab is currently disabled', 503));
  }

  const sessionType = req.body.sessionType || 'practice';

  const activeCount = await LabSession.countDocuments({
    userId: req.user.id,
    status: LabSession.STATUS_ACTIVE,
  });
  if (activeCount >= 1) {
    return next(new AppError('You already have an active session. Stop it before starting a new one.', 400));
  }

  const planLimits = req.user.planLimits || req.user.resolveLimits();
  if (!req.user.hasPlan('pro') || planLimits.labSessions === 0) {
    return next(new AppError('Lab sessions require a Pro plan. Upgrade to access cloud labs.', 403));
  }

  const globalCount = await LabSession.countDocuments({ status: LabSession.STATUS_ACTIVE });
  if (globalCount >= config.labMaxSessions) {
    return next(new AppError('All lab sessions are in use. Try again shortly.', 429));
  }

  const expiresAt = new Date(Date.now() + config.labSessionTtlMinutes * 60 * 1000);

  const session = await LabSession.create({
    userId: req.user.id,
    sessionType,
    url: '/#/code',
    status: LabSession.STATUS_ACTIVE,
    expiresAt,
  });

  return success(res, {
    data: { session, timeRemainingMinutes: config.labSessionTtlMinutes },
    message: 'Lab session created successfully.',
    status: 201,
  });
});

const stopSession = asyncHandler(async (req, res, next) => {
  const session = await LabSession.findOne({
    _id: req.params.id,
    userId: req.user.id,
    status: LabSession.STATUS_ACTIVE,
  });
  if (!session) {
    return next(new AppError('Active session not found', 404));
  }

  session.status = LabSession.STATUS_STOPPED;
  session.stoppedAt = new Date();
  await session.save();

  return success(res, { data: session, message: 'Lab session stopped successfully.' });
});

const cleanupExpiredSessions = async () => {
  const expired = await LabSession.updateMany({
    status: LabSession.STATUS_ACTIVE,
    expiresAt: { $lt: new Date() },
  }, { status: LabSession.STATUS_EXPIRED, stoppedAt: new Date() });
  return expired.modifiedCount;
};

module.exports = {
  getMySessions,
  getActiveSession,
  createSession,
  stopSession,
  cleanupExpiredSessions,
};