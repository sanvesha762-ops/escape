const Club = require('../models/Club');
const Membership = require('../models/Membership');
const ChatMessage = require('../models/ChatMessage');
const TradeOffer = require('../models/TradeOffer');
const User = require('../models/User');
const Book = require('../models/Book');
const { getIO } = require('../services/socketService');
const { eventBus, EVENTS } = require('../events/eventBus');
const { recordActivity } = require('../services/activityService');
const { AppError, asyncHandler } = require('../utils/errors');

async function resolveRoomAccess(user, roomId) {
  if (roomId === 'all-escapers') {
    return {
      roomType: 'all_escapers',
      roomId: 'all-escapers',
      clubId: null,
      tradeOfferId: null,
      label: 'All Escapers · Cross-club trade & chat',
    };
  }

  if (roomId.startsWith('club:')) {
    const clubId = roomId.slice(5);
    const club = await Club.findOne({ _id: clubId, archivedAt: null });
    if (!club) throw new AppError('Club room not found.', 404, 'ROOM_NOT_FOUND');

    const isAdminOrHost = user.role === 'admin' || club.hostId.equals(user._id);
    if (!isAdminOrHost) {
      const membership = await Membership.findOne({
        clubId: club._id,
        userId: user._id,
        status: 'approved',
      });
      if (!membership) {
        throw new AppError(
          'Only approved club members or admins can access this club chat.',
          403,
          'MEMBERSHIP_REQUIRED'
        );
      }
    }

    return {
      roomType: 'club',
      roomId: `club:${club._id.toString()}`,
      clubId: club._id,
      tradeOfferId: null,
      label: `${club.name} · Club chat`,
    };
  }

  if (roomId.startsWith('trade:')) {
    const offerId = roomId.slice(6);
    const offer = await TradeOffer.findById(offerId);
    if (!offer || (offer.status !== 'accepted' && offer.status !== 'completed')) {
      throw new AppError('Private trade chat is not active.', 404, 'ROOM_NOT_FOUND');
    }

    const isParticipant =
      offer.initiatorId.equals(user._id) || offer.recipientId.equals(user._id);
    const isReportedAdmin = user.role === 'admin' && offer.isReported;
    if (!isParticipant && !isReportedAdmin) {
      throw new AppError(
        'Private trade chats are visible only to the two trade participants unless reported.',
        403,
        'PRIVATE_TRADE_FORBIDDEN'
      );
    }

    return {
      roomType: 'trade_private',
      roomId: `trade:${offer._id.toString()}`,
      clubId: null,
      tradeOfferId: offer._id,
      label: 'Private Trade Chat',
    };
  }

  throw new AppError('Unknown chat room.', 404, 'ROOM_NOT_FOUND');
}

const listRooms = asyncHandler(async (req, res) => {
  const rooms = [
    {
      roomId: 'all-escapers',
      roomType: 'all_escapers',
      name: 'All Escapers',
      note: 'Cross-club lounge & trade partners',
    },
  ];

  let clubs = [];
  if (req.user.role === 'admin') {
    clubs = await Club.find({ archivedAt: null }).sort({ isOfficialSeed: -1, createdAt: 1 }).lean();
  } else {
    const approvedMemberships = await Membership.find({
      userId: req.user._id,
      status: 'approved',
    }).lean();
    const clubIds = approvedMemberships.map((m) => m.clubId);
    clubs = await Club.find({
      archivedAt: null,
      $or: [{ _id: { $in: clubIds } }, { hostId: req.user._id }],
    })
      .sort({ isOfficialSeed: -1, createdAt: 1 })
      .lean();
  }

  for (const club of clubs) {
    rooms.push({
      roomId: `club:${club._id.toString()}`,
      roomType: 'club',
      clubId: club._id.toString(),
      name: club.name,
      note: `${club.genre} club`,
    });
  }

  const privateOffers = await TradeOffer.find({
    status: { $in: ['accepted', 'completed'] },
    $or: [{ initiatorId: req.user._id }, { recipientId: req.user._id }],
  })
    .populate('initiatorId', 'name')
    .populate('recipientId', 'name')
    .populate('requestedBookId', 'title')
    .populate('offeredBookId', 'title')
    .sort({ updatedAt: -1 })
    .lean();

  for (const offer of privateOffers) {
    const partner =
      offer.initiatorId._id.toString() === req.user._id.toString()
        ? offer.recipientId
        : offer.initiatorId;
    rooms.push({
      roomId: `trade:${offer._id.toString()}`,
      roomType: 'trade_private',
      tradeOfferId: offer._id.toString(),
      name: `Trade with ${partner.name}`,
      note: `${offer.offeredBookId?.title || 'Book'} ⇄ ${offer.requestedBookId?.title || 'Book'}`,
      status: offer.status,
    });
  }

  res.json({ rooms });
});

