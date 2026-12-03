$(document).ready(function () {
    console.log("Movie Explorer initialized!");
    initializeApp();
});
/* initial search state */
let currentSearch = "";
let currentPage = 1;
let totalPages = 1;

/* application start */
function initializeApp() {
    setupNavigation();
    setupSearch();
    setupFilters();
    setupContentClicks();
    setupExploreLinks();
    renderPopularMovies();
    renderPopularTVShows();
    setupWatchlist();
    renderWatchlist();
    loadGenres();
}
/* Navigation */
function setupNavigation() {
    $(".nav-link").on("click", function () {
        $(".nav-link").removeClass("active");
        $(this).addClass("active");
    });
}
/* Search */
function setupSearch() {
    $("#search-button").on("click", function () {
        currentPage = 1;
        currentSearch = $("#search-input").val().trim();
        const contentType = $("#content-type").val();

        if (currentSearch === "" && contentType === "all") {
            $("#search-error").text(
                "Enter a search term or select Movies/TV Shows."
            );
            return;
        }

        $("#search-error").text("");

        currentPage = 1;
        performContentSearch();
    });

    $("#search-input").on("keydown", function (event) {
        if (event.key === "Enter") {
            event.preventDefault();
            $("#search-button").trigger("click");
        }
    });
}
/* Filtering */
function setupFilters() {
    $("#content-type, #genre-filter, #sort-filter").on("change", function () {
        currentPage = 1;
        performContentSearch();
    });
    $("#clear-filters").on("click", function () {
        $("#content-type").val("all");
        $("#genre-filter").val("");
        $("#sort-filter").val("popularity");
        $("#search-input").val("");
        currentSearch = "";
        currentPage = 1;
        performContentSearch();
    });
}
/* loads genres */
function loadGenres() {
    $.when(
        getMovieGenres(),
        getTVGenres()
    ).done(function (movieResponse, tvResponse) {
        const movieGenres = movieResponse[0].genres;
        const tvGenres = tvResponse[0].genres;
        const allGenres = [...movieGenres];
        tvGenres.forEach(function (genre) {
            const exists = allGenres.some(function (item) {
                return item.id === genre.id &&
                       item.name === genre.name;
            });
            if (!exists) {
                allGenres.push(genre);
            }
        });
        allGenres.sort(function (a, b) {
            return a.name.localeCompare(b.name);
        });
        let html = '<option value="">All Genres</option>';
        allGenres.forEach(function (genre) {
            html += `
                <option value="${genre.id}">
                    ${genre.name}
                </option>
            `;
        });
        $("#genre-filter").html(html);
    }).fail(function (error) {
        console.error("Could not load genres:", error);
    });
}
/* test tmdb connection */
function testTMDBConnection() {
    getPopularMovies()
        .done(function (response) {
            console.log("TMDB connection successful!");
            console.log("Popular Movies:", response.results);
            console.log("Total Results:", response.total_results);
        })
        .fail(function (error) {
            console.error("TMDB API Error:", error);
        });
}
/* create content card */
function createContentCard(item, type) {
    const title = type === "movie"
        ? item.title
        : item.name;
    const releaseDate = type === "movie"
        ? item.release_date
        : item.first_air_date;
    const year = getReleaseYear(releaseDate);
    const poster = getImageUrl(item.poster_path);
    const rating = item.vote_average
        ? item.vote_average.toFixed(1)
        : "N/A";
    const saved = isInWatchlist(item.id, type);
    return `
        <article class="movie-card"
            data-id="${item.id}"
            data-type="${type}"
            tabindex="0"
            role="button"
            aria-label="View details for ${title}">
            <div class="poster-container">
                <img
                    src="${poster}"
                    alt="${title}"
                    loading="lazy"
                >
                <span class="rating">
                     &#9733; ${rating}
                </span>
                ${saved ? `
                    <span class="saved-indicator" title="Already in your watchlist">
                        &#10003; Saved
                    </span>
                ` : ""}
            </div>
            <div class="movie-card-info">
                <h3>${title}</h3>
                <p>${year} &bull; ${type === "movie" ? "Movie" : "TV Show"}</p>
            </div>
        </article>
    `;
}
/* Display popular movies */
function renderPopularMovies() {
    getPopularMovies()
        .done(function (response) {
            const movies = response.results;
            let html = "";
            movies.forEach(function (movie) {
                html += createContentCard(movie, "movie");
            });
            $("#popular-movies").html(html);
        })
        .fail(function (error) {
            console.error("Could not load popular movies:", error);
            $("#popular-movies").html(
                '<p class="empty-state">Unable to load movies.</p>'
            );
        });
}
/* Display popular tv shows */
function renderPopularTVShows() {
    getPopularTVShows()
        .done(function (response) {
            const shows = response.results;
            let html = "";
            shows.forEach(function (show) {
                html += createContentCard(show, "tv");
            });
            $("#popular-tv").html(html);
        })
        .fail(function (error) {
            console.error("Could not load popular TV shows:", error);
            $("#popular-tv").html(
                '<p class="empty-state">Unable to load TV shows.</p>'
            );
        });
}
function setupContentClicks() {
    $(document).on("click", ".movie-card", function () {
        const contentId = $(this).data("id");
        const contentType = $(this).data("type");
        showContentDetails(contentId, contentType, this);
    });
    $(document).on("keydown", ".movie-card", function (event) {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            $(this).trigger("click");
        }
    });
}
/* Load content details */
function showContentDetails(id, type, clickedCard) {
    const detailsContainer = type === "movie"
        ? $("#movie-details")
        : $("#tv-details");
    const otherContainer = type === "movie"
        ? $("#tv-details")
        : $("#movie-details");
    otherContainer.addClass("hidden").empty();
    $(".movie-card").removeClass("selected");
    $(clickedCard).addClass("selected");
    detailsContainer
        .removeClass("hidden")
        .html('<div class="details-loading">Loading details...</div>');
    setTimeout(function () {
        detailsContainer[0].scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }, 100);
    const request = type === "movie"
        ? getMovieDetails(id)
        : getTVDetails(id);
    request
        .done(function (details) {
            if (
                !clickedCard.isConnected ||
                !$(clickedCard).hasClass("selected") ||
                detailsContainer.hasClass("hidden")
            ) {
                return;
            }
            displayContentDetails(details, type, detailsContainer);
        })
        .fail(function (error) {
            console.error("Could not load content details:", error);
            detailsContainer.html(`
                <div class="details-error">
                    Unable to load details. Please try again.
                </div>
            `);
        });
}

