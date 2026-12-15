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
      movies: [
        {
          title: 'The Shawshank Redemption',
          year: 1994,
          genre: 'Drama',
          director: 'Frank Darabont',
          image: 'https://upload.wikimedia.org/wikipedia/en/8/81/ShawshankRedemptionMoviePoster.jpg',
          description: 'Two imprisoned men form a friendship over many years.'
        },
        {
          title: 'The Godfather',
          year: 1972,
          genre: 'Crime',
          director: 'Francis Ford Coppola',
          image: 'https://m.media-amazon.com/images/M/MV5BNGEwYjgwOGQtYjg5ZS00Njc1LTY5NzgtM2QwZWQ2NjdhZTE5XkEyXkFqcGc@._V1_.jpg',
          description: 'The aging patriarch of an organized crime dynasty transfers control of his empire.'
        },
        {
          title: 'The Dark Knight',
          year: 2008,
          genre: 'Action',
          director: 'Christopher Nolan',
          image: 'https://m.media-amazon.com/images/M/MV5BMTMxNTMwODM0NF5BMl5BanBnXkFtZTcwODAyMTk2Mw@@._V1_FMjpg_UX1000_.jpg',
          description: 'Batman faces a criminal mastermind known as the Joker.'
        },
        {
          title: 'Pulp Fiction',
          year: 1994,
          genre: 'Crime',
          director: 'Quentin Tarantino',
          image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQOxE5mXjsAWnWYMTrts-w6lDT2QkUx-B4MlwRVa0XU5_Ctr-0t9dEzYlE&s=10',
          description: 'Several interconnected stories unfold in Los Angeles.'
        },
        {
          title: 'Interstellar',
          year: 2014,
          genre: 'Sci-Fi',
          director: 'Christopher Nolan',
          image: 'https://upload.wikimedia.org/wikipedia/en/b/bc/Interstellar_film_poster.jpg',
          description: 'Explorers travel through a wormhole in search of a new home for humanity.'
        },
        {
          title: 'The Matrix',
          year: 1999,
          genre: 'Sci-Fi',
          director: 'The Wachowskis',
          image: 'https://m.media-amazon.com/images/M/MV5BN2NmN2VhMTQtMDNiOS00NDlhLTliMjgtODE2ZTY0ODQyNDRhXkEyXkFqcGc@._V1_.jpg',
          description: 'A hacker discovers that reality is not what it seems.'
        }
      ]
    };
  },
  methods: {
    buyTicket(movie) {
      localStorage.setItem('selectedMovie', JSON.stringify(movie));
      window.location.href = 'ticket.html';
    },
    async addMovie() {
      try {
        const response = await fetch('http://localhost:3000/api/films', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.newMovie)
        });

        const savedMovie = await response.json();
        if (!response.ok) {
          throw new Error(savedMovie.error || `Server error (${response.status}).`);
        }

        this.movies.push(savedMovie);
      } catch (error) {
        console.error(error);
        alert(`Could not save the movie: ${error.message}`);
      }
    }
  }
}).mount('#app');
