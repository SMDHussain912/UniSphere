const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  slug: { type: String, required: true },
  version: Number,
  digest: String,
  passed: Boolean,
  matched: Number,
  total: Number,
  feedback: String,
}, { timestamps: true });

schema.index({ userId: 1, slug: 1, version: 1, digest: 1 }, { unique: true });
module.exports = mongoose.model('ChallengeAttempt', schema);
