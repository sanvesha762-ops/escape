const router = require('express').Router();
const controller = require('../controllers/memberReportController');
const { authenticate } = require('../middleware/auth');
router.use(authenticate);
router.post('/', controller.createReport);
module.exports = router;
