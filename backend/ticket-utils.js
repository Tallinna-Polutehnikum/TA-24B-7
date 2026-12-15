function parseShowtimeInput(title, date, time) {
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
    return { error: 'A movie title of 1 to 100 characters is required.' };
  }

  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: 'A valid screening date is required.' };
  }

  const showDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(showDate.getTime()) || showDate.toISOString().slice(0, 10) !== date) {
    return { error: 'A valid screening date is required.' };
  }

  if (typeof time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return { error: 'A valid screening time is required.' };
  }

  const [hours, minutes] = time.split(':').map(Number);
  return {
    title: title.trim(),
    showDate,
    startTime: new Date(Date.UTC(1970, 0, 1, hours, minutes)),
    endTime: new Date(Date.UTC(1970, 0, 1, hours + 2, minutes))
  };
}

function isSameTime(first, second) {
  return first.getUTCHours() === second.getUTCHours()
    && first.getUTCMinutes() === second.getUTCMinutes();
}

function isValidSeatSelection(seatNumbers, seatCount) {
  return Array.isArray(seatNumbers)
    && seatNumbers.length > 0
    && seatNumbers.every(seat => Number.isInteger(seat) && seat >= 1 && seat <= seatCount)
    && new Set(seatNumbers).size === seatNumbers.length;
}

module.exports = { parseShowtimeInput, isSameTime, isValidSeatSelection };
