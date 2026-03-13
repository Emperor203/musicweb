"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_QUERY = "lofi";
const FAVORITES_KEY = "music-web:favorites";

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${mins}:${secs}`;
}

function getArtwork(track) {
  const art = track?.artwork || {};
  return (
    art["1000x1000"] ||
    art["480x480"] ||
    art["150x150"] ||
    art["100x100"] ||
    ""
  );
}

function normalizeFavorite(track) {
  return {
    id: track.id,
    title: track.title,
    duration: track.duration,
    user: track.user,
    artwork: track.artwork,
    genre: track.genre,
  };
}

export default function Home() {
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [results, setResults] = useState([]);
  const [current, setCurrent] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [filter, setFilter] = useState("all");
  const audioRef = useRef(null);
  const [shouldAutoplay, setShouldAutoplay] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const stored = window.localStorage.getItem(FAVORITES_KEY);
    if (stored) {
      try {
        setFavorites(JSON.parse(stored));
      } catch (err) {
        setFavorites([]);
      }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    searchTracks(DEFAULT_QUERY, { silent: true });
  }, []);

  useEffect(() => {
    if (!shouldAutoplay || !audioRef.current) return;
    audioRef.current.play().catch(() => {});
    setShouldAutoplay(false);
  }, [shouldAutoplay, current]);

  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
  }, [current]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((track) => track.id)),
    [favorites]
  );

  async function searchTracks(nextQuery, options = {}) {
    if (!nextQuery.trim()) return;
    setError("");
    if (!options.silent) {
      setStatus("loading");
    }

    try {
      const res = await fetch(
        `/api/audius/search?query=${encodeURIComponent(nextQuery)}&limit=24`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Search failed.");
      }
      setResults(data?.data || []);
      setStatus("success");
      if (!current && data?.data?.length) {
        setCurrent(data.data[0]);
      }
    } catch (err) {
      setStatus("error");
      setError(err.message || "Search failed.");
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    searchTracks(query);
  }

  function handlePlay(track) {
    setCurrent(track);
    setShouldAutoplay(true);
  }

  function togglePlayPause() {
    if (!audioRef.current) return;
    if (audioRef.current.paused) {
      audioRef.current.play().catch(() => {});
    } else {
      audioRef.current.pause();
    }
  }

  function handleTimeUpdate() {
    if (!audioRef.current) return;
    setCurrentTime(audioRef.current.currentTime || 0);
  }

  function handleLoadedMetadata() {
    if (!audioRef.current) return;
    setDuration(audioRef.current.duration || 0);
  }

  function handleSeek(event) {
    if (!audioRef.current) return;
    const nextTime = Number(event.target.value);
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  function toggleFavorite(track) {
    setFavorites((prev) => {
      const exists = prev.find((item) => item.id === track.id);
      if (exists) {
        return prev.filter((item) => item.id !== track.id);
      }
      return [normalizeFavorite(track), ...prev].slice(0, 200);
    });
  }

  const displayedTracks = filter === "favorites" ? favorites : results;

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 md:px-10 md:py-10 lg:px-16 xl:px-20">
      <header className="fade-up">
        <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-3 py-1.5 text-[10px] uppercase tracking-[0.25em] text-[#d54a2a] shadow-sm sm:px-4 sm:py-2 sm:text-xs">
          Audius Powered
        </div>
        <div className="mt-6 max-w-3xl">
          <h1 className="font-display text-3xl leading-tight text-[#16161a] sm:text-4xl md:text-5xl lg:text-6xl">Resonance — найди трек, сохрани вайб, нажми play.</h1>
          <p className="mt-4 text-base text-[#4a4b57] sm:text-lg md:text-xl">
            Ищи миллионы треков в Audius, слушай сразу и храни избранное в одном
            месте.
          </p>
        </div>
      </header>

      <section className="mt-8 grid gap-6 md:mt-10 md:gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="fade-up delay-1 rounded-3xl border border-black/10 bg-white/70 p-5 backdrop-blur card-glow sm:p-6 md:p-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by track, artist, or mood"
                className="h-12 flex-1 rounded-2xl border border-black/10 bg-white/80 px-4 text-base text-[#1b1b21] shadow-inner shadow-black/5 outline-none transition focus:border-[#ff5a36] focus:shadow-[0_0_0_4px_rgba(255,90,54,0.15)]"
              />
              <button
                type="submit"
                className="h-12 w-full rounded-2xl bg-[#ff5a36] px-6 text-base font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-[#e64a2a] md:w-auto"
              >
                Search
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#5b5c66]">
              <span className="rounded-full border border-black/10 bg-white/70 px-3 py-1">
                Try: synthwave, jazzhop, late night
              </span>
              <span className="rounded-full border border-black/10 bg-white/70 px-3 py-1">
                Preview stream • Audius API
              </span>
            </div>
          </form>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1b1b21] sm:text-sm">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-full px-4 py-2 transition ${
                  filter === "all"
                    ? "bg-[#16161a] text-white"
                    : "border border-black/10 bg-white/80 text-[#4a4b57]"
                }`}
              >
                All results
              </button>
              <button
                type="button"
                onClick={() => setFilter("favorites")}
                className={`rounded-full px-4 py-2 transition ${
                  filter === "favorites"
                    ? "bg-[#16161a] text-white"
                    : "border border-black/10 bg-white/80 text-[#4a4b57]"
                }`}
              >
                Favorites ({favorites.length})
              </button>
            </div>
            <div className="text-xs text-[#7a7b86] sm:text-sm">
              {status === "loading" && "Searching..."}
              {status === "error" && error}
              {status === "success" &&
                filter === "all" &&
                `${results.length} tracks`}
            </div>
          </div>

          <div className="mt-6 grid gap-3">
            {displayedTracks.length === 0 && status !== "loading" && (
              <div className="rounded-2xl border border-dashed border-black/15 bg-white/60 p-6 text-center text-sm text-[#6c6d76]">
                Nothing here yet — try a new search or add favorites.
              </div>
            )}
            {displayedTracks.map((track) => {
              const artwork = getArtwork(track);
              const isFavorite = favoriteIds.has(track.id);
              const artist =
                track?.user?.name || track?.user?.handle || "Unknown artist";

              return (
                <div
                  key={track.id}
                  className="fade-in rounded-2xl border border-black/10 bg-white/85 p-4 transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#f3e4d8] sm:h-16 sm:w-16">
                      {artwork ? (
                        <img
                          src={artwork}
                          alt={track.title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-[#a07f6f]">
                          No art
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-base font-semibold text-[#1b1b21]">
                        {track.title}
                      </p>
                      <p className="text-sm text-[#6a6b75]">{artist}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#7a7b86]">
                        <span className="rounded-full border border-black/10 bg-white px-2 py-1">
                          {track.genre || "Unclassified"}
                        </span>
                        <span>{formatDuration(track.duration)}</span>
                      </div>
                    </div>
                    <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:flex-nowrap">
                      <button
                        type="button"
                        onClick={() => handlePlay(track)}
                        className="w-full rounded-full border border-black/10 bg-[#16161a] px-4 py-2 text-sm font-semibold text-white transition hover:bg-black sm:w-auto"
                      >
                        Play
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(track)}
                        className={`w-full rounded-full px-4 py-2 text-sm font-semibold transition sm:w-auto ${
                          isFavorite
                            ? "bg-[#ffd7a0] text-[#7a3d1c]"
                            : "border border-black/10 bg-white text-[#4a4b57]"
                        }`}
                      >
                        {isFavorite ? "Saved" : "Favorite"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="fade-up delay-2 flex flex-col gap-6">
          <div className="rounded-3xl border border-black/10 bg-white/85 p-5 card-glow sm:p-6">
            <p className="text-xs uppercase tracking-[0.3em] text-[#d54a2a]">
              Now Playing
            </p>
            {current ? (
              <div className="mt-4 space-y-4">
                <div className="flex flex-col gap-4 md:flex-row">
                  <div className="h-40 w-full overflow-hidden rounded-3xl bg-[#f3e4d8] md:h-32 md:w-48">
                    {getArtwork(current) ? (
                      <img
                        src={getArtwork(current)}
                        alt={current.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#a07f6f]">
                        No art
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold text-[#1b1b21]">
                          {current.title}
                        </p>
                        <p className="text-sm text-[#6a6b75]">
                          {current?.user?.name ||
                            current?.user?.handle ||
                            "Unknown"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(current)}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white text-[#ff5a36] transition hover:scale-105"
                        aria-label="Favorite"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-5 w-5"
                          fill="currentColor"
                        >
                          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 6 4 4 6.5 4c1.74 0 3.41.81 4.5 2.09C12.09 4.81 13.76 4 15.5 4 18 4 20 6 20 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                        </svg>
                      </button>
                    </div>

                    <div className="mt-5 flex w-full max-w-[360px] items-center justify-center gap-3 sm:gap-4 text-[#6a6b75] sm:max-w-[420px] md:max-w-[360px] mx-auto flex-nowrap">
                      <button
                        type="button"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/70 text-[#a0a1a9] sm:h-10 sm:w-10"
                        aria-label="Shuffle"
                        disabled
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4 block"
                          fill="currentColor"
                        >
                          <path d="M17 3h4v4h-2V5h-2V3zM3 7h4.59l3.3 3.29-1.42 1.42L6.17 9H3V7zm18 10v4h-4v-2h2v-2h2zM3 17h4.59l6.7-6.71 1.42 1.42L7.83 19H3v-2zm12.83-1.41 1.42-1.42L21 17.17V13h2v6h-6v-2h4.17l-5.34-5.41z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/70 text-[#a0a1a9] sm:h-10 sm:w-10"
                        aria-label="Previous"
                        disabled
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4 block"
                          fill="currentColor"
                        >
                          <path d="M6 6h2v12H6V6zm3.5 6L18 6v12l-8.5-6z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={togglePlayPause}
                        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ff5a36] text-white shadow-lg shadow-orange-200 transition hover:scale-105 sm:h-16 sm:w-16"
                        aria-label={isPlaying ? "Pause" : "Play"}
                      >
                        {isPlaying ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-6 w-6 block sm:h-7 sm:w-7"
                            fill="currentColor"
                          >
                            <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
                          </svg>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-6 w-6 block sm:h-7 sm:w-7"
                            fill="currentColor"
                          >
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        )}
                      </button>
                      <button
                        type="button"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/70 text-[#a0a1a9] sm:h-10 sm:w-10"
                        aria-label="Next"
                        disabled
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4 block"
                          fill="currentColor"
                        >
                          <path d="M16 6h2v12h-2V6zM6 6l8.5 6L6 18V6z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/70 text-[#a0a1a9] sm:h-10 sm:w-10"
                        aria-label="Repeat"
                        disabled
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4 block"
                          fill="currentColor"
                        >
                          <path d="M7 7h11v3l4-4-4-4v3H5v6h2V7zm10 10H6v-3l-4 4 4 4v-3h13v-6h-2v4z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <input
                    type="range"
                    min="0"
                    max={duration || 0}
                    step="0.1"
                    value={currentTime}
                    onChange={handleSeek}
                    className="w-full accent-[#ff5a36]"
                  />
                  <div className="flex items-center justify-between text-xs text-[#7a7b86]">
                    <span>{formatDuration(currentTime)}</span>
                    <span>{formatDuration(duration || current?.duration)}</span>
                  </div>
                </div>

                <audio
                  ref={audioRef}
                  src={`/api/audius/stream?id=${current.id}`}
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  className="hidden"
                />
                <p className="text-xs text-[#7a7b86]">
                  Streaming is proxied through the app for Audius API headers.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#6c6d76]">
                Search for a track to begin listening.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-black/10 bg-[#16161a] p-5 text-white sm:p-6">
            <p className="text-xs uppercase tracking-[0.3em] text-[#ffd7a0]">
              Favorites
            </p>
            <p className="mt-3 text-sm text-white/80">
              Favorites are stored locally in your browser. Use them as a quick
              shortlist while exploring.
            </p>
            <div className="mt-4 grid gap-3">
              {favorites.slice(0, 3).map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handlePlay(track)}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm transition hover:border-white/30"
                >
                  <span>{track.title}</span>
                  <span className="text-xs text-white/60">
                    {formatDuration(track.duration)}
                  </span>
                </button>
              ))}
              {favorites.length === 0 && (
                <p className="text-sm text-white/60">
                  Tap Favorite on any track to add it here.
                </p>
              )}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
















