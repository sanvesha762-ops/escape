const Meetup = require('../models/Meetup');
const { eventBus, EVENTS } = require('../events/eventBus');
const { recordActivity } = require('../services/activityService');
const { AppError, asyncHandler } = require('../utils/errors');

const listClubMeetups = asyncHandler(async (req, res) => {
  const clubId = req.params.clubId;
  const isHostOrAdmin =
    req.user &&
    (req.user.role === 'admin' || (req.club && req.club.hostId.equals(req.user._id)));

  let filter;
  if (isHostOrAdmin) {
    filter = { clubId };
  } else if (req.user) {
    // Members see approved meetups plus their own pending/declined proposals
    filter = {
      clubId,
      $or: [{ status: 'approved' }, { proposedBy: req.user._id }],
    };
  } else {
    filter = { clubId, status: 'approved' };
  }

  const meetups = await Meetup.find(filter)
    .populate('proposedBy', 'name role')
    .populate('rsvps.userId', 'name')
    .sort({ scheduledAt: 1 })
    .lean();

  res.json({ meetups });
});

const proposeMeetup = asyncHandler(async (req, res) => {
  const { title, description, scheduledAt, mode, meetingLink, location, banner } = req.body;
  if (!title || !scheduledAt || !mode) {
    throw new AppError('Title, date/time, and mode (online or offline) are required.', 400, 'MISSING_FIELDS');
  }

  const meetup = await Meetup.create({
    clubId: req.club._id,
    proposedBy: req.user._id,
    title: String(title).trim(),
    description: description ? String(description).trim() : '',
    scheduledAt: new Date(scheduledAt),
    mode,
    meetingLink: mode === 'online' ? String(meetingLink || '').trim() : '',
    location: mode === 'offline' ? String(location || '').trim() : '',
    banner: mode === 'offline' ? String(banner || '').trim() : '',
    status: 'pending',
  });

  eventBus.emit(EVENTS.MEETUP_PROPOSED, {
    hostId: req.club.hostId,
    clubId: req.club._id,
    clubName: req.club.name,
    title: meetup.title,
  });

  await recordActivity({
    actor: req.user,
    action: 'MEETUP_PROPOSED',
    targetType: 'Meetup',
    targetId: meetup._id,
    clubId: req.club._id,
    summary: `${req.user.name} proposed meetup "${meetup.title}" in "${req.club.name}" (pending admin approval).`,
  });

  const populated = await Meetup.findById(meetup._id).populate('proposedBy', 'name role').lean();
  res.status(201).json({
    message: 'Meetup proposal submitted for admin approval.',
    meetup: populated,
  });
});

const rsvpMeetup = asyncHandler(async (req, res) => {
  const { response } = req.body;
  if (!['going', 'maybe', 'not_going'].includes(response)) {
    throw new AppError('RSVP response must be going, maybe, or not_going.', 400, 'INVALID_RSVP');
  }

  const meetup = await Meetup.findOne({ _id: req.params.meetupId, clubId: req.club._id });
  if (!meetup) {
    throw new AppError('Meetup not found.', 404, 'MEETUP_NOT_FOUND');
  }
  if (meetup.status !== 'approved') {
    throw new AppError('Meetups must be approved by an admin before accepting RSVPs.', 400, 'MEETUP_NOT_APPROVED');
  }

  const existingIdx = meetup.rsvps.findIndex((r) => r.userId.equals(req.user._id));
  if (existingIdx >= 0) {
    meetup.rsvps[existingIdx].response = response;
    meetup.rsvps[existingIdx].updatedAt = new Date();
  } else {
    meetup.rsvps.push({ userId: req.user._id, response });
  }

  await meetup.save();
  const populated = await Meetup.findById(meetup._id)
    .populate('proposedBy', 'name role')
    .populate('rsvps.userId', 'name')
    .lean();

  res.json({ meetup: populated });
});

const deleteMeetup = asyncHandler(async (req, res) => {
  const meetup = await Meetup.findOne({ _id: req.params.meetupId, clubId: req.club._id });
  if (!meetup) {
    throw new AppError('Meetup not found.', 404, 'MEETUP_NOT_FOUND');
  }

  const isAllowed =
    meetup.proposedBy.equals(req.user._id) ||
    req.club.hostId.equals(req.user._id) ||
    req.user.role === 'admin';
  if (!isAllowed) {
    throw new AppError('Only the proposer, club host, or admin can remove this meetup.', 403, 'FORBIDDEN');
  }

  await meetup.deleteOne();
  await recordActivity({
    actor: req.user,
    action: 'MEETUP_REMOVED',
    targetType: 'Meetup',
    targetId: meetup._id,
    clubId: req.club._id,
    summary: `${req.user.name} removed meetup "${meetup.title}" from "${req.club.name}".`,
  });

  res.json({ message: 'Meetup removed.' });
});

module.exports = { listClubMeetups, proposeMeetup, rsvpMeetup, deleteMeetup };
