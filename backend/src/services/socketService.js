const { Server } = require('socket.io');
const config = require('../config/env');
const User = require('../models/User');
const Club = require('../models/Club');
const Membership = require('../models/Membership');
const TradeOffer = require('../models/TradeOffer');
const { verifyAccessToken } = require('./tokenService');
const { eventBus, EVENTS } = require('../events/eventBus');

let ioInstance = null;
let bridgeRegistered = false;

async function canJoinRoom(user, roomId) {
  if (roomId === 'all-escapers') return true;

  if (roomId.startsWith('club:')) {
    const clubId = roomId.slice(5);
    if (user.role === 'admin') return true;
    const club = await Club.findOne({ _id: clubId, archivedAt: null });
    if (!club) return false;
    if (club.hostId.equals(user._id)) return true;
    const membership = await Membership.findOne({
      clubId,
      userId: user._id,
      status: 'approved',
    });
    return Boolean(membership);
  }

  if (roomId.startsWith('trade:')) {
    const offerId = roomId.slice(6);
    const offer = await TradeOffer.findById(offerId);
    if (!offer || (offer.status !== 'accepted' && offer.status !== 'completed')) {
      return false;
    }
    const isParticipant =
      offer.initiatorId.equals(user._id) || offer.recipientId.equals(user._id);
    if (isParticipant) return true;
    if (user.role === 'admin' && offer.isReported) return true;
    return false;
  }

  return false;
}

