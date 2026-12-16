Vue.createApp({
  data() {
    return {
      newMovie: {
        title: '',
        year: '',
        genre: '',
        director: '',
        description: '',
        image: ''
      },
      movies: [],
      moviesError: ''
    };
  },
  mounted() {
    this.loadMovies();
  },
  methods: {
    async loadMovies() {
      try {
        const response = await fetch('/api/films');
        const films = await response.json();
        if (!response.ok) {
          throw new Error(films.error || `Server error (${response.status}).`);
        }

        this.movies = films;
        this.moviesError = '';
      } catch (error) {
        console.error(error);
        this.moviesError = `Could not load films: ${error.message}`;
      }
    },
    buyTicket(movie) {
      localStorage.setItem('selectedMovie', JSON.stringify(movie));
      window.location.href = 'ticket.html';
    },
    async addMovie() {
      try {
        const response = await fetch('/api/films', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.newMovie)
        });

        const savedMovie = await response.json();
        if (!response.ok) {
          throw new Error(savedMovie.error || `Server error (${response.status}).`);
        }

        this.movies.push(savedMovie);
        this.newMovie = {
          title: '',
          year: '',
          genre: '',
          director: '',
          description: '',
          image: ''
        };
      } catch (error) {
        console.error(error);
        alert(`Could not save the movie: ${error.message}`);
      }
    }
  }
}).mount('#app');