/* Display content details */
function displayContentDetails(details, type, container) {
    const title = type === "movie"
        ? details.title
        : details.name;
    const releaseDate = type === "movie"
        ? details.release_date
        : details.first_air_date;
    const year = getReleaseYear(releaseDate);
    const poster = getImageUrl(details.poster_path, "w500");
    const rating = details.vote_average
        ? details.vote_average.toFixed(1)
        : "N/A";
    const runtime = type === "movie"
        ? (details.runtime ? `${details.runtime} min` : "Unknown runtime")
        : (
            details.episode_run_time &&
            details.episode_run_time.length
                ? `${details.episode_run_time[0]} min per episode`
                : "Unknown runtime"
        );
    const genres = details.genres || [];
    let genreHTML = "";
    genres.forEach(function (genre) {
        genreHTML += `
            <span class="genre-tag">${genre.name}</span>
        `;
    });
    const overview = details.overview ||
        "No description is currently available.";
    const cast = details.credits
        ? details.credits.cast.slice(0, 10)
        : [];
    let castHTML = "";
    cast.forEach(function (person) {
        const profile = getImageUrl(person.profile_path, "w185");
        castHTML += `
            <div class="cast-card">
                <img
                    src="${profile}"
                    alt="${person.name}"
                    loading="lazy"
                >
                <div class="cast-info">
                    <h4>${person.name}</h4>
                    <p>${person.character || "Cast member"}</p>
                </div>
            </div>
        `;
    });

    if (!cast.length) {
        castHTML = `
            <p class="details-error">
                Cast information is unavailable.
            </p>
        `;
    }

    const contentHTML = `
        <div class="details-header">
            <h2>${type === "movie" ? "Movie Details" : "TV Show Details"}</h2>
            <button
                class="close-details"
                type="button"
                aria-label="Close details">
                &times; Close
            </button>
        </div>
        <div class="details-main">
            <div>
                <img
                    class="details-poster"
                    src="${poster}"
                    alt="${title}"
                >
            </div>
            <div class="details-info">
                <h1 class="details-title">${title}</h1>
                <div class="details-meta">
                    <span>${year}</span>
                    <span>&bull;</span>
                    <span>${runtime}</span>
                    <span>&bull;</span>
                    <span class="details-rating">
                        &#9733; ${rating}/10
                    </span>
                </div>
                <button
                    class="watchlist-button"
                    data-id="${details.id}"
                    data-type="${type}"
                    type="button">
                    ${isInWatchlist(details.id, type)
                        ? "✓ Remove from Watchlist"
                        : "+ Add to Watchlist"}
                </button>
                <h2 class="details-subheading">Overview</h2>
                <p class="details-overview">
                    ${overview}
                </p>
                <h3 class="details-subheading">Genres</h3>
                <div class="details-genres">
                    ${genreHTML || "No genres available."}
                </div>
            </div>
        </div>
        <div class="cast-section">
            <h3 class="details-subheading">Cast</h3>
            <div class="details-cast">
                ${castHTML}
            </div>
        </div>
    `;
    container.html(contentHTML);
}

