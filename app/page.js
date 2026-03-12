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
    <div className="min-h-screen px-6 py-10 md:px-12 lg:px-20">
      <header className="fade-up">
        <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-4 py-2 text-xs uppercase tracking-[0.3em] text-[#d54a2a] shadow-sm">
          Audius Powered
        </div>
        <div className="mt-6 max-w-3xl">
          <h1 className="font-display text-4xl leading-tight text-[#16161a] md:text-6xl">
            Resonance — найди трек, сохрани вайб, нажми play.
          </h1>
          <p className="mt-4 text-lg text-[#4a4b57] md:text-xl">
            Ищи миллионы треков в Audius, слушай сразу и храни избранное в
            одном месте.
          </p>
        </div>
      </header>

      <section className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="fade-up delay-1 rounded-3xl border border-black/10 bg-white/70 p-6 backdrop-blur card-glow md:p-8">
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
                className="h-12 rounded-2xl bg-[#ff5a36] px-6 text-base font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-[#e64a2a]"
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

          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1b1b21]">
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
            <div className="text-sm text-[#7a7b86]">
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
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#f3e4d8]">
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
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlay(track)}
                        className="rounded-full border border-black/10 bg-[#16161a] px-4 py-2 text-sm font-semibold text-white transition hover:bg-black"
                      >
                        Play
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(track)}
                        className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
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
          <div className="rounded-3xl border border-black/10 bg-white/80 p-6 card-glow">
            <p className="text-xs uppercase tracking-[0.3em] text-[#d54a2a]">
              Now Playing
            </p>
            {current ? (
              <div className="mt-4">
                <div className="flex items-center gap-4">
                  <div className="h-20 w-20 overflow-hidden rounded-3xl bg-[#f3e4d8]">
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
                  <div>
                    <p className="text-lg font-semibold text-[#1b1b21]">
                      {current.title}
                    </p>
                    <p className="text-sm text-[#6a6b75]">
                      {current?.user?.name || current?.user?.handle || "Unknown"}
                    </p>
                    <p className="text-xs text-[#7a7b86]">
                      {formatDuration(current.duration)}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <audio
                    ref={audioRef}
                    src={`/api/audius/stream?id=${current.id}`}
                    controls
                    className="w-full"
                  />
                </div>
                <p className="mt-4 text-xs text-[#7a7b86]">
                  Streaming is proxied through the app for Audius API headers.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#6c6d76]">
                Search for a track to begin listening.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-black/10 bg-[#16161a] p-6 text-white">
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
