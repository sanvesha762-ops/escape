const router = require('express').Router();
const clubs = require('../controllers/clubController');
const memberships = require('../controllers/membershipController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { requireClubHostOnly, requireClubHostOrAdmin, requireRole } = require('../middleware/roles');

router.get('/', optionalAuth, clubs.listClubs);
router.get('/requests/mine', authenticate, clubs.listMyClubRequests);
router.post('/requests', authenticate, clubs.submitClubRequest);
router.get('/:id', optionalAuth, clubs.getClubDetail);
router.patch('/:id', authenticate, requireClubHostOnly, clubs.updateClubDetails);
router.post('/:id/books', authenticate, requireClubHostOnly, clubs.addClubBook);
router.patch('/:id/books/:clubBookId', authenticate, requireClubHostOnly, clubs.updateClubBook);
router.delete('/:id/books/:clubBookId', authenticate, requireClubHostOnly, clubs.removeClubBook);
router.post('/:id/join', authenticate, memberships.requestToJoinClub);
router.get('/:id/members', authenticate, memberships.listClubMemberships);
router.patch('/:id/members/:membershipId/decision', authenticate, requireClubHostOrAdmin, memberships.decideMembership);
router.delete('/:id/members/:membershipId', authenticate, requireClubHostOrAdmin, memberships.removeMember);

module.exports = router;
