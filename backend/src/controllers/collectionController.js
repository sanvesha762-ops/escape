const Book = require('../models/Book');
const PersonalCollection = require('../models/PersonalCollection');
const { AppError, asyncHandler } = require('../utils/errors');

const getMyBooks = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const query = { userId: req.user._id };
  if (status && status !== 'all') {
    query.status = status;
  }

  let items = await PersonalCollection.find(query)
    .populate('bookId')
    .sort({ updatedAt: -1 })
    .lean();

  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    items = items.filter((item) => {
      const b = item.bookId || {};
      return (
        String(b.title || '').toLowerCase().includes(term) ||
        String(b.author || '').toLowerCase().includes(term) ||
        String(b.genre || '').toLowerCase().includes(term)
      );
    });
  }

  // MongoDB Aggregation pipeline for user's reading tracker summary
  const statsAgg = await PersonalCollection.aggregate([
    { $match: { userId: req.user._id } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        pagesRead: { $sum: '$currentPage' },
      },
    },
  ]);

  const stats = {
    totalBooks: 0,
    totalPagesRead: 0,
    byStatus: {
      'Want to read': 0,
      'Currently reading': 0,
      Finished: 0,
      Paused: 0,
    },
  };

  for (const row of statsAgg) {
    stats.totalBooks += row.count;
    stats.totalPagesRead += row.pagesRead;
    stats.byStatus[row._id] = row.count;
  }

  res.json({ items, stats });
});

const addToMyBooks = asyncHandler(async (req, res) => {
  const {
    bookId,
    manualBook,
    status = 'Want to read',
    currentPage = 0,
    totalPages,
  } = req.body;

  let book;
  if (bookId) {
    book = await Book.findById(bookId);
    if (!book) {
      throw new AppError('Catalog book not found.', 404, 'BOOK_NOT_FOUND');
    }
  } else if (manualBook && manualBook.title && manualBook.author) {
    book = await Book.create({
      title: String(manualBook.title).trim(),
      author: String(manualBook.author).trim(),
      genre: String(manualBook.genre || 'Fiction').trim(),
      totalPages: Number(manualBook.totalPages) || 240,
      description: String(manualBook.description || '').trim(),
      kicker: String(manualBook.kicker || 'personal shelf pick').trim(),
      coverTheme: manualBook.coverTheme || 'c1',
      isbn: String(manualBook.isbn || '').trim(),
      source: 'manual',
      createdBy: req.user._id,
    });
  } else {
    throw new AppError(
      'Provide either a catalog bookId or manualBook details (title and author).',
      400,
      'INVALID_BOOK_INPUT'
    );
  }

  const existing = await PersonalCollection.findOne({
    userId: req.user._id,
    bookId: book._id,
  });
  if (existing) {
    throw new AppError('This book is already in My Books.', 409, 'ALREADY_IN_COLLECTION');
  }

  const effectiveTotalPages = Number(totalPages) || book.totalPages || 240;
  const effectiveCurrentPage =
    status === 'Finished' ? effectiveTotalPages : Math.max(0, Number(currentPage) || 0);

  const item = await PersonalCollection.create({
    userId: req.user._id,
    bookId: book._id,
    status,
    currentPage: effectiveCurrentPage,
    totalPages: effectiveTotalPages,
  });

  const populated = await PersonalCollection.findById(item._id).populate('bookId').lean();
  res.status(201).json({ item: populated });
});

const updateMyBook = asyncHandler(async (req, res) => {
  const item = await PersonalCollection.findById(req.params.id);
  if (!item) {
    throw new AppError('Collection entry not found.', 404, 'COLLECTION_ITEM_NOT_FOUND');
  }
  if (!item.userId.equals(req.user._id)) {
    throw new AppError('You can only update books on your own shelf.', 403, 'FORBIDDEN');
  }

  const { status, currentPage, totalPages, rating, review, privateNotes } = req.body;

  if (totalPages !== undefined) {
    item.totalPages = Number(totalPages);
  }
  if (status !== undefined) {
    item.status = status;
  }
  if (currentPage !== undefined) {
    item.currentPage = Number(currentPage);
  }
  if (status === 'Finished' && currentPage === undefined) {
    item.currentPage = item.totalPages;
  }
  if (rating !== undefined) {
    item.rating = rating === null || rating === '' ? null : Number(rating);
  }
  if (review !== undefined) {
    item.review = String(review);
  }
  if (privateNotes !== undefined) {
    item.privateNotes = String(privateNotes);
  }

  await item.save();
  const populated = await PersonalCollection.findById(item._id).populate('bookId').lean();
  res.json({ item: populated });
});

const addPrivateQuote = asyncHandler(async (req, res) => {
  const item = await PersonalCollection.findById(req.params.id);
  if (!item) {
    throw new AppError('Collection entry not found.', 404, 'COLLECTION_ITEM_NOT_FOUND');
  }
  if (!item.userId.equals(req.user._id)) {
    throw new AppError('You can only add quotes to your own shelf.', 403, 'FORBIDDEN');
  }

  const { text, page } = req.body;
  if (!text || !String(text).trim()) {
    throw new AppError('Quote text is required.', 400, 'MISSING_QUOTE');
  }

  item.privateQuotes.push({
    text: String(text).trim(),
    page: page ? Number(page) : null,
  });

  await item.save();
  const populated = await PersonalCollection.findById(item._id).populate('bookId').lean();
  res.status(201).json({ item: populated });
});

const deletePrivateQuote = asyncHandler(async (req, res) => {
  const item = await PersonalCollection.findById(req.params.id);
  if (!item) {
    throw new AppError('Collection entry not found.', 404, 'COLLECTION_ITEM_NOT_FOUND');
  }
  if (!item.userId.equals(req.user._id)) {
    throw new AppError('You can only delete quotes from your own shelf.', 403, 'FORBIDDEN');
  }

  const quote = item.privateQuotes.id(req.params.quoteId);
  if (!quote) {
    throw new AppError('Quote not found.', 404, 'QUOTE_NOT_FOUND');
  }
  quote.deleteOne();
  await item.save();

  const populated = await PersonalCollection.findById(item._id).populate('bookId').lean();
  res.json({ item: populated });
});

const removeFromMyBooks = asyncHandler(async (req, res) => {
  const item = await PersonalCollection.findById(req.params.id);
  if (!item) {
    throw new AppError('Collection entry not found.', 404, 'COLLECTION_ITEM_NOT_FOUND');
  }
  if (!item.userId.equals(req.user._id)) {
    throw new AppError('You can only remove books from your own shelf.', 403, 'FORBIDDEN');
  }
  await item.deleteOne();
  res.json({ message: 'Removed from My Books.' });
});

module.exports = {
  getMyBooks,
  addToMyBooks,
  updateMyBook,
  addPrivateQuote,
  deletePrivateQuote,
  removeFromMyBooks,
};
