document.addEventListener('DOMContentLoaded', () => {
  const get = id => document.getElementById(id);
  const form = get('payment-form');
  const button = get('pay-button');
  const message = get('payment-message');
  let booking;
  let countdownTimer;

  try {
    const movie = JSON.parse(localStorage.getItem('selectedMovie') || 'null');
    booking = JSON.parse(sessionStorage.getItem('pendingTicket') || 'null');
    const validSeats = booking && Array.isArray(booking.seatNumbers) &&
      booking.seatNumbers.length > 0 &&
      booking.seatNumbers.every(seat => Number.isInteger(seat) && seat >= 1 && seat <= 40) &&
      new Set(booking.seatNumbers).size === booking.seatNumbers.length;

    if (!movie || typeof movie.title !== 'string' || !booking ||
      typeof booking.title !== 'string' || booking.title !== movie.title.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(booking.date) ||
      !/^\d{2}:\d{2}$/.test(booking.time) ||
      typeof booking.holdToken !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(booking.holdToken) ||
      !Number.isFinite(Date.parse(booking.holdExpiresAt)) ||
      Date.parse(booking.holdExpiresAt) <= Date.now() ||
      !Number.isFinite(booking.price) || booking.price <= 0 || !validSeats) {
      throw new Error('Your ticket selection is missing or invalid. Return to seat selection and try again.');
    }

    get('summary-movie').textContent = booking.title;
    get('summary-screening').textContent =
      `${new Date(`${booking.date}T00:00:00`).toLocaleDateString()} at ${booking.time}`;
    const seatSummary = get('summary-seats');
    seatSummary.classList.add('held-seat-list');
    for (const seat of [...booking.seatNumbers].sort((a, b) => a - b)) {
      const chip = document.createElement('span');
      chip.className = 'held-seat-chip';
      chip.textContent = `Row ${Math.ceil(seat / 8)}, Seat ${(seat - 1) % 8 + 1}`;
      seatSummary.append(chip);
    }
    get('summary-total').textContent = String(booking.seatNumbers.length * booking.price);
  } catch (error) {
    message.textContent = error.message || 'Could not load your ticket selection.';
    form.hidden = true;
    button.disabled = true;
    return;
  }

  function updateHoldCountdown() {
    const secondsLeft = Math.max(0, Math.ceil((Date.parse(booking.holdExpiresAt) - Date.now()) / 1000));
    if (secondsLeft === 0) {
      clearInterval(countdownTimer);
      sessionStorage.removeItem('pendingTicket');
      form.reset();
      form.hidden = true;
      button.disabled = true;
      message.textContent = 'Your 15-minute seat hold expired. Return to seat selection to choose seats again.';
      return false;
    }

    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;
    get('hold-countdown').textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    return true;
  }

  if (!updateHoldCountdown()) return;
  countdownTimer = setInterval(updateHoldCountdown, 1000);

  async function request(url, options) {
    let response;
    try {
      response = await fetch(url, options);
    } catch (error) {
      throw new Error(`Could not reach the cinema API: ${error.message} Start the backend and open the app at http://localhost:3000.`);
    }

    if (!(response.headers.get('content-type') || '').includes('application/json')) {
      throw new Error('The cinema API returned a web page instead of JSON. Start the backend and open the app at http://localhost:3000.');
    }

    const result = await response.json();
    if (!response.ok) {
      throw Object.assign(new Error(result.error || 'Request failed.'), { status: response.status });
    }
    return result;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!updateHoldCountdown()) return;
    const cardName = get('card-name');
    const cardNumber = get('card-number');
    const cardExpiry = get('card-expiry');
    const cardCvc = get('card-cvc');

    if (!cardName.value.trim()) {
      message.textContent = 'Enter the name on the card.';
      cardName.focus();
      return;
    }

    const customerEmail = get('customer-email');
    const email = customerEmail.value.trim();
    if (!customerEmail.validity.valid || email.length > 150) {
      message.textContent = 'Enter a valid email address to receive your tickets.';
      customerEmail.focus();
      return;
    }

    const digits = cardNumber.value.replace(/\D/g, '');
    if (digits.length < 16 || digits.length > 19) {
      message.textContent = 'Enter a valid card number.';
      cardNumber.focus();
      return;
    }

    const expiryMatch = cardExpiry.value.match(/^(\d{2})\/(\d{2})$/);
    if (!expiryMatch) {
      message.textContent = 'Enter the expiry date as MM/YY.';
      cardExpiry.focus();
      return;
    }
    const month = Number(expiryMatch[1]);
    const year = 2000 + Number(expiryMatch[2]);
    const now = new Date();
    if (month < 1 || month > 12 || year < now.getFullYear() ||
      (year === now.getFullYear() && month < now.getMonth() + 1)) {
      message.textContent = 'Enter a valid, unexpired card.';
      cardExpiry.focus();
      return;
    }

    if (!/^\d{3,4}$/.test(cardCvc.value)) {
      message.textContent = 'Enter a valid CVC.';
      cardCvc.focus();
      return;
    }

    button.disabled = true;
    message.textContent = 'Saving your tickets...';
    try {
      const result = await request('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: booking.title,
          date: booking.date,
          time: booking.time,
          seatNumbers: [...booking.seatNumbers].sort((a, b) => a - b),
          holdToken: booking.holdToken,
          customerName: cardName.value.trim(),
          customerEmail: email
        })
      });
      sessionStorage.removeItem('pendingTicket');
      clearInterval(countdownTimer);
      form.reset();
      const bookingMessage = `Tickets saved for ${result.tickets.length} seat(s). Total: €${result.totalPrice}.`;
      message.textContent = result.emailSent
        ? `${bookingMessage} Confirmation sent to ${email}.`
        : `${bookingMessage} ${result.emailError || 'The confirmation email could not be sent.'}`;
      form.hidden = true;
    } catch (error) {
      message.textContent = error.message;
      if (error.status === 409) {
        sessionStorage.removeItem('pendingTicket');
        clearInterval(countdownTimer);
        form.reset();
        form.hidden = true;
      }
      if (error.status !== 409) {
        button.disabled = false;
      }
    }
  });

  get('card-number').addEventListener('input', event => {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 19);
    event.target.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  });
  get('card-expiry').addEventListener('input', event => {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 4);
    event.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  });
  get('card-cvc').addEventListener('input', event => {
    event.target.value = event.target.value.replace(/\D/g, '').slice(0, 4);
  });
});
