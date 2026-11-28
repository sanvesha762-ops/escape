const Book = require('../models/Book');
const { AppError, asyncHandler } = require('../utils/errors');

const listCatalogBooks = asyncHandler(async (req, res) => {
  const { q = '', genre = '', limit = 30 } = req.query;
  const filter = {};

  if (genre && genre !== 'all') {
    filter.genre = { $regex: new RegExp(`^${String(genre).trim()}$`, 'i') };
  }

  const search = String(q).trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { author: regex }, { genre: regex }];
  }

  const parsedLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
  const books = await Book.find(filter)
    .sort({ source: 1, title: 1 })
    .limit(parsedLimit)
    .lean();

  res.json({ books });
});

const getBookById = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).lean();
  if (!book) {
    throw new AppError('Book not found.', 404, 'BOOK_NOT_FOUND');
  }
  res.json({ book });
});

const createManualBook = asyncHandler(async (req, res) => {
  const { title, author, genre, totalPages, description, kicker, coverTheme, isbn } = req.body;
  if (!title || !author || !genre) {
    throw new AppError('Title, author, and genre are required.', 400, 'MISSING_FIELDS');
  }

  const book = await Book.create({
    title: String(title).trim(),
    author: String(author).trim(),
    genre: String(genre).trim(),
    totalPages: Number(totalPages) || 240,
    description: description ? String(description).trim() : '',
    kicker: kicker ? String(kicker).trim() : `a ${String(genre).trim().toLowerCase()}`,
    coverTheme: coverTheme || 'c1',
    isbn: isbn ? String(isbn).trim() : '',
    source: 'manual',
    createdBy: req.user._id,
  });

  res.status(201).json({ book });
});

module.exports = { listCatalogBooks, getBookById, createManualBook };
