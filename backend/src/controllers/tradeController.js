const TradeListing = require('../models/TradeListing');
const TradeOffer = require('../models/TradeOffer');
const TradeReport = require('../models/TradeReport');
const Book = require('../models/Book');
const ChatMessage = require('../models/ChatMessage');
const { getIO } = require('../services/socketService');
const { eventBus, EVENTS } = require('../events/eventBus');
const { recordActivity } = require('../services/activityService');
const { AppError, asyncHandler } = require('../utils/errors');

const listTradeListings = asyncHandler(async (req, res) => {
  const { q = '', status = 'open' } = req.query;
  const query = {};
  if (status !== 'all') query.status = status;

  let listings = await TradeListing.find(query)
    .populate('ownerId', 'name bio')
    .populate('bookId')
    .sort({ createdAt: -1 })
    .lean();

  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    listings = listings.filter((item) => {
      const b = item.bookId || {};
      return (
        String(b.title || '').toLowerCase().includes(term) ||
        String(b.author || '').toLowerCase().includes(term) ||
        String(item.ownerId?.name || '').toLowerCase().includes(term)
      );
    });
  }

  res.json({ listings });
});

const createTradeListing = asyncHandler(async (req, res) => {
  const { bookId, manualBook, condition, note, kicker, coverTheme } = req.body;

  let book;
  if (bookId) {
    book = await Book.findById(bookId);
    if (!book) throw new AppError('Book not found.', 404, 'BOOK_NOT_FOUND');
  } else if (manualBook && manualBook.title && manualBook.author) {
    book = await Book.create({
      title: String(manualBook.title).trim(),
      author: String(manualBook.author).trim(),
      genre: String(manualBook.genre || 'Fiction').trim(),
      totalPages: Number(manualBook.totalPages) || 240,
      description: String(manualBook.description || '').trim(),
      kicker: String(kicker || 'ready for a new shelf').trim(),
      coverTheme: coverTheme || 'c5',
      source: 'manual',
      createdBy: req.user._id,
    });
  } else {
    throw new AppError('Select a book or provide manualBook title and author.', 400, 'INVALID_BOOK');
  }

  const listing = await TradeListing.create({
    ownerId: req.user._id,
    bookId: book._id,
    condition: String(condition || 'gently read').trim(),
    note: String(note || '').trim(),
    kicker: String(kicker || 'ready for a new shelf').trim(),
    coverTheme: coverTheme || book.coverTheme || 'c5',
    status: 'open',
  });

  const populated = await TradeListing.findById(listing._id)
    .populate('ownerId', 'name bio')
    .populate('bookId')
    .lean();

  res.status(201).json({ listing: populated });
});

const closeTradeListing = asyncHandler(async (req, res) => {
  const listing = await TradeListing.findById(req.params.id);
  if (!listing) {
    throw new AppError('Trade listing not found.', 404, 'LISTING_NOT_FOUND');
  }
  if (!listing.ownerId.equals(req.user._id)) {
    throw new AppError('You can only remove your own trade listings.', 403, 'FORBIDDEN');
  }
  listing.status = 'closed';
  await listing.save();
  res.json({ listing });
});

const listMyTradeOffers = asyncHandler(async (req, res) => {
  const offers = await TradeOffer.find({
    $or: [{ initiatorId: req.user._id }, { recipientId: req.user._id }],
  })
    .populate('initiatorId', 'name email')
    .populate('recipientId', 'name email')
    .populate('requestedBookId')
    .populate('offeredBookId')
    .sort({ updatedAt: -1 })
    .lean();

  res.json({ offers });
});

