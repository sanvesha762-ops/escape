const Club = require('../models/Club');
const Membership = require('../models/Membership');
const { eventBus, EVENTS } = require('../events/eventBus');
const { recordActivity } = require('../services/activityService');
const { AppError, asyncHandler } = require('../utils/errors');

const requestToJoinClub = asyncHandler(async (req, res) => {
  const club = await Club.findOne({ _id: req.params.id, archivedAt: null });
  if (!club) {
    throw new AppError('Club not found.', 404, 'CLUB_NOT_FOUND');
  }

  if (club.hostId.equals(req.user._id)) {
    throw new AppError('You are already the host of this club.', 400, 'ALREADY_HOST');
  }

  let membership = await Membership.findOne({ clubId: club._id, userId: req.user._id });
  if (membership) {
    if (membership.status === 'approved') {
      throw new AppError('You are already an approved member of this club.', 409, 'ALREADY_MEMBER');
    }
    if (membership.status === 'pending') {
      throw new AppError('Your join request is already pending approval.', 409, 'REQUEST_PENDING');
    }
    // Allow re-request if previously declined
    membership.status = 'pending';
    membership.decidedBy = null;
    membership.decidedByRole = null;
    membership.decidedAt = null;
    await membership.save();
  } else {
    membership = await Membership.create({
      clubId: club._id,
      userId: req.user._id,
      role: 'member',
      status: 'pending',
    });
  }

  eventBus.emit(EVENTS.MEMBERSHIP_REQUESTED, {
    hostId: club.hostId,
    clubId: club._id,
    clubName: club.name,
    requesterName: req.user.name,
  });

  await recordActivity({
    actor: req.user,
    action: 'MEMBERSHIP_REQUESTED',
    targetType: 'Membership',
    targetId: membership._id,
    clubId: club._id,
    summary: `${req.user.name} requested to join "${club.name}".`,
  });

  res.status(201).json({
    message: `Join request sent to ${club.name}.`,
    membership,
  });
});

const listClubMemberships = asyncHandler(async (req, res) => {
  const club = await Club.findOne({ _id: req.params.id, archivedAt: null });
  if (!club) {
    throw new AppError('Club not found.', 404, 'CLUB_NOT_FOUND');
  }

  const isHostOrAdmin = club.hostId.equals(req.user._id) || req.user.role === 'admin';

  if (!isHostOrAdmin) {
    // Regular approved members can see approved members list (e.g., to pick trade partners in chat)
    const viewerMembership = await Membership.findOne({
      clubId: club._id,
      userId: req.user._id,
      status: 'approved',
    });
    if (!viewerMembership) {
      throw new AppError('Only club members, hosts, or admins can view membership.', 403, 'FORBIDDEN');
    }
  }

  const filter = isHostOrAdmin ? { clubId: club._id } : { clubId: club._id, status: 'approved' };
  const memberships = await Membership.find(filter)
    .populate('userId', 'name email role bio')
    .sort({ status: -1, createdAt: -1 })
    .lean();

  res.json({ memberships });
});

const decideMembership = asyncHandler(async (req, res) => {
  const { decision } = req.body;
  if (!['approved', 'declined'].includes(decision)) {
    throw new AppError('Decision must be "approved" or "declined".', 400, 'INVALID_DECISION');
  }

  const membership = await Membership.findOne({
    _id: req.params.membershipId,
    clubId: req.club._id,
  }).populate('userId', 'name email');

  if (!membership) {
    throw new AppError('Membership request not found.', 404, 'MEMBERSHIP_NOT_FOUND');
  }
  if (membership.role === 'host') {
    throw new AppError('Cannot modify host membership status.', 400, 'CANNOT_MODIFY_HOST');
  }

  membership.status = decision;
  membership.decidedBy = req.user._id;
  membership.decidedByRole = req.user.role === 'admin' ? 'admin' : 'host';
  membership.decidedAt = new Date();
  await membership.save();

  eventBus.emit(EVENTS.MEMBERSHIP_DECIDED, {
    userId: membership.userId._id,
    clubId: req.club._id,
    clubName: req.club.name,
    status: decision,
  });

  await recordActivity({
    actor: req.user,
    action: decision === 'approved' ? 'MEMBERSHIP_APPROVED' : 'MEMBERSHIP_DECLINED',
    targetType: 'Membership',
    targetId: membership._id,
    clubId: req.club._id,
    summary: `${req.user.name} (${membership.decidedByRole}) ${decision} ${membership.userId.name}'s request to join "${req.club.name}".`,
  });

  res.json({ membership });
});

const removeMember = asyncHandler(async (req, res) => {
  const membership = await Membership.findOne({
    _id: req.params.membershipId,
    clubId: req.club._id,
  }).populate('userId', 'name');

  if (!membership) {
    throw new AppError('Membership not found.', 404, 'MEMBERSHIP_NOT_FOUND');
  }
  if (membership.role === 'host') {
    throw new AppError('Cannot remove the club host.', 400, 'CANNOT_REMOVE_HOST');
  }

  await membership.deleteOne();
  await recordActivity({
    actor: req.user,
    action: 'MEMBERSHIP_REMOVED',
    targetType: 'Membership',
    targetId: membership._id,
    clubId: req.club._id,
    summary: `${req.user.name} removed ${membership.userId?.name || 'member'} from "${req.club.name}".`,
  });

  res.json({ message: 'Member removed from club.' });
});

module.exports = {
  requestToJoinClub,
  listClubMemberships,
  decideMembership,
  removeMember,
};
