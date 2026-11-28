const Club = require('../models/Club');
const ClubBook = require('../models/ClubBook');
const ClubRequest = require('../models/ClubRequest');
const Membership = require('../models/Membership');
const Book = require('../models/Book');
const { recordActivity } = require('../services/activityService');
const { AppError, asyncHandler } = require('../utils/errors');

const listClubs = asyncHandler(async (req, res) => {
  const { genre } = req.query;
  const match = { archivedAt: null };
  if (genre && genre !== 'all') {
    match.genre = { $regex: new RegExp(`^${String(genre).trim()}$`, 'i') };
  }

  const clubs = await Club.aggregate([
    { $match: match },
    {
      $lookup: {
        from: 'memberships',
        let: { cid: '$_id' },
        pipeline: [
          { $match: { $expr: { $and: [{ $eq: ['$clubId', '$$cid'] }, { $eq: ['$status', 'approved'] }] } } },
          { $count: 'count' },
        ],
        as: 'memberStats',
      },
    },
    {
      $lookup: {
        from: 'clubbooks',
        localField: '_id',
        foreignField: 'clubId',
        as: 'books',
      },
    },
    {
      $lookup: {
        from: 'users',
        localField: 'hostId',
        foreignField: '_id',
        as: 'host',
      },
    },
    {
      $project: {
        name: 1,
        slug: 1,
        genre: 1,
        description: 1,
        glyph: 1,
        coverClass: 1,
        hostId: 1,
        isOfficialSeed: 1,
        createdAt: 1,
        hostName: { $ifNull: [{ $arrayElemAt: ['$host.name', 0] }, 'Club Host'] },
        memberCount: { $ifNull: [{ $arrayElemAt: ['$memberStats.count', 0] }, 0] },
        bookCount: { $size: '$books' },
      },
    },
    { $sort: { isOfficialSeed: -1, createdAt: 1 } },
  ]);

  let membershipMap = new Map();
  if (req.user) {
    const memberships = await Membership.find({ userId: req.user._id }).lean();
    membershipMap = new Map(memberships.map((m) => [m.clubId.toString(), m.status]));
  }

  const enriched = clubs.map((c) => ({
    ...c,
    id: c._id.toString(),
    myMembershipStatus:
      req.user && c.hostId.toString() === req.user._id.toString()
        ? 'approved'
        : membershipMap.get(c._id.toString()) || null,
  }));

  res.json({ clubs: enriched });
});

const getClubDetail = asyncHandler(async (req, res) => {
  const club = await Club.findOne({ _id: req.params.id, archivedAt: null }).populate('hostId', 'name email role bio').lean();
  if (!club) {
    throw new AppError('Club not found.', 404, 'CLUB_NOT_FOUND');
  }

  const clubBooks = await ClubBook.find({ clubId: club._id })
    .populate('bookId')
    .populate('addedBy', 'name')
    .sort({ createdAt: -1 })
    .lean();

  const memberCount = await Membership.countDocuments({ clubId: club._id, status: 'approved' });

  let myMembership = null;
  if (req.user) {
    myMembership = await Membership.findOne({ clubId: club._id, userId: req.user._id }).lean();
  }

  const isHost = req.user ? club.hostId._id.toString() === req.user._id.toString() : false;
  const isApprovedMember = Boolean(
    isHost ||
      req.user?.role === 'admin' ||
      (myMembership && myMembership.status === 'approved')
  );

  res.json({
    club: {
      ...club,
      id: club._id.toString(),
      memberCount,
    },
    booksOfClubs: clubBooks,
    viewerState: {
      isHost,
      isApprovedMember,
      membershipStatus: isHost ? 'approved' : myMembership?.status || null,
    },
  });
});

const updateClubDetails = asyncHandler(async (req, res) => {
  const { description, genre, glyph, coverClass } = req.body;
  if (description !== undefined) req.club.description = String(description).trim();
  if (genre !== undefined) req.club.genre = String(genre).trim();
  if (glyph !== undefined) req.club.glyph = String(glyph).trim();
  if (coverClass !== undefined) req.club.coverClass = coverClass;

  await req.club.save();
  await recordActivity({
    actor: req.user,
    action: 'CLUB_UPDATED',
    targetType: 'Club',
    targetId: req.club._id,
    clubId: req.club._id,
    summary: `${req.user.name} updated details for club "${req.club.name}".`,
  });

  res.json({ club: req.club });
});

