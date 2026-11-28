const mongoose = require('mongoose');

const COVER_THEMES = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      minlength: [1, 'Title cannot be empty'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      minlength: [1, 'Author cannot be empty'],
      maxlength: [120, 'Author cannot exceed 120 characters'],
    },
    genre: {
      type: String,
      required: [true, 'Genre is required'],
      trim: true,
      maxlength: [60, 'Genre cannot exceed 60 characters'],
    },
    kicker: {
      type: String,
      trim: true,
      maxlength: [60, 'Cover kicker cannot exceed 60 characters'],
      default: 'a cozy read',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    totalPages: {
      type: Number,
      required: [true, 'Total pages is required'],
      min: [1, 'Total pages must be at least 1'],
      max: [10000, 'Total pages cannot exceed 10000'],
    },
    isbn: {
      type: String,
      trim: true,
      maxlength: [32, 'ISBN cannot exceed 32 characters'],
      default: '',
    },
    coverTheme: {
      type: String,
      enum: COVER_THEMES,
      default: 'c1',
    },
    source: {
      type: String,
      enum: ['catalog', 'manual'],
      default: 'catalog',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

bookSchema.index({ title: 'text', author: 'text', genre: 'text', description: 'text' });
bookSchema.index({ genre: 1 });
bookSchema.index({ title: 1, author: 1 });

module.exports = mongoose.model('Book', bookSchema);
