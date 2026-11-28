const router = require('express').Router();
const posts = require('../controllers/postController');
const meetups = require('../controllers/meetupController');
const { authenticate } = require('../middleware/auth');
const { requireApprovedMemberOrAdmin } = require('../middleware/roles');

router.get('/clubs/:clubId/posts', authenticate, requireApprovedMemberOrAdmin, posts.listClubPosts);
router.post('/clubs/:clubId/posts', authenticate, requireApprovedMemberOrAdmin, posts.createPost);
router.patch('/clubs/:clubId/posts/:postId', authenticate, requireApprovedMemberOrAdmin, posts.updatePost);
router.delete('/clubs/:clubId/posts/:postId', authenticate, requireApprovedMemberOrAdmin, posts.deletePost);
router.post('/clubs/:clubId/posts/:postId/comments', authenticate, requireApprovedMemberOrAdmin, posts.addComment);
router.patch('/clubs/:clubId/posts/:postId/comments/:commentId', authenticate, requireApprovedMemberOrAdmin, posts.updateComment);
router.delete('/clubs/:clubId/posts/:postId/comments/:commentId', authenticate, requireApprovedMemberOrAdmin, posts.deleteComment);

router.get('/clubs/:clubId/meetups', authenticate, requireApprovedMemberOrAdmin, meetups.listClubMeetups);
router.post('/clubs/:clubId/meetups', authenticate, requireApprovedMemberOrAdmin, meetups.proposeMeetup);
router.post('/clubs/:clubId/meetups/:meetupId/rsvp', authenticate, requireApprovedMemberOrAdmin, meetups.rsvpMeetup);
router.delete('/clubs/:clubId/meetups/:meetupId', authenticate, requireApprovedMemberOrAdmin, meetups.deleteMeetup);

module.exports = router;
