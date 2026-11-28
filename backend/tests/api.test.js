const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const { authenticate } = require('../src/middleware/auth');

test('health route returns the API service status', () => {
  const route = app._router.stack.find((layer) => layer.route?.path === '/api/health');
  assert.ok(route, 'health route should be registered');
  let payload;
  route.route.stack[0].handle({}, { json(value) { payload = value; return this; } });
  assert.equal(payload.status, 'ok');
  assert.equal(payload.service, 'escape-api');
  assert.ok(Number.isNaN(Date.parse(payload.time)) === false);
});

test('authentication middleware rejects a missing bearer token', async () => {
  const middlewareError = await new Promise((resolve) => {
    authenticate({ headers: {} }, {}, (error) => resolve(error));
  });
  assert.equal(middlewareError.statusCode, 401);
  assert.equal(middlewareError.code, 'UNAUTHORIZED');
});
