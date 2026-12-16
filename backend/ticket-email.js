const nodemailer = require('nodemailer');

function isValidEmail(email) {
  return typeof email === 'string' &&
    email.length <= 150 &&
    /^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(email);
}

function getSmtpOptions(env = process.env) {
  const host = (env.SMTP_HOST || '').trim();
  const from = (env.SMTP_FROM || '').trim();
  if (!host || !from) {
    throw new Error('SMTP_HOST and SMTP_FROM must be configured in backend/.env.');
  }

  const port = env.SMTP_PORT ? Number(env.SMTP_PORT) : 587;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT must be a valid port number.');
  }

  const secureSetting = (env.SMTP_SECURE || 'false').toLowerCase();
  if (secureSetting !== 'true' && secureSetting !== 'false') {
    throw new Error('SMTP_SECURE must be either true or false.');
  }

  const user = (env.SMTP_USER || '').trim();
  const pass = env.SMTP_PASS || '';
  if (Boolean(user) !== Boolean(pass)) {
    throw new Error('Set both SMTP_USER and SMTP_PASS, or leave both empty.');
  }

  return {
    host,
    port,
    secure: secureSetting === 'true',
    ...(user ? { auth: { user, pass } } : {}),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000
  };
}

function createTicketMessage({ name, email, title, date, time, tickets, totalPrice }) {
  const seats = [...tickets]
    .sort((a, b) => a.seatNumber - b.seatNumber)
    .map(ticket => `Row ${Math.ceil(ticket.seatNumber / 8)}, Seat ${(ticket.seatNumber - 1) % 8 + 1}`)
    .join('\n');

  return {
    to: email,
    subject: 'Your Golden Cinema tickets',
    text: [
      `Hello ${name},`,
      '',
      'Your Golden Cinema ticket booking is confirmed.',
      `Film: ${title}`,
      `Screening: ${date} at ${time}`,
      'Seats:',
      seats,
      `Total: €${totalPrice}`,
      '',
      'Thank you for choosing Golden Cinema.'
    ].join('\n')
  };
}

async function sendTicketConfirmation(booking, env = process.env) {
  const transporter = nodemailer.createTransport(getSmtpOptions(env));
  try {
    await transporter.sendMail({
      from: env.SMTP_FROM.trim(),
      ...createTicketMessage(booking)
    });
  } finally {
    transporter.close();
  }
}

module.exports = { createTicketMessage, getSmtpOptions, isValidEmail, sendTicketConfirmation };