const listRoomParticipants = asyncHandler(async (req, res) => {
  const access = await resolveRoomAccess(req.user, req.params.roomId);
  let users = [];
  if (access.roomType === 'all_escapers') {
    users = await User.find({ _id: { $ne: req.user._id } })
      .select('name role')
      .sort({ name: 1 })
      .lean();
  } else if (access.roomType === 'club') {
    const memberships = await Membership.find({
      clubId: access.clubId,
      status: 'approved',
      userId: { $ne: req.user._id },
    })
      .populate('userId', 'name role')
      .lean();
    users = memberships.map((m) => m.userId).filter(Boolean);
  }
  res.json({ participants: users });
});

const getRoomMessages = asyncHandler(async (req, res) => {
  const access = await resolveRoomAccess(req.user, req.params.roomId);

  const messages = await ChatMessage.find({
    roomId: access.roomId,
    deletedAt: null,
  })
    .populate('senderId', 'name role')
    .populate({
      path: 'linkedTradeOfferId',
      populate: [
        { path: 'initiatorId', select: 'name' },
        { path: 'recipientId', select: 'name' },
        { path: 'requestedBookId', select: 'title author' },
        { path: 'offeredBookId', select: 'title author' },
      ],
    })
    .sort({ createdAt: 1 })
    .limit(150)
    .lean();

  res.json({ room: access, messages });
});

const sendMessage = asyncHandler(async (req, res) => {
  const access = await resolveRoomAccess(req.user, req.params.roomId);
  const content = String(req.body?.content || '').trim();
  const files = req.files || [];

  if (!content && files.length === 0) {
    throw new AppError('Message text or an attachment is required.', 400, 'EMPTY_MESSAGE');
  }

  const attachments = files.map((file) => ({
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    url: `/uploads/${file.filename}`,
  }));

  const msg = await ChatMessage.create({
    roomType: access.roomType,
    roomId: access.roomId,
    clubId: access.clubId,
    tradeOfferId: access.tradeOfferId,
    senderId: req.user._id,
    content,
    messageType: attachments.length > 0 && !content ? 'attachment' : 'text',
    attachments,
  });

  const populated = await ChatMessage.findById(msg._id)
    .populate('senderId', 'name role')
    .lean();

  const io = getIO();
  if (io) {
    io.to(access.roomId).emit('chat:message', populated);
  }

  res.status(201).json({ message: populated });
});

