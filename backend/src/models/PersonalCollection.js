const mongoose = require('mongoose');

const READING_STATUSES = ['Want to read', 'Currently reading', 'Finished', 'Paused'];

const quoteSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Quote text is required'],
      trim: true,
      maxlength: [600, 'Quote cannot exceed 600 characters'],
    },
    page: {
      type: Number,
      min: [1, 'Quote page must be at least 1'],
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const personalCollectionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    status: {
      type: String,
      enum: {
        values: READING_STATUSES,
        message: 'Status must be Want to read, Currently reading, Finished, or Paused',
      },
      default: 'Want to read',
    },
    currentPage: {
      type: Number,
      min: [0, 'Current page cannot be negative'],
      default: 0,
    },
    totalPages: {
      type: Number,
      required: [true, 'Total pages is required'],
      min: [1, 'Total pages must be at least 1'],
      max: [10000, 'Total pages cannot exceed 10000'],
    },
    rating: {
      type: Number,
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      default: null,
    },
    review: {
      type: String,
      trim: true,
      maxlength: [2000, 'Review cannot exceed 2000 characters'],
      default: '',
    },
    privateNotes: {
      type: String,
      trim: true,
      maxlength: [4000, 'Private notes cannot exceed 4000 characters'],
      default: '',
    },
    privateQuotes: {
      type: [quoteSchema],
      default: [],
    },
  },
  { timestamps: true }
);

personalCollectionSchema.pre('validate', function validatePages(next) {
  if (this.currentPage > this.totalPages) {
    this.invalidate('currentPage', 'Current page cannot exceed total pages');
  }
  next();
});

personalCollectionSchema.index({ userId: 1, bookId: 1 }, { unique: true });
personalCollectionSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('PersonalCollection', personalCollectionSchema);
