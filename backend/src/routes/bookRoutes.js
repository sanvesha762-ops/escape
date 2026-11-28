const router = require('express').Router();
const controller = require('../controllers/bookController');
const { authenticate } = require('../middleware/auth');

router.get('/', controller.listCatalogBooks);
router.get('/:id', controller.getBookById);
router.post('/', authenticate, controller.createManualBook);

module.exports = router;
