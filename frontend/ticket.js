document.addEventListener('DOMContentLoaded', () => {
  const get = id => document.getElementById(id);
  const movieInfo = get('movie-info');
  const date = get('date');
  const time = get('time');
  const seats = get('seats');
  const message = get('message');
  const buyButton = get('buy-ticket');
  const cardName = get('card-name');
  const cardNumber = get('card-number');
  const cardExpiry = get('card-expiry');
  const cardCvc = get('card-cvc');
  let movie;

  try {
    movie = JSON.parse(localStorage.getItem('selectedMovie') || 'null');
  } catch {
    movie = null;
  }

  if (!movie || typeof movie.title !== 'string' || !movie.title.trim()) {
    movieInfo.textContent = 'No movie selected. Return to the movie list to choose a movie.';
    buyButton.disabled = true;
    return;
  }

  movieInfo.textContent = movie.title;
  const today = new Date();
  const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  date.value = todayValue;

  const dateOptions = get('date-options');
  const monthSelect = get('month');

  monthSelect.innerHTML = Array.from({ length: 12 }, (_, index) => {
    const monthDate = new Date(today.getFullYear(), today.getMonth() + index, 1);
    const value = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
    const label = monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    return `<option value="${value}">${label}</option>`;
  }).join('');

  function renderDates(monthValue) {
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
        return `<button type="button" class="date-option${index === 0 ? ' selected' : ''}" data-date="${value}" aria-pressed="${index === 0}">
          <strong>${day}</strong>
          <span>${weekday}</span>
        </button>`;
      }).join('');

    const selectedDay = dateOptions.querySelector('.date-option');
    if (selectedDay) {
      date.value = selectedDay.dataset.date;
    }
  }

  renderDates(monthSelect.value);

  seats.innerHTML = Array.from({ length: 40 }, (_, index) => {
    const row = Math.floor(index / 8) + 1;
    const number = index % 8 + 1;
    return `<button type="button" class="seat" data-seat="${index + 1}" aria-label="Row ${row}, seat ${number}" aria-pressed="false">${number}</button>`;
  }).join('');

  let selected = new Set();
  let occupied = new Set();
  let price = 8;
  let loading = false;
  let failed = false;
  let requestId = 0;

  function render() {
    for (const button of seats.children) {
      const number = Number(button.dataset.seat);
      button.classList.toggle('occupied', occupied.has(number));
      button.classList.toggle('selected', selected.has(number));
      button.disabled = loading || failed || occupied.has(number);
      button.setAttribute('aria-pressed', String(selected.has(number)));
    }

    get('selected-seats').textContent = [...selected].sort((a, b) => a - b)
      .map(number => `Row ${Math.ceil(number / 8)}, Seat ${(number - 1) % 8 + 1}`).join(', ') || 'None';
    get('price').textContent = String(selected.size * price);
  }

  async function request(url, options) {
    const response = await fetch(url, options);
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
    render();
    message.textContent = 'Checking seat availability...';

    const query = new URLSearchParams({ title: movie.title.trim(), date: date.value, time: time.value });
    try {
      const result = await request(`/api/tickets/seats?${query}`);
      if (currentRequest !== requestId) return;
      occupied = new Set(result.occupiedSeats);
      price = Number(result.price);
      failed = false;
      message.textContent = '';
    } catch (error) {
      if (currentRequest === requestId) {
        failed = true;
        message.textContent = error.message;
      }
    } finally {
      if (currentRequest === requestId) {
        loading = false;
        render();
      }
    }
  }

  async function buyTickets() {
    if (!selected.size) {
      message.textContent = 'Select at least one available seat.';
      return;
    }
    if (!cardName.value.trim()) {
      message.textContent = 'Enter the name on the card.';
      cardName.focus();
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

    buyButton.disabled = true;
    message.textContent = 'Saving your tickets...';
    try {
      const result = await request('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: movie.title.trim(),
          date: date.value,
          time: time.value,
          seatNumbers: [...selected].sort((a, b) => a - b)
        })
      });
      selected.clear();
      await loadSeats();
      cardName.value = '';
      cardNumber.value = '';
      cardExpiry.value = '';
      cardCvc.value = '';
      message.textContent = `Tickets saved for ${result.tickets.length} seat(s). Total: €${result.totalPrice}.`;
    } catch (error) {
      message.textContent = error.message;
      if (error.status === 409) {
        await loadSeats();
        message.textContent = error.message;
      }
    } finally {
      buyButton.disabled = false;
    }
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
  cardNumber.addEventListener('input', () => {
    const digits = cardNumber.value.replace(/\D/g, '').slice(0, 19);
    cardNumber.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  });
  cardExpiry.addEventListener('input', () => {
    const digits = cardExpiry.value.replace(/\D/g, '').slice(0, 4);
    cardExpiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  });
  cardCvc.addEventListener('input', () => {
    cardCvc.value = cardCvc.value.replace(/\D/g, '').slice(0, 4);
  });
  buyButton.addEventListener('click', buyTickets);
  loadSeats();
});