/* close details panel */

$(document).on("click", ".close-details", function () {
    const container = $(this).closest(".details-container");
    container.addClass("hidden").empty();
    $(".movie-card").removeClass("selected");
});

/* watchlist */

const WATCHLIST_KEY = "movieExplorerWatchlist";
/* Get saved watchlist */
function getWatchlist() {
    try {
        const saved = localStorage.getItem(WATCHLIST_KEY);
        const watchlist = saved ? JSON.parse(saved) : [];
        return Array.isArray(watchlist) ? watchlist : [];
    } catch (error) {
        console.error("Could not read watchlist:", error);
        return [];
    }
}

/* save watchlist to localStorage */
function saveWatchlist(watchlist) {
    try {
        localStorage.setItem(
            WATCHLIST_KEY,
            JSON.stringify(watchlist)
        );
        return true;
    } catch (error) {
        console.error("Could not save watchlist:", error);
        alert("Unable to save your watchlist. Browser storage may be unavailable.");
        return false;
    }
}
function isInWatchlist(id, type) {
    return getWatchlist().some(function (item) {
        return String(item.id) === String(id) &&
               item.type === type;
    });
}
/* Add content to watchlist */
function addToWatchlist(details, type) {
    const watchlist = getWatchlist();
    if (isInWatchlist(details.id, type)) {
        return;
    }
    const item = {
        id: details.id,
        type: type,
        title: type === "movie"
            ? details.title
            : details.name,
        poster_path: details.poster_path,
        release_date: type === "movie"
            ? details.release_date
            : details.first_air_date,
        vote_average: details.vote_average
    };
    watchlist.push(item);
    if (saveWatchlist(watchlist)) {
        renderWatchlist();
        refreshWatchlistButtons(details.id, type);
        console.log("Added to watchlist:", item.title);
    }
}

/* Remove content from watchlist */
function removeFromWatchlist(id, type) {
    const watchlist = getWatchlist();
    const updatedWatchlist = watchlist.filter(function (item) {
        return !(
            String(item.id) === String(id) &&
            item.type === type
        );
    });
    if (saveWatchlist(updatedWatchlist)) {
        renderWatchlist();
        refreshWatchlistButtons(id, type);
        console.log("Removed from watchlist:", id);
    }
}
/* Toggle watchlist status */
function toggleWatchlist(id, type) {
    const watchlist = getWatchlist();
    const existing = watchlist.find(function (item) {
        return String(item.id) === String(id) &&
               item.type === type;
    });
    if (existing) {
        removeFromWatchlist(id, type);
    } else {
        return;
    }
}

/* Watchlist buttons */
function setupWatchlist() {
    $(document).on("click", ".watchlist-button", function () {
        const id = $(this).data("id");
        const type = $(this).data("type");
        const button = $(this);
        if (isInWatchlist(id, type)) {
            removeFromWatchlist(id, type);
        } else {
            const request = type === "movie"
                ? getMovieDetails(id)
                : getTVDetails(id);
            button.prop("disabled", true);
            request.done(function (details) {
                addToWatchlist(details, type);
            }).fail(function (error) {
                console.error("Could not save content:", error);
                alert("Unable to add this title to your watchlist.");
            }).always(function () {
                button.prop("disabled", false);
            });
        }
        updateWatchlistButton(button, id, type);
    });
}

function updateWatchlistButton(button, id, type) {
    if (isInWatchlist(id, type)) {
        button.text("✓ Remove from Watchlist");
    } else {
        button.text("+ Add to Watchlist");
    }
}

function refreshWatchlistButtons(id, type) {
    $(".watchlist-button").each(function () {
        const button = $(this);
        if (
            String(button.data("id")) === String(id) &&
            button.data("type") === type
        ) {
            updateWatchlistButton(button, id, type);
        }
    });
}

