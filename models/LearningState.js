const mongoose = require('mongoose');

// One bounded document per learner and published activity. Protect edits across devices.
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  key: { type: String, required: true },
  value: { type: String, default: '' },
  revision: { type: Number, default: 0 },
  visited: Date,
}, { versionKey: false });
schema.index({ userId: 1, key: 1 }, { unique: true });
module.exports = mongoose.model('LearningState', schema);