const addClubBook = asyncHandler(async (req, res) => {
  const { bookId, manualBook, note = '', coverTheme } = req.body;

  let book;
  if (bookId) {
    book = await Book.findById(bookId);
    if (!book) throw new AppError('Catalog book not found.', 404, 'BOOK_NOT_FOUND');
  } else if (manualBook && manualBook.title && manualBook.author) {
    book = await Book.create({
      title: String(manualBook.title).trim(),
      author: String(manualBook.author).trim(),
      genre: String(manualBook.genre || req.club.genre).trim(),
      totalPages: Number(manualBook.totalPages) || 250,
      description: String(manualBook.description || '').trim(),
      kicker: String(manualBook.kicker || 'approved club book').trim(),
      coverTheme: coverTheme || manualBook.coverTheme || 'c1',
      isbn: String(manualBook.isbn || '').trim(),
      source: 'manual',
      createdBy: req.user._id,
    });
  } else {
    throw new AppError('Provide bookId or manualBook details.', 400, 'INVALID_BOOK_INPUT');
  }

  const existing = await ClubBook.findOne({ clubId: req.club._id, bookId: book._id });
  if (existing) {
    throw new AppError('This book is already on the Books of Clubs shelf.', 409, 'DUPLICATE_CLUB_BOOK');
  }

  const clubBook = await ClubBook.create({
    clubId: req.club._id,
    bookId: book._id,
    addedBy: req.user._id,
    note: String(note || '').trim(),
    coverTheme: coverTheme || book.coverTheme || 'c1',
  });

  await recordActivity({
    actor: req.user,
    action: 'CLUB_BOOK_ADDED',
    targetType: 'ClubBook',
    targetId: clubBook._id,
    clubId: req.club._id,
    summary: `${req.user.name} added "${book.title}" to "${req.club.name}".`,
  });

  const populated = await ClubBook.findById(clubBook._id)
    .populate('bookId')
    .populate('addedBy', 'name')
    .lean();

  res.status(201).json({ clubBook: populated });
});

const updateClubBook = asyncHandler(async (req, res) => {
  const clubBook = await ClubBook.findOne({
    _id: req.params.clubBookId,
    clubId: req.club._id,
  });
  if (!clubBook) {
    throw new AppError('Club book not found.', 404, 'CLUB_BOOK_NOT_FOUND');
  }

  const { note, coverTheme } = req.body;
  if (note !== undefined) clubBook.note = String(note).trim();
  if (coverTheme !== undefined) clubBook.coverTheme = coverTheme;

  await clubBook.save();
  const populated = await ClubBook.findById(clubBook._id)
    .populate('bookId')
    .populate('addedBy', 'name')
    .lean();

  res.json({ clubBook: populated });
});

const removeClubBook = asyncHandler(async (req, res) => {
  const clubBook = await ClubBook.findOne({
    _id: req.params.clubBookId,
    clubId: req.club._id,
  }).populate('bookId', 'title');
  if (!clubBook) {
    throw new AppError('Club book not found.', 404, 'CLUB_BOOK_NOT_FOUND');
  }

  const bookTitle = clubBook.bookId?.title || 'book';
  await clubBook.deleteOne();

  await recordActivity({
    actor: req.user,
    action: 'CLUB_BOOK_REMOVED',
    targetType: 'ClubBook',
    targetId: clubBook._id,
    clubId: req.club._id,
    summary: `${req.user.name} removed "${bookTitle}" from "${req.club.name}".`,
  });

  res.json({ message: 'Book removed from Books of Clubs.' });
});

const submitClubRequest = asyncHandler(async (req, res) => {
  const { name, genre, description } = req.body;
  if (!name || !genre || !description) {
    throw new AppError(
      'Proposed club name, genre, and short description are required.',
      400,
      'MISSING_FIELDS'
    );
  }

  const duplicateClub = await Club.findOne({
    name: { $regex: new RegExp(`^${String(name).trim()}$`, 'i') },
  });
  if (duplicateClub) {
    throw new AppError('A club with that name already exists.', 409, 'CLUB_EXISTS');
  }

  const request = await ClubRequest.create({
    requesterId: req.user._id,
    name: String(name).trim(),
    genre: String(genre).trim(),
    description: String(description).trim(),
  });

  await recordActivity({
    actor: req.user,
    action: 'CLUB_REQUEST_SUBMITTED',
    targetType: 'ClubRequest',
    targetId: request._id,
    summary: `${req.user.name} requested to host a new club "${request.name}" (${request.genre}).`,
  });

  res.status(201).json({
    message: 'Your club request has been sent to the admin portal.',
    request: {
      id: request._id,
      name: request.name,
      genre: request.genre,
      description: request.description,
      status: request.status,
      createdAt: request.createdAt,
    },
  });
});

const listMyClubRequests = asyncHandler(async (req, res) => {
  const requests = await ClubRequest.find({ requesterId: req.user._id })
    .select('name genre description status createdClubId createdAt')
    .sort({ createdAt: -1 })
    .lean();

  // Requirement: show the requester only Approved or Declined (or Pending); no rejection reason.
  res.json({ requests });
});

module.exports = {
  listClubs,
  getClubDetail,
  updateClubDetails,
  addClubBook,
  updateClubBook,
  removeClubBook,
  submitClubRequest,
  listMyClubRequests,
};
