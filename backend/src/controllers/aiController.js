const Book = require('../models/Book');
const { getAiStatus, generateDiscussionPrompts } = require('../services/aiService');
const { AppError, asyncHandler } = require('../utils/errors');

const aiStatus = asyncHandler(async (req, res) => {
  res.json(getAiStatus());
});

const createBookDiscussionPrompts = asyncHandler(async (req, res) => {
  const { bookId, title, author, genre, description } = req.body;

  let bookData = { title, author, genre, description };
  if (bookId) {
    const book = await Book.findById(bookId).lean();
    if (!book) {
      throw new AppError('Book not found.', 404, 'BOOK_NOT_FOUND');
    }
    bookData = {
      title: book.title,
      author: book.author,
      genre: book.genre,
      description: book.description,
    };
  }

  if (!bookData.title) {
    throw new AppError('Provide a bookId or book title.', 400, 'MISSING_BOOK');
  }

  const result = await generateDiscussionPrompts(bookData);
  res.json({
    book: { title: bookData.title, author: bookData.author },
    ...result,
  });
});

module.exports = { aiStatus, createBookDiscussionPrompts };
