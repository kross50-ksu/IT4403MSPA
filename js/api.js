const TMDB_CONFIG = {
    BASE_URL: "https://api.themoviedb.org/3",
    IMAGE_URL: "https://image.tmdb.org/t/p/",
    API_TOKEN: "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI4YjY2NTUxMDJjZWVlZjI5NGMxN2I2NjljMzVmYWFiYiIsIm5iZiI6MTc5NjI0MTYzMy42MTksInN1YiI6IjZiMTA3OGUxYmU2ZDZkYmU0YTQ0NWEyNyIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.Ob4nOingyvulRMB7m4VAXipEOVDiaEw-W8hE7eIHN6Y"
};
const TMDB_HEADERS = {
    Authorization: `Bearer ${TMDB_CONFIG.API_TOKEN}`,
    "Content-Type": "application/json"
};
/*TMDB API request*/
function tmdbRequest(endpoint, params = {}) {
    return $.ajax({
        url: `${TMDB_CONFIG.BASE_URL}${endpoint}`,
        method: "GET",
        headers: TMDB_HEADERS,
        data: params
    });
}
/*Get popular movies*/
function getPopularMovies(page = 1) {
    return tmdbRequest("/movie/popular", {
        page: page
    });
}
/*Get popular TV shows*/
function getPopularTVShows(page = 1) {
    return tmdbRequest("/tv/popular", {
        page: page
    });
}
/*movie details*/
function getMovieDetails(movieId) {
    return tmdbRequest(`/movie/${movieId}`, {
        append_to_response: "credits,videos,similar"
    });
}
/*TV show details*/
function getTVDetails(tvId) {

    return tmdbRequest(`/tv/${tvId}`, {
        append_to_response: "credits,videos,similar"
    });

}
/*Movie credits*/
function getMovieCredits(movieId) {
    return tmdbRequest(`/movie/${movieId}/credits`);
}
/*TV show credits*/
function getTVCredits(tvId) {
    return tmdbRequest(`/tv/${tvId}/credits`);
}
/*Generate a full TMDB image URL*/
function getImageUrl(path, size = "w500") {
    if (!path) {
        return "images/no-cover.png";
    }
    return `${TMDB_CONFIG.IMAGE_URL}${size}${path}`;
}
/*Get a movie or TV release year*/
function getReleaseYear(date) {
    if (!date) {
        return "Unknown";
    }
    return date.split("-")[0];
}
/*search and filter functions*/
function searchMovies(query, page = 1) {
    return tmdbRequest("/search/movie", {
        query: query,
        page: page
    });
}
function searchTVShows(query, page = 1) {
    return tmdbRequest("/search/tv", {
        query: query,
        page: page
    });
}
function searchAllContent(query, page = 1) {

    return tmdbRequest("/search/multi", {
        query: query,
        page: page
    });

}
function getMovieGenres() {
    return tmdbRequest("/genre/movie/list");
}
function getTVGenres() {
    return tmdbRequest("/genre/tv/list");
}
function discoverMovies(filters = {}) {
    return tmdbRequest("/discover/movie", filters);
}
function discoverTVShows(filters = {}) {
    return tmdbRequest("/discover/tv", filters);
}


