document.addEventListener('DOMContentLoaded', () => {
  const get = id => document.getElementById(id);
  const movieInfo = get('movie-info');
  const date = get('date');
  const time = get('time');
  const seats = get('seats');
  const message = get('message');
  const buyButton = get('buy-ticket');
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
  date.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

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
  date.addEventListener('change', loadSeats);
  time.addEventListener('change', loadSeats);
  buyButton.addEventListener('click', buyTickets);
  loadSeats();
});