/* Create a watchlist card */
function createWatchlistCard(item) {
    const poster = getImageUrl(item.poster_path);
    const year = getReleaseYear(item.release_date);
    const rating = item.vote_average
        ? item.vote_average.toFixed(1)
        : "N/A";
    return `
        <article class="movie-card"
            data-id="${item.id}"
            data-type="${item.type}">
            <div class="poster-container">
                <img
                    src="${poster}"
                    alt="${item.title}"
                    loading="lazy"
                >
                <span class="rating">
                    &#9733; ${rating}
                </span>
            </div>
            <div class="movie-card-info">
                <h3>${item.title}</h3>
                <p>
                    ${year} &bull;
                    ${item.type === "movie" ? "Movie" : "TV Show"}
                </p>
                <button
                    class="watchlist-remove"
                    data-id="${item.id}"
                    data-type="${item.type}"
                    type="button">
                    Remove
                </button>
            </div>
        </article>
    `;
}

/* saved watchlist */
function renderWatchlist() {
    updateWatchlistCount();
    const watchlist = getWatchlist();
    if (!watchlist.length) {
        $("#watchlist-content").html(`
            <div class="empty-state">
                Your watchlist is currently empty.
                Start adding movies and TV shows!
            </div>
        `);
        return;
    }
    let html = "";
    watchlist.forEach(function (item) {
        html += createWatchlistCard(item);
    });
    $("#watchlist-content").html(html);
}
/* Update watchlist counter */
function updateWatchlistCount() {
    const count = getWatchlist().length;
    const counter = $("#watchlist-count");
    counter.text(count);
    counter.toggleClass("hidden", count === 0);
}

/* Refresh saved indicators on all content cards */
function refreshSavedIndicators() {
    $(".movie-card[data-id][data-type]").each(function () {
        const card = $(this);
        const id = card.data("id");
        const type = card.data("type");
        const saved = isInWatchlist(id, type);
        const existingIndicator = card.find(".saved-indicator");
        if (saved && existingIndicator.length === 0) {
            card.find(".poster-container").append(`
                <span class="saved-indicator"
                    title="Already in your watchlist">
                    &#10003; Saved
                </span>
            `);
        } else if (!saved) {
            existingIndicator.remove();
        }
    });
}

/* Remove button in watchlist */
$(document).on("click", ".watchlist-remove", function (event) {
    event.stopPropagation();
    event.stopImmediatePropagation();
    const id = $(this).data("id");
    const type = $(this).data("type");
    removeFromWatchlist(id, type);
    $(".watchlist-button[data-id='" + id + "'][data-type='" + type + "']")
        .each(function () {
            updateWatchlistButton($(this), id, type);
        });
});

/* content search */
function performContentSearch() {
    const contentType = $("#content-type").val();
    const genre = $("#genre-filter").val();
    const sort = $("#sort-filter").val();
    const searchResults = $("#search-results");
    searchResults.html(
        '<div class="loading-placeholder">Finding content...</div>'
    );
    $("#search-results-section").removeClass("hidden");
    $("#pagination").empty();
    const sortOptions = {
        popularity: "popularity.desc",
        rating: "vote_average.desc",
        release: contentType === "tv"
            ? "first_air_date.desc"
            : "primary_release_date.desc"
    };
    let request;
    if (currentSearch) {
        if (contentType === "movie") {
            request = searchMovies(currentSearch, currentPage);
        } else if (contentType === "tv") {
            request = searchTVShows(currentSearch, currentPage);
        } else {
            request = searchAllContent(currentSearch, currentPage);
        }
        request.done(function (response) {
            let results = response.results || [];
            if (contentType === "all") {
                results = results.filter(function (item) {
                    return item.media_type === "movie" ||
                           item.media_type === "tv";
                });
            }
            displaySearchResults(results, response, genre, sort);
        }).fail(handleSearchError);
    } else {
        const params = {
            page: currentPage,
            sort_by: sortOptions[sort] || "popularity.desc",
            include_adult: false
        };
        if (genre) {
            params.with_genres = genre;
        }
        if (contentType === "movie") {
            request = discoverMovies(params);
            request.done(function (response) {
                displaySearchResults(
                    response.results,
                    response,
                    "",
                    sort
                );
            }).fail(handleSearchError);
        } else if (contentType === "tv") {
            request = discoverTVShows(params);
            request.done(function (response) {
                displaySearchResults(
                    response.results,
                    response,
                    "",
                    sort
                );
            }).fail(handleSearchError);
        } else {
            const movieParams = {
                ...params,
                sort_by: sort === "release"
                    ? "primary_release_date.desc"
                    : params.sort_by
            };
            const tvParams = {
                ...params,
                sort_by: sort === "release"
                    ? "first_air_date.desc"
                    : params.sort_by
            };
            $.when(
                discoverMovies(movieParams),
                discoverTVShows(tvParams)
            ).done(function (movieResponse, tvResponse) {
                const movies = movieResponse[0].results.map(function (item) {
                    return { ...item, media_type: "movie" };
                });
                const shows = tvResponse[0].results.map(function (item) {
                    return { ...item, media_type: "tv" };
                });
                const combined = [...movies, ...shows];
                displaySearchResults(
                    combined,
                    {
                        total_results:
                            movieResponse[0].total_results +
                            tvResponse[0].total_results,
                        total_pages: Math.max(
                            movieResponse[0].total_pages,
                            tvResponse[0].total_pages
                        )
                    },
                    "",
                    sort
                );
            }).fail(handleSearchError);
        }
    }
}

