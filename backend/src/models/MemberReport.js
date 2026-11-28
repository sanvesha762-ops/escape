const mongoose = require('mongoose');

const memberReportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  page: { type: String, required: true, enum: ['Home', 'My Books', 'Clubs', 'Chat', 'Trade'] },
  subject: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
  status: { type: String, enum: ['pending', 'reviewed', 'resolved'], default: 'pending' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true });

memberReportSchema.index({ status: 1, createdAt: -1 });
module.exports = mongoose.model('MemberReport', memberReportSchema);