const createTradeOffer = asyncHandler(async (req, res) => {
  const { listingId, offeredBookId, manualOfferedBook, note = '' } = req.body;
  if (!listingId) {
    throw new AppError('listingId is required.', 400, 'MISSING_LISTING');
  }

  const listing = await TradeListing.findById(listingId).populate('bookId');
  if (!listing || listing.status !== 'open') {
    throw new AppError('This trade listing is not available.', 404, 'LISTING_UNAVAILABLE');
  }
  if (listing.ownerId.equals(req.user._id)) {
    throw new AppError('You cannot make a trade offer on your own listing.', 400, 'SELF_TRADE');
  }

  let offeredBook;
  if (offeredBookId) {
    offeredBook = await Book.findById(offeredBookId);
    if (!offeredBook) throw new AppError('Offered book not found.', 404, 'BOOK_NOT_FOUND');
  } else if (manualOfferedBook && manualOfferedBook.title && manualOfferedBook.author) {
    offeredBook = await Book.create({
      title: String(manualOfferedBook.title).trim(),
      author: String(manualOfferedBook.author).trim(),
      genre: String(manualOfferedBook.genre || 'Fiction').trim(),
      totalPages: Number(manualOfferedBook.totalPages) || 240,
      source: 'manual',
      createdBy: req.user._id,
    });
  } else {
    throw new AppError('Please choose or enter a book to offer.', 400, 'MISSING_OFFERED_BOOK');
  }

  const offer = await TradeOffer.create({
    listingId: listing._id,
    initiatorId: req.user._id,
    recipientId: listing.ownerId,
    requestedBookId: listing.bookId._id,
    offeredBookId: offeredBook._id,
    note: String(note || '').trim(),
    initiatorAccepted: true,
    recipientAccepted: false,
    status: 'pending',
  });

  eventBus.emit(EVENTS.TRADE_OFFER_CREATED, {
    recipientId: listing.ownerId,
    initiatorName: req.user.name,
    requestedTitle: listing.bookId.title,
    offerId: offer._id,
  });

  await recordActivity({
    actor: req.user,
    action: 'TRADE_OFFER_CREATED',
    targetType: 'TradeOffer',
    targetId: offer._id,
    summary: `${req.user.name} offered "${offeredBook.title}" for "${listing.bookId.title}".`,
  });

  const populated = await TradeOffer.findById(offer._id)
    .populate('initiatorId', 'name email')
    .populate('recipientId', 'name email')
    .populate('requestedBookId')
    .populate('offeredBookId')
    .lean();

  res.status(201).json({ offer: populated });
});

const respondToTradeOffer = asyncHandler(async (req, res) => {
  const { decision } = req.body;
  if (!['accept', 'decline'].includes(decision)) {
    throw new AppError('Decision must be "accept" or "decline".', 400, 'INVALID_DECISION');
  }

  const offer = await TradeOffer.findById(req.params.offerId)
    .populate('requestedBookId', 'title')
    .populate('offeredBookId', 'title');
  if (!offer) {
    throw new AppError('Trade offer not found.', 404, 'OFFER_NOT_FOUND');
  }

  const isInitiator = offer.initiatorId.equals(req.user._id);
  const isRecipient = offer.recipientId.equals(req.user._id);
  if (!isInitiator && !isRecipient) {
    throw new AppError('Only trade participants can respond to this offer.', 403, 'FORBIDDEN');
  }
  if (offer.status !== 'pending') {
    throw new AppError(`Offer is already ${offer.status}.`, 400, 'INVALID_STATE');
  }

  if (decision === 'decline') {
    offer.status = 'declined';
    await offer.save();

    eventBus.emit(EVENTS.TRADE_OFFER_DECLINED, {
      initiatorId: offer.initiatorId,
      offerId: offer._id,
    });

    await recordActivity({
      actor: req.user,
      action: 'TRADE_OFFER_DECLINED',
      targetType: 'TradeOffer',
      targetId: offer._id,
      summary: `${req.user.name} declined a trade offer for "${offer.requestedBookId?.title}".`,
    });
  } else {
    if (isInitiator) offer.initiatorAccepted = true;
    if (isRecipient) offer.recipientAccepted = true;

    // Both members must accept before creating the private trade chat
    if (offer.initiatorAccepted && offer.recipientAccepted) {
      offer.status = 'accepted';
      offer.privateRoomId = `trade:${offer._id.toString()}`;
      await offer.save();

      // Create an initial system-style welcome message inside the new private trade chat
      const welcomeMsg = await ChatMessage.create({
        roomType: 'trade_private',
        roomId: offer.privateRoomId,
        tradeOfferId: offer._id,
        senderId: req.user._id,
        content: `Both readers accepted the trade ("${offer.offeredBookId?.title}" ⇄ "${offer.requestedBookId?.title}"). Coordinate your handoff here!`,
        messageType: 'text',
      });

      const io = getIO();
      if (io) {
        io.to(offer.privateRoomId).emit('chat:message', welcomeMsg);
      }

      eventBus.emit(EVENTS.TRADE_OFFER_ACCEPTED, {
        initiatorId: offer.initiatorId,
        recipientId: offer.recipientId,
        offerId: offer._id,
        privateRoomId: offer.privateRoomId,
      });

      await recordActivity({
        actor: req.user,
        action: 'TRADE_OFFER_ACCEPTED',
        targetType: 'TradeOffer',
        targetId: offer._id,
        summary: `Trade offer accepted by both participants; private room ${offer.privateRoomId} created.`,
      });
    } else {
      await offer.save();
    }
  }

  const populated = await TradeOffer.findById(offer._id)
    .populate('initiatorId', 'name email')
    .populate('recipientId', 'name email')
    .populate('requestedBookId')
    .populate('offeredBookId')
    .lean();

  res.json({ offer: populated });
});

