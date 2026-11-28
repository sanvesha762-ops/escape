const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
  },
  { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
  {
    roomType: {
      type: String,
      enum: ['all_escapers', 'club', 'trade_private'],
      required: true,
    },
    roomId: {
      type: String,
      required: true,
      trim: true,
    },
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null,
    },
    tradeOfferId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TradeOffer',
      default: null,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      trim: true,
      maxlength: [2500, 'Message cannot exceed 2500 characters'],
      default: '',
    },
    messageType: {
      type: String,
      enum: ['text', 'attachment', 'trade_offer'],
      default: 'text',
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    linkedTradeOfferId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TradeOffer',
      default: null,
    },
    editedAt: {
      type: Date,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

chatMessageSchema.index({ roomType: 1, roomId: 1, createdAt: 1 });
chatMessageSchema.index({ tradeOfferId: 1, createdAt: 1 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
