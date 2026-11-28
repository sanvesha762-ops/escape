const Club = require('../models/Club');
const ClubRequest = require('../models/ClubRequest');
const Membership = require('../models/Membership');
const Meetup = require('../models/Meetup');
const User = require('../models/User');
const TradeOffer = require('../models/TradeOffer');
const TradeReport = require('../models/TradeReport');
const ChatMessage = require('../models/ChatMessage');
const ActivityLog = require('../models/ActivityLog');
const { eventBus, EVENTS } = require('../events/eventBus');
const { recordActivity } = require('../services/activityService');
const { slugify } = require('../utils/slugify');
const { AppError, asyncHandler } = require('../utils/errors');

const COVER_ROTATION = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];

const getAdminDashboard = asyncHandler(async (req, res) => {
  const [clubRequests, pendingMemberships, pendingMeetups, tradeReports, activityLogs] =
    await Promise.all([
      ClubRequest.find()
        .populate('requesterId', 'name email role')
        .sort({ status: -1, createdAt: -1 })
        .limit(50)
        .lean(),
      Membership.find({ status: 'pending' })
        .populate('clubId', 'name genre')
        .populate('userId', 'name email')
        .sort({ createdAt: -1 })
        .lean(),
      Meetup.find({ status: 'pending' })
        .populate('clubId', 'name genre')
        .populate('proposedBy', 'name email')
        .sort({ createdAt: -1 })
        .lean(),
      TradeReport.find()
        .populate('reporterId', 'name email')
        .populate({
          path: 'tradeOfferId',
          populate: [
            { path: 'initiatorId', select: 'name email' },
            { path: 'recipientId', select: 'name email' },
            { path: 'requestedBookId', select: 'title' },
            { path: 'offeredBookId', select: 'title' },
          ],
        })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      ActivityLog.find()
        .populate('actorId', 'name role')
        .populate('clubId', 'name')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
    ]);

  res.json({
    clubRequests,
    pendingMemberships,
    pendingMeetups,
    tradeReports,
    activityLogs,
  });
});

const getAdminClubs = asyncHandler(async (_req, res) => {
  const clubs = await Club.find({ archivedAt: null })
    .populate('hostId', 'name email')
    .sort({ isOfficialSeed: -1, createdAt: 1 })
    .lean();
  res.json({ clubs });
});

const archiveClub = asyncHandler(async (req, res) => {
  const club = await Club.findOne({ _id: req.params.id, archivedAt: null });
  if (!club) throw new AppError('Active club not found.', 404, 'CLUB_NOT_FOUND');

  club.archivedAt = new Date();
  club.archivedBy = req.user._id;
  await club.save();
  await recordActivity({
    actor: req.user,
    action: 'CLUB_ARCHIVED',
    targetType: 'Club',
    targetId: club._id,
    clubId: club._id,
    summary: `Admin ${req.user.name} removed the club "${club.name}" from ESCAPE.`,
  });

  res.json({ message: `"${club.name}" was removed from the active clubs.`, club });
});

const decideClubRequest = asyncHandler(async (req, res) => {
  const { decision } = req.body;
  if (!['Approved', 'Declined'].includes(decision)) {
    throw new AppError('Decision must be "Approved" or "Declined".', 400, 'INVALID_DECISION');
  }

  const request = await ClubRequest.findById(req.params.requestId).populate('requesterId', 'name email role');
  if (!request) {
    throw new AppError('Club request not found.', 404, 'REQUEST_NOT_FOUND');
  }
  if (request.status !== 'Pending') {
    throw new AppError(`Club request is already ${request.status}.`, 400, 'ALREADY_DECIDED');
  }

  request.status = decision;
  request.reviewedBy = req.user._id;
  request.reviewedAt = new Date();

  let createdClub = null;
  if (decision === 'Approved') {
    const existingCount = await Club.countDocuments();
    const coverClass = COVER_ROTATION[existingCount % COVER_ROTATION.length];
    const baseSlug = slugify(request.name) || `club-${Date.now()}`;
    const existingSlug = await Club.findOne({ slug: baseSlug });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    createdClub = await Club.create({
      name: request.name,
      slug,
      genre: request.genre,
      description: request.description,
      glyph: request.name.charAt(0).toUpperCase() || '✦',
      coverClass,
      hostId: request.requesterId._id,
    });

    request.createdClubId = createdClub._id;

    // Promote reader to club_host (preserve admin role if an admin requested)
    if (request.requesterId.role === 'reader') {
      await User.findByIdAndUpdate(request.requesterId._id, { role: 'club_host' });
    }

    await Membership.updateOne(
      { clubId: createdClub._id, userId: request.requesterId._id },
      {
        $set: {
          clubId: createdClub._id,
          userId: request.requesterId._id,
          role: 'host',
          status: 'approved',
          decidedBy: req.user._id,
          decidedByRole: 'admin',
          decidedAt: new Date(),
        },
      },
      { upsert: true }
    );
  }

  await request.save();

  eventBus.emit(EVENTS.CLUB_REQUEST_DECIDED, {
    requesterId: request.requesterId._id,
    clubName: request.name,
    status: decision,
  });

  await recordActivity({
    actor: req.user,
    action: decision === 'Approved' ? 'CLUB_REQUEST_APPROVED' : 'CLUB_REQUEST_DECLINED',
    targetType: 'ClubRequest',
    targetId: request._id,
    clubId: createdClub?._id || null,
    summary: `Admin ${req.user.name} ${decision.toLowerCase()} club creation request "${request.name}" by ${request.requesterId.name}.`,
  });

  res.json({ request, club: createdClub });
});

