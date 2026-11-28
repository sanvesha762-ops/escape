const mongoose = require('mongoose');

const clubBookSchema = new mongoose.Schema(
  {
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: true,
    },
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Host note cannot exceed 500 characters'],
      default: '',
    },
    coverTheme: {
      type: String,
      enum: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'],
      default: 'c1',
    },
  },
  { timestamps: true }
);

clubBookSchema.index({ clubId: 1, bookId: 1 }, { unique: true });
clubBookSchema.index({ clubId: 1, createdAt: -1 });

module.exports = mongoose.model('ClubBook', clubBookSchema);