const sendGroupTradeOfferMessage = asyncHandler(async (req, res) => {
  const access = await resolveRoomAccess(req.user, req.params.roomId);
  if (access.roomType === 'trade_private') {
    throw new AppError('Cannot initiate a new trade offer inside a private trade chat.', 400, 'INVALID_ROOM');
  }

  const { recipientId, requestedBookId, offeredBookId, note = '' } = req.body;
  if (!recipientId || !requestedBookId || !offeredBookId) {
    throw new AppError(
      'recipientId, requestedBookId, and offeredBookId are required.',
      400,
      'MISSING_FIELDS'
    );
  }

  const [recipient, requestedBook, offeredBook] = await Promise.all([
    User.findById(recipientId),
    Book.findById(requestedBookId),
    Book.findById(offeredBookId),
  ]);
  if (!recipient || !requestedBook || !offeredBook) {
    throw new AppError('Recipient or selected books not found.', 404, 'NOT_FOUND');
  }

  const offer = await TradeOffer.create({
    clubId: access.clubId,
    sourceRoomId: access.roomId,
    initiatorId: req.user._id,
    recipientId: recipient._id,
    requestedBookId: requestedBook._id,
    offeredBookId: offeredBook._id,
    note: String(note || '').trim(),
    initiatorAccepted: true,
    recipientAccepted: false,
    status: 'pending',
  });

  const msg = await ChatMessage.create({
    roomType: access.roomType,
    roomId: access.roomId,
    clubId: access.clubId,
    senderId: req.user._id,
    content: `Trade offer to ${recipient.name}: offering "${offeredBook.title}" for "${requestedBook.title}".`,
    messageType: 'trade_offer',
    linkedTradeOfferId: offer._id,
  });

  const populated = await ChatMessage.findById(msg._id)
    .populate('senderId', 'name role')
    .populate({
      path: 'linkedTradeOfferId',
      populate: [
        { path: 'initiatorId', select: 'name' },
        { path: 'recipientId', select: 'name' },
        { path: 'requestedBookId', select: 'title author' },
        { path: 'offeredBookId', select: 'title author' },
      ],
    })
    .lean();

  const io = getIO();
  if (io) {
    io.to(access.roomId).emit('chat:message', populated);
  }

  eventBus.emit(EVENTS.TRADE_OFFER_CREATED, {
    recipientId: recipient._id,
    initiatorName: req.user.name,
    requestedTitle: requestedBook.title,
    offerId: offer._id,
  });

  await recordActivity({
    actor: req.user,
    action: 'TRADE_OFFER_CREATED',
    targetType: 'TradeOffer',
    targetId: offer._id,
    clubId: access.clubId,
    summary: `${req.user.name} sent a structured trade offer to ${recipient.name} in ${access.roomId}.`,
  });

  res.status(201).json({ message: populated, offer });
});

const editMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;
  if (!content || !String(content).trim()) {
    throw new AppError('Updated message content is required.', 400, 'EMPTY_MESSAGE');
  }

  const msg = await ChatMessage.findById(req.params.messageId);
  if (!msg || msg.deletedAt) {
    throw new AppError('Message not found.', 404, 'MESSAGE_NOT_FOUND');
  }
  if (!msg.senderId.equals(req.user._id)) {
    throw new AppError('You can only edit your own messages.', 403, 'FORBIDDEN');
  }

  msg.content = String(content).trim();
  msg.editedAt = new Date();
  await msg.save();

  const populated = await ChatMessage.findById(msg._id)
    .populate('senderId', 'name role')
    .lean();

  const io = getIO();
  if (io) {
    io.to(msg.roomId).emit('chat:messageUpdated', populated);
  }

  res.json({ message: populated });
});

const deleteMessage = asyncHandler(async (req, res) => {
  const msg = await ChatMessage.findById(req.params.messageId);
  if (!msg || msg.deletedAt) {
    throw new AppError('Message not found.', 404, 'MESSAGE_NOT_FOUND');
  }
  if (!msg.senderId.equals(req.user._id)) {
    throw new AppError('You can only delete your own messages.', 403, 'FORBIDDEN');
  }

  msg.deletedAt = new Date();
  await msg.save();

  const io = getIO();
  if (io) {
    io.to(msg.roomId).emit('chat:messageDeleted', {
      roomId: msg.roomId,
      messageId: msg._id.toString(),
    });
  }

  res.json({ message: 'Message deleted.' });
});

module.exports = {
  listRooms,
  listRoomParticipants,
  getRoomMessages,
  sendMessage,
  sendGroupTradeOfferMessage,
  editMessage,
  deleteMessage,
};
