const Club = require('../models/Club');
const Membership = require('../models/Membership');
const { AppError, asyncHandler } = require('../utils/errors');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Requires role: ${allowedRoles.join(' or ')}.`,
          403,
          'FORBIDDEN'
        )
      );
    }
    next();
  };
}

const requireClubHostOnly = asyncHandler(async (req, res, next) => {
  const clubId = req.params.clubId || req.params.id;
  const club = await Club.findOne({ _id: clubId, archivedAt: null });
  if (!club) {
    throw new AppError('Club not found.', 404, 'CLUB_NOT_FOUND');
  }
  if (!club.hostId.equals(req.user._id)) {
    throw new AppError(
      'Only the host of this club can manage its details and club book shelf.',
      403,
      'HOST_ONLY'
    );
  }
  req.club = club;
  next();
});

const requireClubHostOrAdmin = asyncHandler(async (req, res, next) => {
  const clubId = req.params.clubId || req.params.id;
  const club = await Club.findOne({ _id: clubId, archivedAt: null });
  if (!club) {
    throw new AppError('Club not found.', 404, 'CLUB_NOT_FOUND');
  }
  const isHost = club.hostId.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isHost && !isAdmin) {
    throw new AppError(
      'Only the club host or an admin can perform this action.',
      403,
      'FORBIDDEN'
    );
  }
  req.club = club;
  req.isClubHost = isHost;
  next();
});

const requireApprovedMemberOrAdmin = asyncHandler(async (req, res, next) => {
  const clubId = req.params.clubId || req.params.id;
  const club = await Club.findOne({ _id: clubId, archivedAt: null });
  if (!club) {
    throw new AppError('Club not found.', 404, 'CLUB_NOT_FOUND');
  }

  if (req.user.role === 'admin' || club.hostId.equals(req.user._id)) {
    req.club = club;
    return next();
  }

  const membership = await Membership.findOne({
    clubId: club._id,
    userId: req.user._id,
    status: 'approved',
  });

  if (!membership) {
    throw new AppError(
      'You must be an approved member of this club to participate.',
      403,
      'MEMBERSHIP_REQUIRED'
    );
  }

  req.club = club;
  req.membership = membership;
  next();
});

module.exports = {
  requireRole,
  requireClubHostOnly,
  requireClubHostOrAdmin,
  requireApprovedMemberOrAdmin,
};