const decideMeetupProposal = asyncHandler(async (req, res) => {
  const { decision } = req.body;
  if (!['approved', 'declined'].includes(decision)) {
    throw new AppError('Decision must be "approved" or "declined".', 400, 'INVALID_DECISION');
  }

  const meetup = await Meetup.findById(req.params.meetupId).populate('clubId', 'name');
  if (!meetup) {
    throw new AppError('Meetup proposal not found.', 404, 'MEETUP_NOT_FOUND');
  }

  meetup.status = decision;
  meetup.approvedBy = req.user._id;
  meetup.approvedAt = new Date();
  await meetup.save();

  eventBus.emit(EVENTS.MEETUP_DECIDED, {
    proposedBy: meetup.proposedBy,
    clubId: meetup.clubId?._id,
    clubName: meetup.clubId?.name || 'Club',
    title: meetup.title,
    status: decision,
  });

  await recordActivity({
    actor: req.user,
    action: decision === 'approved' ? 'MEETUP_APPROVED' : 'MEETUP_DECLINED',
    targetType: 'Meetup',
    targetId: meetup._id,
    clubId: meetup.clubId?._id || null,
    summary: `Admin ${req.user.name} ${decision} meetup "${meetup.title}" for "${meetup.clubId?.name}".`,
  });

  res.json({ meetup });
});

const reviewReportedTradeChat = asyncHandler(async (req, res) => {
  const offer = await TradeOffer.findById(req.params.offerId)
    .populate('initiatorId', 'name email')
    .populate('recipientId', 'name email')
    .populate('requestedBookId', 'title author')
    .populate('offeredBookId', 'title author')
    .lean();

  if (!offer) {
    throw new AppError('Trade offer not found.', 404, 'OFFER_NOT_FOUND');
  }
  if (!offer.isReported) {
    throw new AppError(
      'Private trade chats cannot be reviewed by admin unless a participant reports a problem.',
      403,
      'NOT_REPORTED'
    );
  }

  const [reports, messages] = await Promise.all([
    TradeReport.find({ tradeOfferId: offer._id }).populate('reporterId', 'name email').lean(),
    ChatMessage.find({ roomId: `trade:${offer._id.toString()}`, deletedAt: null })
      .populate('senderId', 'name role')
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  res.json({ offer, reports, messages });
});

const resolveTradeReport = asyncHandler(async (req, res) => {
  const { status = 'resolved', adminResolution = '' } = req.body;
  if (!['reviewed', 'resolved'].includes(status)) {
    throw new AppError('Status must be reviewed or resolved.', 400, 'INVALID_STATUS');
  }

  const report = await TradeReport.findById(req.params.reportId);
  if (!report) {
    throw new AppError('Report not found.', 404, 'REPORT_NOT_FOUND');
  }

  report.status = status;
  report.adminResolution = String(adminResolution || '').trim();
  report.reviewedBy = req.user._id;
  report.reviewedAt = new Date();
  await report.save();

  await recordActivity({
    actor: req.user,
    action: 'TRADE_REPORT_RESOLVED',
    targetType: 'TradeReport',
    targetId: report._id,
    summary: `Admin ${req.user.name} marked trade report ${report._id} as ${status}.`,
  });

  res.json({ report });
});

module.exports = {
  getAdminDashboard,
  getAdminClubs,
  archiveClub,
  decideClubRequest,
  decideMeetupProposal,
  reviewReportedTradeChat,
  resolveTradeReport,
};
