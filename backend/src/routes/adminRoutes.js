const router = require('express').Router();
const admin = require('../controllers/adminController');
const memberships = require('../controllers/membershipController');
const { authenticate } = require('../middleware/auth');
const { requireRole, requireClubHostOrAdmin } = require('../middleware/roles');

router.use(authenticate, requireRole('admin'));
router.get('/dashboard', admin.getAdminDashboard);
router.get('/clubs', admin.getAdminClubs);
router.delete('/clubs/:id', admin.archiveClub);
router.patch('/club-requests/:requestId/decision', admin.decideClubRequest);
router.patch('/meetups/:meetupId/decision', admin.decideMeetupProposal);
router.patch('/clubs/:id/members/:membershipId/decision', requireClubHostOrAdmin, memberships.decideMembership);
router.get('/trades/:offerId/chat', admin.reviewReportedTradeChat);
router.patch('/trade-reports/:reportId', admin.resolveTradeReport);

module.exports = router;
