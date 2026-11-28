const Post = require('../models/Post');
const { AppError, asyncHandler } = require('../utils/errors');

const listClubPosts = asyncHandler(async (req, res) => {
  const posts = await Post.find({ clubId: req.params.clubId })
    .populate('authorId', 'name role')
    .populate('bookId', 'title author')
    .populate('comments.authorId', 'name role')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ posts });
});

const createPost = asyncHandler(async (req, res) => {
  const { title, content, bookId } = req.body;
  if (!title || !content) {
    throw new AppError('Post title and content are required.', 400, 'MISSING_FIELDS');
  }

  const post = await Post.create({
    clubId: req.club._id,
    authorId: req.user._id,
    title: String(title).trim(),
    content: String(content).trim(),
    ...(bookId ? { bookId } : {}),
  });

  const populated = await Post.findById(post._id)
    .populate('authorId', 'name role')
    .populate('bookId', 'title author')
    .populate('comments.authorId', 'name role')
    .lean();

  res.status(201).json({ post: populated });
});

const updatePost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.postId, clubId: req.club._id });
  if (!post) {
    throw new AppError('Post not found.', 404, 'POST_NOT_FOUND');
  }
  if (!post.authorId.equals(req.user._id)) {
    throw new AppError('Members can only edit their own posts.', 403, 'FORBIDDEN');
  }

  const { title, content } = req.body;
  if (title !== undefined) post.title = String(title).trim();
  if (content !== undefined) post.content = String(content).trim();
  post.editedAt = new Date();
  await post.save();

  const populated = await Post.findById(post._id)
    .populate('authorId', 'name role')
    .populate('bookId', 'title author')
    .populate('comments.authorId', 'name role')
    .lean();

  res.json({ post: populated });
});

const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.postId, clubId: req.club._id });
  if (!post) {
    throw new AppError('Post not found.', 404, 'POST_NOT_FOUND');
  }
  if (!post.authorId.equals(req.user._id)) {
    throw new AppError('Members can only delete their own posts.', 403, 'FORBIDDEN');
  }

  await post.deleteOne();
  res.json({ message: 'Post deleted.' });
});

const addComment = asyncHandler(async (req, res) => {
  const { content } = req.body;
  if (!content || !String(content).trim()) {
    throw new AppError('Comment content is required.', 400, 'MISSING_CONTENT');
  }

  const post = await Post.findOne({ _id: req.params.postId, clubId: req.club._id });
  if (!post) {
    throw new AppError('Post not found.', 404, 'POST_NOT_FOUND');
  }

  post.comments.push({
    authorId: req.user._id,
    content: String(content).trim(),
  });
  await post.save();

  const populated = await Post.findById(post._id)
    .populate('authorId', 'name role')
    .populate('bookId', 'title author')
    .populate('comments.authorId', 'name role')
    .lean();

  res.status(201).json({ post: populated });
});

const updateComment = asyncHandler(async (req, res) => {
  const { content } = req.body;
  if (!content || !String(content).trim()) {
    throw new AppError('Comment content is required.', 400, 'MISSING_CONTENT');
  }

  const post = await Post.findOne({ _id: req.params.postId, clubId: req.club._id });
  if (!post) {
    throw new AppError('Post not found.', 404, 'POST_NOT_FOUND');
  }

  const comment = post.comments.id(req.params.commentId);
  if (!comment) {
    throw new AppError('Comment not found.', 404, 'COMMENT_NOT_FOUND');
  }
  if (!comment.authorId.equals(req.user._id)) {
    throw new AppError('Members can only edit their own comments.', 403, 'FORBIDDEN');
  }

  comment.content = String(content).trim();
  comment.editedAt = new Date();
  await post.save();

  const populated = await Post.findById(post._id)
    .populate('authorId', 'name role')
    .populate('bookId', 'title author')
    .populate('comments.authorId', 'name role')
    .lean();

  res.json({ post: populated });
});

const deleteComment = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.postId, clubId: req.club._id });
  if (!post) {
    throw new AppError('Post not found.', 404, 'POST_NOT_FOUND');
  }

  const comment = post.comments.id(req.params.commentId);
  if (!comment) {
    throw new AppError('Comment not found.', 404, 'COMMENT_NOT_FOUND');
  }
  if (!comment.authorId.equals(req.user._id)) {
    throw new AppError('Members can only delete their own comments.', 403, 'FORBIDDEN');
  }

  comment.deleteOne();
  await post.save();

  const populated = await Post.findById(post._id)
    .populate('authorId', 'name role')
    .populate('bookId', 'title author')
    .populate('comments.authorId', 'name role')
    .lean();

  res.json({ post: populated });
});

module.exports = {
  listClubPosts,
  createPost,
  updatePost,
  deletePost,
  addComment,
  updateComment,
  deleteComment,
};
