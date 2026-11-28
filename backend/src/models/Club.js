const mongoose = require('mongoose');

const COVER_CLASSES = [
  'cl-love',
  'cl-suspense',
  'cl-murder',
  'cl-horror',
  'cl-humour',
  'c1',
  'c2',
  'c3',
  'c4',
  'c5',
  'c6',
];

const clubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Club name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Club name must be at least 2 characters'],
      maxlength: [100, 'Club name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    genre: {
      type: String,
      required: [true, 'Genre is required'],
      trim: true,
      maxlength: [60, 'Genre cannot exceed 60 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
    glyph: {
      type: String,
      trim: true,
      maxlength: [4, 'Glyph cannot exceed 4 characters'],
      default: '✦',
    },
    coverClass: {
      type: String,
      enum: COVER_CLASSES,
      default: 'c1',
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isOfficialSeed: {
      type: Boolean,
      default: false,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    archivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

clubSchema.index({ genre: 1 });
clubSchema.index({ hostId: 1 });

module.exports = mongoose.model('Club', clubSchema);
