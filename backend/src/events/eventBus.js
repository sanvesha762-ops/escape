const EventEmitter = require('events');

class EscapeEventBus extends EventEmitter {}

const eventBus = new EscapeEventBus();
eventBus.setMaxListeners(30);

const EVENTS = {
  CLUB_REQUEST_DECIDED: 'club.request.decided',
  MEMBERSHIP_REQUESTED: 'membership.requested',
  MEMBERSHIP_DECIDED: 'membership.decided',
  MEETUP_PROPOSED: 'meetup.proposed',
  MEETUP_DECIDED: 'meetup.decided',
  TRADE_OFFER_CREATED: 'trade.offer.created',
  TRADE_OFFER_ACCEPTED: 'trade.offer.accepted',
  TRADE_OFFER_DECLINED: 'trade.offer.declined',
  TRADE_CONFIRMATION_UPDATED: 'trade.confirmation.updated',
  TRADE_COMPLETED: 'trade.completed',
  TRADE_REPORTED: 'trade.reported',
};

module.exports = { eventBus, EVENTS };