/* Display search Results */
function displaySearchResults(results, response, genre, sort) {
    let filteredResults = [...results];
    // Apply genre filtering to search results
    if (genre) {
        filteredResults = filteredResults.filter(function (item) {
            return (item.genre_ids || []).includes(Number(genre));
        });
    }
    // Sort search results
    if (currentSearch) {
        filteredResults.sort(function (a, b) {
            if (sort === "rating") {
                return (b.vote_average || 0) -
                       (a.vote_average || 0);
            }
            if (sort === "release") {
                const dateA = a.release_date || a.first_air_date || "";
                const dateB = b.release_date || b.first_air_date || "";
                return dateB.localeCompare(dateA);
            }
            return (b.popularity || 0) -
                   (a.popularity || 0);
        });
    }
    const resultsContainer = $("#search-results");
    if (!filteredResults.length) {
        resultsContainer.html(`
            <div class="empty-state">
                No matching movies or TV shows found.
                Try changing your search or filters.
            </div>
        `);
    } else {
        let html = "";
        filteredResults.forEach(function (item) {
            const type = item.media_type ||
                ($("#content-type").val() === "tv" ? "tv" : "movie");
            html += createContentCard(item, type);
        });
        resultsContainer.html(html);
    }
    const totalResults = response.total_results || filteredResults.length;
    $("#results-count").text(
        `${filteredResults.length} shown · ${totalResults} total results`
    );
    totalPages = Math.min(response.total_pages || 1, 500);
    renderPagination();
    refreshSavedIndicators();
}

/* Search error handler */
function handleSearchError(error) {
    console.error("Search failed:", error);
    $("#search-results").html(`
        <div class="empty-state">
            Something went wrong while loading results.
            Please try again.
        </div>
    `);
    $("#results-count").text("");
    $("#pagination").empty();
}

/* Explore all + header search button */
function setupExploreLinks() {
    $(document).on("click", ".explore-link", function (event) {
        event.preventDefault();
        $("#content-type").val($(this).data("type"));
        $("#genre-filter").val("");
        $("#sort-filter").val("popularity");
        $("#search-input").val("");
        currentSearch = "";
        currentPage = 1;
        performContentSearch();   // uses discover endpoint + pagination
        $("#search-results-section")[0].scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    $(".icon-button[aria-label='Search']").on("click", function () {
        $("#search-input")[0].scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
        $("#search-input").trigger("focus");
    });
}

/* Pagination */
function renderPagination() {
    const pagination = $("#pagination");
    pagination.empty();
    if (totalPages <= 1) {
        return;
    }
    let html = "";
    html += `
        <button
            class="page-button"
            data-page="${currentPage - 1}"
            ${currentPage === 1 ? "disabled" : ""}>
            Previous
        </button>
    `;
    html += `
        <span class="results-count">
            Page ${currentPage} of ${totalPages}
        </span>
    `;
    html += `
        <button
            class="page-button"
            data-page="${currentPage + 1}"
            ${currentPage === totalPages ? "disabled" : ""}>
            Next
        </button>
    `;
    pagination.html(html);
}

$(document).on("click", ".page-button", function () {
    const page = Number($(this).data("page"));
    if (page < 1 || page > totalPages) {
        return;
    }
    currentPage = page;
    performContentSearch();
    $("#search-results-section")[0].scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});
$(document).ready(function () {

    $('.explore-link').on('click', function (e) {
        e.preventDefault();

        const contentType = $(this).data('type');

        // Set dropdown filter
        $('#content-type').val(contentType);

        // Scroll to search section
        document.getElementById('discovery-controls')
            .scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
    });

});
// Explore All Filtering
$(document).ready(function () {
    $('.explore-link').on('click', function (e) {
        e.preventDefault();
    
        const contentType = $(this).data('type');
    
        $('#content-type').val(contentType);
        $('#search-error').text('');
    
        document.getElementById('discovery-controls')
            .scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
    
        performContentSearch();
    });
});
