new Vue({
  el: '#app',
  data: {
    movies: [
      {
        title: 'The Shawshank Redemption',
        year: 1994,
        genre: 'Drama',
        director: 'Frank Darabont',
        description: 'Two imprisoned men form a friendship over many years.'
      },
      {
        title: 'The Godfather',
        year: 1972,
        genre: 'Crime',
        director: 'Francis Ford Coppola',
        description: 'The aging patriarch of an organized crime dynasty transfers control of his empire.'
      },
      {
        title: 'The Dark Knight',
        year: 2008,
        genre: 'Action',
        director: 'Christopher Nolan',
        description: 'Batman faces a criminal mastermind known as the Joker.'
      },
      {
        title: 'Pulp Fiction',
        year: 1994,
        genre: 'Crime',
        director: 'Quentin Tarantino',
        description: 'Several interconnected stories unfold in Los Angeles.'
      },
      {
        title: 'Interstellar',
        year: 2014,
        genre: 'Sci-Fi',
        director: 'Christopher Nolan',
        description: 'Explorers travel through a wormhole in search of a new home for humanity.'
      },
      {
        title: 'The Matrix',
        year: 1999,
        genre: 'Sci-Fi',
        director: 'The Wachowskis',
        description: 'A hacker discovers that reality is not what it seems.'
      }
    ]
  }
});