const confirmTradeCompleted = asyncHandler(async (req, res) => {
  const offer = await TradeOffer.findById(req.params.offerId);
  if (!offer) {
    throw new AppError('Trade offer not found.', 404, 'OFFER_NOT_FOUND');
  }
  if (offer.status !== 'accepted' && offer.status !== 'completed') {
    throw new AppError('Only accepted trades can be confirmed as completed.', 400, 'INVALID_STATE');
  }

  const isInitiator = offer.initiatorId.equals(req.user._id);
  const isRecipient = offer.recipientId.equals(req.user._id);
  if (!isInitiator && !isRecipient) {
    throw new AppError('Only trade participants can confirm completion.', 403, 'FORBIDDEN');
  }

  const now = new Date();
  if (isInitiator && !offer.initiatorConfirmedCompleted) {
    offer.initiatorConfirmedCompleted = true;
    offer.initiatorConfirmedAt = now;
  }
  if (isRecipient && !offer.recipientConfirmedCompleted) {
    offer.recipientConfirmedCompleted = true;
    offer.recipientConfirmedAt = now;
  }

  if (offer.initiatorConfirmedCompleted && offer.recipientConfirmedCompleted) {
    offer.status = 'completed';
    offer.completedAt = now;
    if (offer.listingId) {
      await TradeListing.findByIdAndUpdate(offer.listingId, { status: 'traded' });
    }
    eventBus.emit(EVENTS.TRADE_COMPLETED, {
      initiatorId: offer.initiatorId,
      recipientId: offer.recipientId,
      offerId: offer._id,
    });
    await recordActivity({
      actor: req.user,
      action: 'TRADE_COMPLETED',
      targetType: 'TradeOffer',
      targetId: offer._id,
      summary: `Trade ${offer._id} marked completed after both participants confirmed exchange.`,
      metadata: {
        initiatorConfirmedAt: offer.initiatorConfirmedAt,
        recipientConfirmedAt: offer.recipientConfirmedAt,
      },
    });
  } else {
    const otherUserId = isInitiator ? offer.recipientId : offer.initiatorId;
    eventBus.emit(EVENTS.TRADE_CONFIRMATION_UPDATED, {
      otherUserId,
      confirmerName: req.user.name,
      offerId: offer._id,
    });
    await recordActivity({
      actor: req.user,
      action: 'TRADE_PARTIAL_CONFIRMATION',
      targetType: 'TradeOffer',
      targetId: offer._id,
      summary: `${req.user.name} confirmed book exchange for trade ${offer._id}; awaiting partner confirmation.`,
    });
  }

  await offer.save();
  const populated = await TradeOffer.findById(offer._id)
    .populate('initiatorId', 'name email')
    .populate('recipientId', 'name email')
    .populate('requestedBookId')
    .populate('offeredBookId')
    .lean();

  res.json({ offer: populated });
});

const reportTradeProblem = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason || String(reason).trim().length < 5) {
    throw new AppError('Please describe the problem (at least 5 characters).', 400, 'MISSING_REASON');
  }

  const offer = await TradeOffer.findById(req.params.offerId);
  if (!offer) {
    throw new AppError('Trade offer not found.', 404, 'OFFER_NOT_FOUND');
  }
  const isParticipant =
    offer.initiatorId.equals(req.user._id) || offer.recipientId.equals(req.user._id);
  if (!isParticipant) {
    throw new AppError('Only trade participants can report this trade.', 403, 'FORBIDDEN');
  }
  if (!['accepted', 'completed'].includes(offer.status)) {
    throw new AppError('Reports apply to active or completed private trades.', 400, 'INVALID_STATE');
  }

  offer.isReported = true;
  await offer.save();

  const report = await TradeReport.create({
    tradeOfferId: offer._id,
    reporterId: req.user._id,
    reason: String(reason).trim(),
  });

  eventBus.emit(EVENTS.TRADE_REPORTED, {
    offerId: offer._id,
    reporterName: req.user.name,
  });

  await recordActivity({
    actor: req.user,
    action: 'TRADE_REPORTED',
    targetType: 'TradeReport',
    targetId: report._id,
    summary: `${req.user.name} reported a problem in private trade ${offer._id}; admin review unlocked.`,
  });

  res.status(201).json({
    message: 'Report submitted. An admin can now review this private trade chat.',
    report,
  });
});

module.exports = {
  listTradeListings,
  createTradeListing,
  closeTradeListing,
  listMyTradeOffers,
  createTradeOffer,
  respondToTradeOffer,
  confirmTradeCompleted,
  reportTradeProblem,
};
