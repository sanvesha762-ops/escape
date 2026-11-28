const mongoose = require('mongoose');

const clubRequestSchema = new mongoose.Schema(
  {
    requesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Proposed club name is required'],
      trim: true,
      minlength: [2, 'Club name must be at least 2 characters'],
      maxlength: [100, 'Club name cannot exceed 100 characters'],
    },
    genre: {
      type: String,
      required: [true, 'Genre is required'],
      trim: true,
      maxlength: [60, 'Genre cannot exceed 60 characters'],
    },
    description: {
      type: String,
      required: [true, 'Short description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Declined'],
      default: 'Pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    createdClubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null,
    },
  },
  { timestamps: true }
);

clubRequestSchema.index({ requesterId: 1, status: 1 });
clubRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('ClubRequest', clubRequestSchema);
