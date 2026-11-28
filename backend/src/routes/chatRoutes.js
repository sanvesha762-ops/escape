const router = require('express').Router();
const controller = require('../controllers/chatController');
const { authenticate } = require('../middleware/auth');
const { uploadAttachment } = require('../middleware/upload');

router.use(authenticate);
router.get('/rooms', controller.listRooms);
router.get('/rooms/:roomId/participants', controller.listRoomParticipants);
router.get('/rooms/:roomId/messages', controller.getRoomMessages);
router.post('/rooms/:roomId/messages', uploadAttachment.array('attachments', 3), controller.sendMessage);
router.post('/rooms/:roomId/trade-offers', controller.sendGroupTradeOfferMessage);
router.patch('/messages/:messageId', controller.editMessage);
router.delete('/messages/:messageId', controller.deleteMessage);

module.exports = router;