function registerEventBusBridge() {
  if (bridgeRegistered) return;
  bridgeRegistered = true;

  const emitToUser = (userId, payload) => {
    if (!ioInstance || !userId) return;
    ioInstance.to(`user:${userId.toString()}`).emit('notification', {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      ...payload,
    });
  };

  eventBus.on(EVENTS.CLUB_REQUEST_DECIDED, ({ requesterId, clubName, status }) => {
    emitToUser(requesterId, {
      type: 'club_request',
      title: 'Club request update',
      message: `Your club request "${clubName}" was ${status}.`,
    });
  });

  eventBus.on(EVENTS.MEMBERSHIP_REQUESTED, ({ hostId, clubName, requesterName }) => {
    emitToUser(hostId, {
      type: 'membership_request',
      title: 'New join request',
      message: `${requesterName} requested to join ${clubName}.`,
    });
  });

  eventBus.on(EVENTS.MEMBERSHIP_DECIDED, ({ userId, clubId, clubName, status }) => {
    emitToUser(userId, {
      type: 'membership_decided',
      title: 'Club membership update',
      clubId: clubId?.toString(),
      message: `Your request to join "${clubName}" was ${status}.`,
    });
  });

  eventBus.on(EVENTS.MEETUP_PROPOSED, ({ hostId, clubName, title }) => {
    emitToUser(hostId, {
      type: 'meetup_proposed',
      title: 'Meetup proposal submitted',
      message: `"${title}" was proposed in ${clubName} (awaiting admin approval).`,
    });
  });

  eventBus.on(EVENTS.MEETUP_DECIDED, ({ proposedBy, clubId, clubName, title, status }) => {
    emitToUser(proposedBy, {
      type: 'meetup_decided',
      title: 'Meetup proposal update',
      clubId: clubId?.toString(),
      message: `Your meetup "${title}" for ${clubName} was ${status}.`,
    });
    if (status === 'approved' && ioInstance && clubId) {
      ioInstance.to(`club:${clubId.toString()}`).emit('meetup:approved', {
        clubId: clubId.toString(),
        title,
      });
    }
  });

  eventBus.on(EVENTS.TRADE_OFFER_CREATED, ({ recipientId, initiatorName, requestedTitle, offerId }) => {
    emitToUser(recipientId, {
      type: 'trade_offer',
      title: 'New book trade offer',
      offerId: offerId?.toString(),
      message: `${initiatorName} offered a book for "${requestedTitle}".`,
    });
    if (ioInstance) {
      ioInstance.to(`user:${recipientId.toString()}`).emit('trade:updated', { offerId: offerId?.toString() });
    }
  });

  eventBus.on(EVENTS.TRADE_OFFER_ACCEPTED, ({ initiatorId, recipientId, offerId, privateRoomId }) => {
    [initiatorId, recipientId].forEach((uid) => {
      emitToUser(uid, {
        type: 'trade_accepted',
        title: 'Trade accepted — private chat open',
        offerId: offerId?.toString(),
        privateRoomId,
        message: 'Both readers agreed! Your private trade chat is now open.',
      });
      if (ioInstance && uid) {
        ioInstance.to(`user:${uid.toString()}`).emit('trade:updated', { offerId: offerId?.toString() });
      }
    });
  });

  eventBus.on(EVENTS.TRADE_OFFER_DECLINED, ({ initiatorId, offerId }) => {
    emitToUser(initiatorId, {
      type: 'trade_declined',
      title: 'Trade offer declined',
      offerId: offerId?.toString(),
      message: 'A trade offer you sent was declined.',
    });
    if (ioInstance && initiatorId) {
      ioInstance.to(`user:${initiatorId.toString()}`).emit('trade:updated', { offerId: offerId?.toString() });
    }
  });

  eventBus.on(EVENTS.TRADE_CONFIRMATION_UPDATED, ({ otherUserId, confirmerName, offerId }) => {
    emitToUser(otherUserId, {
      type: 'trade_confirmation',
      title: 'Trade confirmation received',
      offerId: offerId?.toString(),
      message: `${confirmerName} confirmed the book exchange. Confirm on your side to mark it completed.`,
    });
    if (ioInstance && otherUserId) {
      ioInstance.to(`user:${otherUserId.toString()}`).emit('trade:updated', { offerId: offerId?.toString() });
    }
  });

  eventBus.on(EVENTS.TRADE_COMPLETED, ({ initiatorId, recipientId, offerId }) => {
    [initiatorId, recipientId].forEach((uid) => {
      emitToUser(uid, {
        type: 'trade_completed',
        title: 'Book trade completed',
        offerId: offerId?.toString(),
        message: 'Both readers confirmed the exchange. Trade marked completed!',
      });
      if (ioInstance && uid) {
        ioInstance.to(`user:${uid.toString()}`).emit('trade:updated', { offerId: offerId?.toString() });
      }
    });
  });

  eventBus.on(EVENTS.TRADE_REPORTED, ({ offerId, reporterName }) => {
    if (ioInstance) {
      ioInstance.to('role:admin').emit('notification', {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type: 'trade_reported',
        title: 'Private trade reported',
        offerId: offerId?.toString(),
        message: `${reporterName} reported a problem in a private trade chat.`,
        createdAt: new Date().toISOString(),
      });
    }
  });
}

function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: config.clientOrigins,
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) {
        return next(new Error('Authentication required for real-time chat.'));
      }
      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub);
      if (!user) {
        return next(new Error('User account not found.'));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid or expired authentication token.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);
    socket.join('all-escapers');
    if (socket.user.role === 'admin') {
      socket.join('role:admin');
    }

    socket.on('room:join', async (roomId, ack) => {
      try {
        const allowed = await canJoinRoom(socket.user, String(roomId || ''));
        if (!allowed) {
          if (typeof ack === 'function') ack({ ok: false, error: 'Not authorized to join this room.' });
          return;
        }
        await socket.join(roomId);
        if (typeof ack === 'function') ack({ ok: true, roomId });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Failed to join room.' });
      }
    });

    socket.on('room:leave', (roomId) => {
      if (roomId && roomId !== 'all-escapers') {
        socket.leave(roomId);
      }
    });

    socket.on('chat:typing', async ({ roomId, isTyping }) => {
      if (!roomId) return;
      const allowed = await canJoinRoom(socket.user, String(roomId));
      if (!allowed) return;
      socket.to(roomId).emit('chat:typing', {
        roomId,
        userId,
        userName: socket.user.name,
        isTyping: Boolean(isTyping),
      });
    });
  });

  registerEventBusBridge();
  return ioInstance;
}

function getIO() {
  return ioInstance;
}

module.exports = { initSocketServer, getIO };
