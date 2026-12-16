const assert = require('node:assert/strict');
const test = require('node:test');
const {
  createTicketMessage,
  getSmtpOptions,
  isValidEmail,
  sendTicketConfirmation
} = require('./ticket-email');

test('validates ticket recipient email addresses', () => {
  assert.equal(isValidEmail('tickets@example.com'), true);
  assert.equal(isValidEmail('tickets+booking@example.co.uk'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('a@b'), false);
  assert.equal(isValidEmail(`a${'x'.repeat(145)}@b.com`), false);
});

test('builds a plain-text confirmation with the booked seats and total', () => {
  const message = createTicketMessage({
    name: 'Alex',
    email: 'alex@example.com',
    title: 'Example Film',
    date: '2026-12-20',
    time: '18:30',
    tickets: [{ seatNumber: 10 }, { seatNumber: 1 }],
    totalPrice: 16
  });

  assert.equal(message.to, 'alex@example.com');
  assert.equal(message.subject, 'Your Golden Cinema tickets');
  assert.match(message.text, /Hello Alex,/);
  assert.match(message.text, /Film: Example Film/);
  assert.ok(message.text.indexOf('Row 1, Seat 1') < message.text.indexOf('Row 2, Seat 2'));
  assert.match(message.text, /Total: €16/);
});

test('requires SMTP host and sender address', () => {
  assert.throws(() => getSmtpOptions({}), /SMTP_HOST and SMTP_FROM/);
});

test('does not silently claim delivery when SMTP is not configured', async () => {
  await assert.rejects(
    sendTicketConfirmation({}, {}),
    /SMTP_HOST and SMTP_FROM/
  );
});

test('validates SMTP port, security mode, and paired credentials', () => {
  const baseConfig = { SMTP_HOST: 'smtp.example.com', SMTP_FROM: 'cinema@example.com' };
  assert.equal(getSmtpOptions(baseConfig).port, 587);
  assert.equal(getSmtpOptions({ ...baseConfig, SMTP_PORT: '465', SMTP_SECURE: 'true' }).secure, true);
  assert.throws(() => getSmtpOptions({ ...baseConfig, SMTP_PORT: 'not-a-port' }), /SMTP_PORT/);
  assert.throws(() => getSmtpOptions({ ...baseConfig, SMTP_SECURE: 'yes' }), /SMTP_SECURE/);
  assert.throws(() => getSmtpOptions({ ...baseConfig, SMTP_USER: 'cinema' }), /both SMTP_USER and SMTP_PASS/);
});
