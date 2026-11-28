const router = require('express').Router();
const controller = require('../controllers/collectionController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/me', controller.getMyBooks);
router.post('/me', controller.addToMyBooks);
router.patch('/:id', controller.updateMyBook);
router.delete('/:id', controller.removeFromMyBooks);
router.post('/:id/quotes', controller.addPrivateQuote);
router.delete('/:id/quotes/:quoteId', controller.deletePrivateQuote);

module.exports = router;
