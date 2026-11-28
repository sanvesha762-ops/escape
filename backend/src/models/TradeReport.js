const mongoose = require('mongoose');

const tradeReportSchema = new mongoose.Schema(
  {
    tradeOfferId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TradeOffer',
      required: true,
    },
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: [true, 'Report reason is required'],
      trim: true,
      minlength: [5, 'Please provide at least 5 characters describing the problem'],
      maxlength: [1000, 'Report reason cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: ['open', 'reviewed', 'resolved'],
      default: 'open',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    adminResolution: {
      type: String,
      trim: true,
      maxlength: [1000, 'Resolution note cannot exceed 1000 characters'],
      default: '',
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

tradeReportSchema.index({ status: 1, createdAt: -1 });
tradeReportSchema.index({ tradeOfferId: 1 });

module.exports = mongoose.model('TradeReport', tradeReportSchema);
