const assert = require('node:assert/strict');
const test = require('node:test');
const {
  parseShowtimeInput,
  isSameTime,
  isValidSeatSelection,
  isValidHoldToken
} = require('./ticket-utils');

test('parses a valid showtime into database date and time values', () => {
  const showtime = parseShowtimeInput('  Example Movie  ', '2026-12-08', '18:30');

  assert.equal(showtime.title, 'Example Movie');
  assert.equal(showtime.showDate.toISOString(), '2026-12-08T00:00:00.000Z');
  assert.equal(showtime.startTime.toISOString(), '1970-01-01T18:30:00.000Z');
  assert.equal(showtime.endTime.toISOString(), '1970-01-01T20:30:00.000Z');
});

test('rejects invalid movie titles, dates, and times', () => {
  assert.ok(parseShowtimeInput('', '2026-12-08', '18:00').error);
  assert.ok(parseShowtimeInput('x'.repeat(101), '2026-12-08', '18:00').error);
  assert.ok(parseShowtimeInput('Movie', '2026-02-30', '18:00').error);
  assert.ok(parseShowtimeInput('Movie', '2026-12-08', '24:00').error);
});

test('matches MySQL time values by hour and minute', () => {
  assert.equal(
    isSameTime(new Date('1970-01-01T18:30:00.000Z'), new Date('1970-01-01T18:30:00.000Z')),
    true
  );
  assert.equal(
    isSameTime(new Date('1970-01-01T18:30:00.000Z'), new Date('1970-01-01T18:31:00.000Z')),
    false
  );
});

test('only accepts non-empty, unique seat numbers within the hall', () => {
  assert.equal(isValidSeatSelection([1, 40], 40), true);
  assert.equal(isValidSeatSelection([], 40), false);
  assert.equal(isValidSeatSelection([3, 3], 40), false);
  assert.equal(isValidSeatSelection([41], 40), false);
  assert.equal(isValidSeatSelection([1.5], 40), false);
});

test('only accepts UUID v4 seat hold tokens', () => {
  assert.equal(isValidHoldToken('123e4567-e89b-42d3-a456-426614174000'), true);
  assert.equal(isValidHoldToken('not-a-token'), false);
  assert.equal(isValidHoldToken('123e4567-e89b-12d3-a456-426614174000'), false);
});
