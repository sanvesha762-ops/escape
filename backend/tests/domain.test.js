const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Book = require('../src/models/Book');
const User = require('../src/models/User');
const PersonalCollection = require('../src/models/PersonalCollection');
const Meetup = require('../src/models/Meetup');
const TradeOffer = require('../src/models/TradeOffer');
const { slugify } = require('../src/utils/slugify');
const { hashToken, parseDurationMs } = require('../src/services/tokenService');
const { validateProductionConfig } = require('../src/config/validate');

test('slugifies readable names for URL paths', () => {
  assert.equal(slugify(' The Shadow Left Behind! '), 'the-shadow-left-behind');
});

test('stores a one-way token digest and parses expiry durations', () => {
  assert.equal(hashToken('sample-refresh-token').length, 64);
  assert.notEqual(hashToken('sample-refresh-token'), 'sample-refresh-token');
  assert.equal(parseDurationMs('15m'), 900000);
  assert.equal(parseDurationMs('2d'), 172800000);
});

test('validates required book catalog metadata and page counts', async () => {
  const missing = new Book({ title: 'A book' });
  await assert.rejects(missing.validate(), (error) => Boolean(error.errors.author && error.errors.totalPages));
  const invalid = new Book({ title: 'A book', author: 'A Reader', genre: 'Mystery', totalPages: 0 });
  await assert.rejects(invalid.validate(), (error) => Boolean(error.errors.totalPages));
});

test('prevents public account roles outside reader, host, and admin', async () => {
  const user = new User({ name: 'Test Reader', email: 'reader@example.test', passwordHash: 'hash', role: 'superadmin' });
  await assert.rejects(user.validate(), (error) => Boolean(error.errors.role));
  const safe = new User({ _id: new mongoose.Types.ObjectId(), name: 'Test Reader', email: 'reader@example.test', passwordHash: 'secret-hash', role: 'reader' }).toSafeObject();
  assert.equal(safe.passwordHash, undefined);
  assert.equal(safe.refreshTokens, undefined);
});

test('rejects reading progress beyond the total page count', async () => {
  const entry = new PersonalCollection({
    userId: new mongoose.Types.ObjectId(), bookId: new mongoose.Types.ObjectId(),
    totalPages: 100, currentPage: 101,
  });
  await assert.rejects(entry.validate(), (error) => error.message.includes('Current page cannot exceed total pages'));
});

test('requires meeting details that match the online or offline format', async () => {
  const online = new Meetup({
    clubId: new mongoose.Types.ObjectId(), proposedBy: new mongoose.Types.ObjectId(),
    title: 'Online reading hour', scheduledAt: new Date(Date.now() + 86400000), mode: 'online',
  });
  await assert.rejects(online.validate(), (error) => Boolean(error.errors.meetingLink));
  const offline = new Meetup({
    clubId: new mongoose.Types.ObjectId(), proposedBy: new mongoose.Types.ObjectId(),
    title: 'Bookshop meetup', scheduledAt: new Date(Date.now() + 86400000), mode: 'offline',
  });
  await assert.rejects(offline.validate(), (error) => Boolean(error.errors.location));
});

test('prevents creating a trade offer to yourself', async () => {
  const userId = new mongoose.Types.ObjectId();
  const offer = new TradeOffer({
    initiatorId: userId, recipientId: userId,
    requestedBookId: new mongoose.Types.ObjectId(), offeredBookId: new mongoose.Types.ObjectId(),
  });
  await assert.rejects(offer.validate(), (error) => error.errors.recipientId?.message.includes('Cannot create a trade offer with yourself'));
});

test('requires strong secrets, a database, and HTTPS origins in production', () => {
  const production = { nodeEnv: 'production' };
  assert.throws(() => validateProductionConfig(production, {}), /Production configuration is incomplete/);
  assert.doesNotThrow(() => validateProductionConfig(production, {
    JWT_ACCESS_SECRET: 'a'.repeat(40), JWT_REFRESH_SECRET: 'b'.repeat(40),
    MONGODB_URI: 'mongodb+srv://example.invalid/db', CLIENT_ORIGIN: 'https://escape.example',
  }));
  assert.throws(() => validateProductionConfig(production, {
    JWT_ACCESS_SECRET: 'same-secret'.repeat(4), JWT_REFRESH_SECRET: 'same-secret'.repeat(4),
    MONGODB_URI: 'mongodb+srv://example.invalid/db', CLIENT_ORIGIN: 'https://escape.example',
  }), /distinct access and refresh secrets/);
  assert.doesNotThrow(() => validateProductionConfig({ nodeEnv: 'development' }, {}));
});
