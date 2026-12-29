const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, required: true },
  peer: { type: mongoose.Schema.Types.ObjectId, required: true },
  submission: { type: mongoose.Schema.Types.ObjectId, required: true },
  action: { type: String, enum: ['report', 'block'], required: true },
  reason: { type: String, maxlength: 500 },
}, { timestamps: true });
schema.index({ actor: 1, peer: 1, action: 1, submission: 1 }, { unique: true });
module.exports = mongoose.model('ReviewSafety', schema);
