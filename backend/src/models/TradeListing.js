const mongoose = require('mongoose');

const tradeListingSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    collectionItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PersonalCollection',
      default: null,
    },
    condition: {
      type: String,
      trim: true,
      maxlength: [80, 'Condition cannot exceed 80 characters'],
      default: 'gently read',
    },
    note: {
      type: String,
      trim: true,
      maxlength: [400, 'Note cannot exceed 400 characters'],
      default: '',
    },
    kicker: {
      type: String,
      trim: true,
      maxlength: [60, 'Kicker cannot exceed 60 characters'],
      default: 'ready for a new shelf',
    },
    coverTheme: {
      type: String,
      enum: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'],
      default: 'c5',
    },
    status: {
      type: String,
      enum: ['open', 'traded', 'closed'],
      default: 'open',
    },
  },
  { timestamps: true }
);

tradeListingSchema.index({ status: 1, createdAt: -1 });
tradeListingSchema.index({ ownerId: 1 });

module.exports = mongoose.model('TradeListing', tradeListingSchema);
