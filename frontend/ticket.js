document.addEventListener('DOMContentLoaded', () => {
  const get = id => document.getElementById(id);
  const movieInfo = get('movie-info');
  const date = get('date');
  const time = get('time');
  const seats = get('seats');
  const message = get('message');
  const paymentButton = get('continue-to-payment');
  let movie;
  let pendingBooking;

  try {
    movie = JSON.parse(localStorage.getItem('selectedMovie') || 'null');
    pendingBooking = JSON.parse(sessionStorage.getItem('pendingTicket') || 'null');
  } catch {
    movie = null;
    pendingBooking = null;
  }

  if (!movie || typeof movie.title !== 'string' || !movie.title.trim()) {
    movieInfo.textContent = 'No movie selected. Return to the movie list to choose a movie.';
    paymentButton.disabled = true;
    return;
  }

  movieInfo.textContent = movie.title;
  let resumableBooking = pendingBooking &&
    pendingBooking.title === movie.title.trim() &&
    typeof pendingBooking.date === 'string' &&
    typeof pendingBooking.time === 'string' &&
    Array.isArray(pendingBooking.seatNumbers) &&
    isValidHoldToken(pendingBooking.holdToken) &&
    Date.parse(pendingBooking.holdExpiresAt) > Date.now()
    ? pendingBooking
    : null;
  const today = new Date();
  const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  date.value = resumableBooking?.date || todayValue;
  if (resumableBooking && /^\d{2}:\d{2}$/.test(resumableBooking.time)) {
    time.value = resumableBooking.time;
  }

  const dateOptions = get('date-options');
  const monthSelect = get('month');

  monthSelect.innerHTML = Array.from({ length: 12 }, (_, index) => {
    const monthDate = new Date(today.getFullYear(), today.getMonth() + index, 1);
    const value = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
    const label = monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    return `<option value="${value}">${label}</option>`;
  }).join('');
  if (resumableBooking) {
    const pendingMonth = resumableBooking.date.slice(0, 7);
    if ([...monthSelect.options].some(option => option.value === pendingMonth)) {
      monthSelect.value = pendingMonth;
    } else {
      resumableBooking = null;
      date.value = todayValue;
    }
  }

  function renderDates(monthValue, preferredDate = '') {
    const [year, month] = monthValue.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    let firstAvailableDay = 1;
    if (year === today.getFullYear() && month === today.getMonth() + 1) {
      firstAvailableDay = today.getDate();
    }

    dateOptions.innerHTML = Array.from({ length: daysInMonth }, (_, index) => index + 1)
      .filter(day => day >= firstAvailableDay)
      .map((day, index) => {
        const optionDate = new Date(year, month - 1, day);
        const value = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const weekday = optionDate.toLocaleDateString('en-US', { weekday: 'short' });
        const isSelected = value === preferredDate || (!preferredDate && index === 0);
        return `<button type="button" class="date-option${isSelected ? ' selected' : ''}" data-date="${value}" aria-pressed="${isSelected}">
          <strong>${day}</strong>
          <span>${weekday}</span>
        </button>`;
      }).join('');

    const selectedDay = dateOptions.querySelector('.date-option');
    if (selectedDay) {
      date.value = selectedDay.dataset.date;
    }
  }

  renderDates(monthSelect.value, resumableBooking?.date || '');

  seats.innerHTML = Array.from({ length: 40 }, (_, index) => {
    const row = Math.floor(index / 8) + 1;
    const number = index % 8 + 1;
    return `<button type="button" class="seat" data-seat="${index + 1}" aria-label="Row ${row}, seat ${number}" aria-pressed="false">${number}</button>`;
  }).join('');

  let selected = new Set();
  let occupied = new Set();
  let held = new Set();
  let price = 8;
  let loading = false;
  let failed = false;
  let requestId = 0;

  function render() {
    for (const button of seats.children) {
      const number = Number(button.dataset.seat);
      button.classList.toggle('occupied', occupied.has(number));
      button.classList.toggle('held', held.has(number));
      button.classList.toggle('selected', selected.has(number));
      button.disabled = loading || failed || occupied.has(number) || held.has(number);
      button.title = held.has(number) ? 'Temporarily held for another checkout' : '';
      const row = Math.ceil(number / 8);
      const seatNumber = (number - 1) % 8 + 1;
      button.setAttribute('aria-label',
        `Row ${row}, seat ${seatNumber}${held.has(number) ? ', held for payment' : occupied.has(number) ? ', occupied' : ''}`);
      button.setAttribute('aria-pressed', String(selected.has(number)));
    }

    get('selected-seats').textContent = [...selected].sort((a, b) => a - b)
      .map(number => `Row ${Math.ceil(number / 8)}, Seat ${(number - 1) % 8 + 1}`).join(', ') || 'None';
    get('price').textContent = String(selected.size * price);
  }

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

  async function loadSeats() {
    const currentRequest = ++requestId;
    loading = true;
    selected.clear();
    occupied.clear();
    held.clear();
    paymentButton.disabled = true;
    render();
    message.textContent = 'Checking seat availability...';

    const query = new URLSearchParams({ title: movie.title.trim(), date: date.value, time: time.value });
    const ownsCurrentHold = resumableBooking &&
      resumableBooking.date === date.value && resumableBooking.time === time.value;
    if (ownsCurrentHold) query.set('holdToken', resumableBooking.holdToken);
    try {
      const result = await request(`/api/tickets/seats?${query}`);
      if (currentRequest !== requestId) return;
      occupied = new Set(result.occupiedSeats);
      held = new Set(result.heldSeats || []);
      if (ownsCurrentHold) {
        selected = new Set(result.ownHeldSeats || []);
        if (!selected.size) {
          resumableBooking = null;
          sessionStorage.removeItem('pendingTicket');
          message.textContent = 'Your 15-minute seat hold expired. Select your seats again.';
        }
      }
      price = Number(result.price);
      failed = false;
      if (selected.size) message.textContent = 'Your seats are still held for payment.';
      else if (message.textContent === 'Checking seat availability...') message.textContent = '';
    } catch (error) {
      if (currentRequest === requestId) {
        failed = true;
        message.textContent = error.message;
      }
    } finally {
      if (currentRequest === requestId) {
        loading = false;
        paymentButton.disabled = false;
        render();
      }
    }
  }

  function continueToPayment() {
    if (!selected.size) {
      message.textContent = 'Select at least one available seat.';
      return;
    }

    if (!window.crypto || typeof window.crypto.randomUUID !== 'function') {
      message.textContent = 'Secure seat holds are not supported in this browser.';
      return;
    }

    const reusingHold = Boolean(resumableBooking &&
      resumableBooking.date === date.value && resumableBooking.time === time.value);
    const holdToken = reusingHold ? resumableBooking.holdToken : window.crypto.randomUUID();
    const booking = {
      title: movie.title.trim(),
      date: date.value,
      time: time.value,
      seatNumbers: [...selected].sort((a, b) => a - b),
      price,
      holdToken
    };

    try {
      if (!reusingHold) sessionStorage.setItem('pendingTicket', JSON.stringify(booking));
    } catch {
      message.textContent = 'Could not save your selection for checkout. Please try again.';
      return;
    }

    paymentButton.disabled = true;
    message.textContent = 'Holding your seats for 15 minutes...';
    request('/api/tickets/holds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(booking)
    }).then(result => {
      booking.holdExpiresAt = result.expiresAt;
      sessionStorage.setItem('pendingTicket', JSON.stringify(booking));
      window.location.href = 'payment.html';
    }).catch(async error => {
      message.textContent = error.message || 'Could not hold your seats. Please try again.';
      if (error.status === 409) {
        const errorMessage = message.textContent;
        await loadSeats();
        message.textContent = errorMessage;
      }
      if (!reusingHold) sessionStorage.removeItem('pendingTicket');
      paymentButton.disabled = false;
    });
  }

  function isValidHoldToken(token) {
    return typeof token === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token);
  }

  seats.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const number = Number(button.dataset.seat);
    selected.has(number) ? selected.delete(number) : selected.add(number);
    render();
  });
  get('date-options').addEventListener('click', event => {
    const button = event.target.closest('.date-option');
    if (!button) return;
    date.value = button.dataset.date;
    for (const option of get('date-options').children) {
      const selectedDate = option === button;
      option.classList.toggle('selected', selectedDate);
      option.setAttribute('aria-pressed', String(selectedDate));
    }
    loadSeats();
  });
  monthSelect.addEventListener('change', () => {
    renderDates(monthSelect.value);
    loadSeats();
  });
  time.addEventListener('change', loadSeats);
  paymentButton.addEventListener('click', continueToPayment);
  loadSeats();
});
