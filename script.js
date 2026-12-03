const API_KEY = "5d3ab1b34392b5b405b189558693fe4e";

const TRENDING_URL =
`https://api.themoviedb.org/3/trending/movie/week?api_key=${API_KEY}`;

const SEARCH_URL =
`https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&query=`;

const GENRE_URL =
`https://api.themoviedb.org/3/genre/movie/list?api_key=${API_KEY}`;

const movieContainer =
document.getElementById('movieContainer');

const favoritesContainer =
document.getElementById('favoritesContainer');

const searchBtn =
document.getElementById('searchBtn');

const searchInput =
document.getElementById('searchInput');

const genreSelect =
document.getElementById('genreSelect');

let allMovies = [];

loadMovies();
loadGenres();
displayFavorites();

async function loadMovies() {

try{

const response =
await fetch(TRENDING_URL);

const data =
await response.json();

allMovies = data.results;

displayMovies(allMovies);

}catch(error){
console.log(error);
}

}

async function loadGenres(){

const response =
await fetch(GENRE_URL);

const data =
await response.json();

data.genres.forEach(genre=>{

let option =
document.createElement('option');

option.value = genre.id;
option.textContent = genre.name;

genreSelect.appendChild(option);

});

}

function displayMovies(movies){

movieContainer.innerHTML="";

movies.forEach(movie=>{

const card =
document.createElement('div');

card.classList.add('movie-card');

card.innerHTML = `
<img src="https://image.tmdb.org/t/p/w500${movie.poster_path}" alt="${movie.title}">

<div class="movie-info">
<h3>${movie.title}</h3>

<p>⭐ ${movie.vote_average}</p>

<p>${movie.release_date}</p>

<button
class="favorite-btn"
onclick="addFavorite(${movie.id})">
Add Favorite
</button>

<button
class="details-btn"
onclick="showDetails(${movie.id})">
View Details
</button>

</div>
`;

movieContainer.appendChild(card);

});

}

searchBtn.addEventListener('click', searchMovies);

async function searchMovies(){

let query =
searchInput.value.trim();

if(query==="") return;

const response =
await fetch(SEARCH_URL + query);

const data =
await response.json();

displayMovies(data.results);

}

genreSelect.addEventListener('change', ()=>{

let genreId =
parseInt(genreSelect.value);

if(!genreId){

displayMovies(allMovies);

return;
}

let filtered =
allMovies.filter(movie =>
movie.genre_ids.includes(genreId)
);

displayMovies(filtered);

});

function addFavorite(id){

let favorites =
JSON.parse(
localStorage.getItem('favorites')
) || [];

if(!favorites.includes(id)){

favorites.push(id);

localStorage.setItem(
'favorites',
JSON.stringify(favorites)
);

displayFavorites();

}

}

async function displayFavorites(){

let favorites =
JSON.parse(
localStorage.getItem('favorites')
) || [];

favoritesContainer.innerHTML="";

for(const id of favorites){

const response =
await fetch(
`https://api.themoviedb.org/3/movie/${id}?api_key=${API_KEY}`
);

const movie =
await response.json();

const card =
document.createElement('div');

card.classList.add('movie-card');

card.innerHTML = `
<img src="https://image.tmdb.org/t/p/w500${movie.poster_path}">

<div class="movie-info">

<h3>${movie.title}</h3>

<button
class="favorite-btn"
onclick="removeFavorite(${movie.id})">
Remove Favorite
</button>

</div>
`;

favoritesContainer.appendChild(card);

}
}

function removeFavorite(id){

let favorites =
JSON.parse(
localStorage.getItem('favorites')
) || [];

favorites =
favorites.filter(movieId =>
movieId !== id
);

localStorage.setItem(
'favorites',
JSON.stringify(favorites)
);

displayFavorites();

}

async function showDetails(id){

const response =
await fetch(
`https://api.themoviedb.org/3/movie/${id}?api_key=${API_KEY}`
);

const movie =
await response.json();

alert(`
Title: ${movie.title}

Rating: ${movie.vote_average}

Release Date:
${movie.release_date}

Overview:
${movie.overview}
`);

}
