const router = require('express').Router();
const controller = require('../controllers/tradeController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/listings', controller.listTradeListings);
router.post('/listings', controller.createTradeListing);
router.patch('/listings/:id/close', controller.closeTradeListing);
router.get('/offers/mine', controller.listMyTradeOffers);
router.post('/offers', controller.createTradeOffer);
router.patch('/offers/:offerId/decision', controller.respondToTradeOffer);
router.post('/offers/:offerId/confirm', controller.confirmTradeCompleted);
router.post('/offers/:offerId/report', controller.reportTradeProblem);

module.exports = router;
