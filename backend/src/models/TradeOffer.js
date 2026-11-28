const mongoose = require('mongoose');

const tradeOfferSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TradeListing',
      default: null,
    },
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null,
    },
    sourceRoomId: {
      type: String,
      default: null,
    },
    initiatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requestedBookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    offeredBookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Offer note cannot exceed 500 characters'],
      default: '',
    },
    initiatorAccepted: {
      type: Boolean,
      default: true,
    },
    recipientAccepted: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'completed'],
      default: 'pending',
    },
    privateRoomId: {
      type: String,
      default: null,
    },
    initiatorConfirmedCompleted: {
      type: Boolean,
      default: false,
    },
    initiatorConfirmedAt: {
      type: Date,
      default: null,
    },
    recipientConfirmedCompleted: {
      type: Boolean,
      default: false,
    },
    recipientConfirmedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    isReported: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

tradeOfferSchema.pre('validate', function validateParticipants(next) {
  if (this.initiatorId && this.recipientId && this.initiatorId.equals(this.recipientId)) {
    this.invalidate('recipientId', 'Cannot create a trade offer with yourself');
  }
  next();
});

tradeOfferSchema.index({ initiatorId: 1, status: 1 });
tradeOfferSchema.index({ recipientId: 1, status: 1 });
tradeOfferSchema.index({ status: 1, createdAt: -1 });
tradeOfferSchema.index({ privateRoomId: 1 });

module.exports = mongoose.model('TradeOffer', tradeOfferSchema);
