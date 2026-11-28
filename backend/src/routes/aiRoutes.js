const router = require('express').Router();
const controller = require('../controllers/aiController');
const { authenticate } = require('../middleware/auth');

router.get('/status', controller.aiStatus);
router.post('/discussion-prompts', authenticate, controller.createBookDiscussionPrompts);

module.exports = router;
