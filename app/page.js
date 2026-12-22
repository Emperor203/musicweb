"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PixelEqualizer from "./components/PixelEqualizer";
import {
  PixelDiscIcon,
  PixelHeartIcon,
  PixelLyricsIcon,
  PixelNextIcon,
  PixelPauseIcon,
  PixelPlayIcon,
  PixelPrevIcon,
  PixelRadioIcon,
  PixelRepeatIcon,
  PixelSearchIcon,
  PixelShuffleIcon,
  PixelVolumeIcon,
} from "./components/PixelIcons";

const FAVORITES_KEY = "music-web:pixel-favorites:v2";
const LEGACY_FAVORITES_KEY = "music-web:favorites";
const THEME_KEY = "music-web:pixel-theme";
const YT_KEY_STORAGE = "music-web:youtube-api-key";

const THEMES = [
  { id: "charcoal", label: "УГОЛЬ", swatch: "#e0963e", bg: "#2f2824" },
  { id: "classic", label: "СТАРАЯ", swatch: "#ff5a36", bg: "#f4ece2" },
  { id: "gameboy", label: "8-BIT", swatch: "#8bd450", bg: "#1f3023" },
  { id: "midnight", label: "НОЧЬ", swatch: "#5ea3ff", bg: "#1d273d" },
];

const SOURCES = [
  { id: "audius", label: "ПОЛНЫЕ ТРЕКИ", hint: "Audius — полные песни целиком" },
  { id: "youtube", label: "YOUTUBE", hint: "YouTube Data API — любые полные треки" },
  { id: "radio", label: "LIVE РАДИО", hint: "24/7 онлайн-потоки" },
];

const MOOD_CHIPS = [
  { label: "ТОП ЧАРТ", query: "", mode: "trending" },
  { label: "LO-FI", query: "lofi", mode: "search" },
  { label: "PHONK", query: "phonk", mode: "search" },
  { label: "SYNTHWAVE", query: "synthwave", mode: "search" },
  { label: "8-BIT", query: "chiptune", mode: "search" },
  { label: "HIP-HOP", query: "hip hop", mode: "search" },
  { label: "JAZZ", query: "jazz", mode: "search" },
  { label: "AMBIENT", query: "ambient", mode: "search" },
];

const RADIO_CHIPS = [
  { label: "УЗБ FM", query: "uzbek", mode: "search" },
  { label: "РУССКОЕ", query: "russian", mode: "search" },
  { label: "LO-FI FM", query: "lofi", mode: "search" },
  { label: "PHONK FM", query: "phonk", mode: "search" },
  { label: "SYNTHWAVE", query: "synthwave", mode: "search" },
  { label: "8-BIT FM", query: "chiptune", mode: "search" },
  { label: "HIP-HOP", query: "hiphop", mode: "search" },
  { label: "JAZZ FM", query: "jazz", mode: "search" },
];

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${mins}:${secs}`;
}

function normalizeLegacyFavorite(track) {
  if (track?.streamUrl && track?.source) return track;
  const art = track?.artwork || {};
  const artwork =
    typeof art === "string"
      ? art
      : art["1000x1000"] || art["480x480"] || art["150x150"] || "";
  const rawId = String(track?.rawId || track?.id || "").replace(/^audius:/, "");
  return {
    id: `audius:${rawId}`,
    rawId,
    source: "audius",
    sourceLabel: "AUDIUS FULL",
    isFullTrack: true,
    isLive: false,
    title: track?.title || "Untitled",
    artist: track?.artist || track?.user?.name || track?.user?.handle || "Unknown",
    album: track?.album || track?.genre || "Audius",
    genre: track?.genre || "Indie",
    duration: Number(track?.duration) || 0,
    artwork,
    streamUrl: `/api/music/stream?source=audius&id=${encodeURIComponent(rawId)}`,
    externalUrl: track?.externalUrl || "",
  };
}

export default function Home() {
  const [query, setQuery] = useState("lofi");
  const [source, setSource] = useState("audius");
  const [theme, setTheme] = useState("charcoal");
  const [ytApiKey, setYtApiKey] = useState("");
  const [ytKeyInput, setYtKeyInput] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState("");
  const [viewMode, setViewMode] = useState("discover"); // discover | favorites
  const [deckTab, setDeckTab] = useState("disc"); // disc | lyrics
  const [pixelCover, setPixelCover] = useState(true);

  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [results, setResults] = useState([]);
  const [sourceStats, setSourceStats] = useState({});
  const [favorites, setFavorites] = useState([]);

  const [current, setCurrent] = useState(null);
  const [queue, setQueue] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [shouldAutoplay, setShouldAutoplay] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState("off"); // off | all | one

  const [lyricsState, setLyricsState] = useState({
    loading: false,
    found: false,
    synced: [],
    plain: "",
  });

  const audioRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytContainerRef = useRef(null);
  const ytPollRef = useRef(null);
  const handleTrackEndedRef = useRef(null);
  const activeLyricRef = useRef(null);

  const isYoutube = current?.source === "youtube" && Boolean(current?.youtubeId);

  // Load saved favorites (migrating legacy v1 favorites automatically)
  useEffect(() => {
    try {
      const savedV2 = window.localStorage.getItem(FAVORITES_KEY);
      if (savedV2) {
        setFavorites(JSON.parse(savedV2));
        return;
      }
      const legacy = window.localStorage.getItem(LEGACY_FAVORITES_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed)) {
          setFavorites(parsed.map(normalizeLegacyFavorite));
        }
      }
    } catch {
      setFavorites([]);
    }
    try {
      const savedKey = window.localStorage.getItem(YT_KEY_STORAGE);
      if (savedKey) {
        setYtApiKey(savedKey);
        setYtKeyInput(savedKey);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function handleSaveYtKey(event) {
    event.preventDefault();
    const cleaned = ytKeyInput.trim();
    setYtApiKey(cleaned);
    try {
      if (cleaned) {
        window.localStorage.setItem(YT_KEY_STORAGE, cleaned);
        setSettingsSavedMsg("Ключ сохранён в браузере!");
      } else {
        window.localStorage.removeItem(YT_KEY_STORAGE);
        setSettingsSavedMsg("Ключ удалён.");
      }
    } catch {
      // Ignore
    }
    setTimeout(() => setSettingsSavedMsg(""), 2500);
    if (cleaned && source === "youtube") {
      fetchTracks({
        nextQuery: query,
        nextSource: "youtube",
        mode: query.trim() ? "search" : "trending",
        overrideYtKey: cleaned,
      });
    }
  }

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites]);

  const fetchTracks = useCallback(
    async ({
      nextQuery,
      nextSource,
      mode = "search",
      autoSelectFirst = false,
      overrideYtKey,
    }) => {
      const targetSource = nextSource ?? source;
      const targetQuery = (nextQuery ?? query).trim();

      if (mode !== "trending" && !targetQuery) return;

      setStatus("loading");
      setError("");
      setViewMode("discover");

      try {
        const params = new URLSearchParams({
          source: targetSource,
          mode,
          limit: "28",
        });
        if (targetQuery) {
          params.set("query", targetQuery);
        }

        const headers = {};
        const keyToUse = overrideYtKey ?? ytApiKey;
        if (targetSource === "youtube" && keyToUse) {
          headers["x-youtube-api-key"] = keyToUse;
        }

        const res = await fetch(`/api/music/search?${params.toString()}`, {
          headers,
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.error || "Ошибка поиска API.");
        }

        const list = Array.isArray(json?.data) ? json.data : [];
        setResults(list);
        setSourceStats(json?.sources || {});
        setStatus("success");

        if (autoSelectFirst && list.length > 0) {
          setCurrent((prev) => prev || list[0]);
          setQueue((prev) => (prev.length ? prev : list));
        }
      } catch (err) {
        setStatus("error");
        setError(err?.message || "Не удалось получить треки.");
      }
    },
    [query, source, ytApiKey]
  );

  // Load saved theme
  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_KEY);
      if (savedTheme && THEMES.some((t) => t.id === savedTheme)) {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
      } else {
        document.documentElement.setAttribute("data-theme", "charcoal");
      }
    } catch {
      document.documentElement.setAttribute("data-theme", "charcoal");
    }
  }, []);

  function handleThemeChange(nextTheme) {
    setTheme(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    try {
      window.localStorage.setItem(THEME_KEY, nextTheme);
    } catch {
      // Ignore storage errors
    }
  }

  // Initial load: Top trending full tracks from Audius
  useEffect(() => {
    fetchTracks({
      nextQuery: "",
      nextSource: "audius",
      mode: "trending",
      autoSelectFirst: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync audio & YouTube player volume & mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
    if (ytPlayerRef.current && typeof ytPlayerRef.current.setVolume === "function") {
      try {
        ytPlayerRef.current.setVolume(Math.round(volume * 100));
        if (muted) {
          ytPlayerRef.current.mute();
        } else {
          ytPlayerRef.current.unMute();
        }
      } catch {
        // Ignore YT player not ready
      }
    }
  }, [volume, muted, current]);

  // Auto-play when switching tracks (Audio vs YouTube)
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setAudioError("");

    if (!current) return;

    if (current.source === "youtube" && current.youtubeId) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      return;
    }

    // Pause YouTube if switching back to standard audio
    if (ytPlayerRef.current && typeof ytPlayerRef.current.pauseVideo === "function") {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // Ignore
      }
    }

    if (!shouldAutoplay || !audioRef.current) return;

    audioRef.current.load();
    audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true);
        setIsBuffering(false);
      })
      .catch(() => {
        setIsPlaying(false);
      });
    setShouldAutoplay(false);
  }, [current, shouldAutoplay]);

  // Load & control YouTube IFrame Player API for YouTube tracks
  useEffect(() => {
    if (!isYoutube || !current?.youtubeId) {
      if (ytPollRef.current) {
        clearInterval(ytPollRef.current);
        ytPollRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const videoId = current.youtubeId;
    const autoPlayNow = shouldAutoplay;
    if (shouldAutoplay) setShouldAutoplay(false);

    function startPolling() {
      if (ytPollRef.current) clearInterval(ytPollRef.current);
      ytPollRef.current = setInterval(() => {
        const p = ytPlayerRef.current;
        if (!p || typeof p.getCurrentTime !== "function") return;
        try {
          const t = p.getCurrentTime();
          const d = p.getDuration();
          if (Number.isFinite(t)) setCurrentTime(t);
          if (Number.isFinite(d) && d > 0) setDuration(d);
          if (typeof p.getPlayerState === "function") {
            const st = p.getPlayerState();
            if (st === 1) {
              setIsPlaying(true);
              setIsBuffering(false);
            } else if (st === 2 || st === 0 || st === -1 || st === 5) {
              setIsPlaying(false);
              setIsBuffering(false);
            } else if (st === 3) {
              setIsBuffering(true);
            }
          }
        } catch {
          // Ignore
        }
      }, 300);
    }

    function initOrLoad() {
      if (cancelled || !window.YT || !window.YT.Player) return;

      if (ytPlayerRef.current && typeof ytPlayerRef.current.loadVideoById === "function") {
        try {
          if (autoPlayNow) {
            ytPlayerRef.current.loadVideoById(videoId);
          } else {
            ytPlayerRef.current.cueVideoById(videoId);
          }
          startPolling();
          return;
        } catch {
          // Recreate player if needed
        }
      }

      if (!ytContainerRef.current) return;
      ytPlayerRef.current = new window.YT.Player(ytContainerRef.current, {
        height: "200",
        width: "200",
        videoId,
        playerVars: {
          autoplay: autoPlayNow ? 1 : 0,
          controls: 0,
          enablejsapi: 1,
          origin: window.location.origin,
          modestbranding: 1,
          rel: 0,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            e.target.setVolume(Math.round(volume * 100));
            if (muted) e.target.mute();
            if (autoPlayNow) e.target.playVideo();
            startPolling();
          },
          onStateChange: (e) => {
            if (cancelled) return;
            const YTState = window.YT?.PlayerState;
            if (!YTState) return;
            if (e.data === YTState.PLAYING) {
              setIsPlaying(true);
              setIsBuffering(false);
              setAudioError("");
            } else if (e.data === YTState.PAUSED) {
              setIsPlaying(false);
              setIsBuffering(false);
            } else if (e.data === YTState.BUFFERING) {
              setIsBuffering(true);
            } else if (e.data === YTState.ENDED) {
              setIsPlaying(false);
              handleTrackEndedRef.current?.();
            }
          },
          onError: () => {
            if (cancelled) return;
            setIsPlaying(false);
            setIsBuffering(false);
            setAudioError("Это видео YouTube запрещено к встраиванию — выбери другой трек.");
          },
        },
      });
    }

    if (window.YT && window.YT.Player) {
      initOrLoad();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initOrLoad();
      };
      if (!document.getElementById("yt-iframe-api")) {
        const script = document.createElement("script");
        script.id = "yt-iframe-api";
        script.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (ytPollRef.current) {
        clearInterval(ytPollRef.current);
        ytPollRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isYoutube, current?.youtubeId]);

  // Fetch synced lyrics from LRCLIB whenever track changes
  useEffect(() => {
    if (!current || current.isLive) {
      setLyricsState({ loading: false, found: false, synced: [], plain: "" });
      return;
    }

    let cancelled = false;
    setLyricsState({ loading: true, found: false, synced: [], plain: "" });

    const params = new URLSearchParams({
      title: current.title || "",
      artist: current.artist || "",
    });

    fetch(`/api/music/lyrics?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setLyricsState({
          loading: false,
          found: Boolean(data?.found),
          synced: Array.isArray(data?.synced) ? data.synced : [],
          plain: data?.plain || "",
        });
      })
      .catch(() => {
        if (cancelled) return;
        setLyricsState({ loading: false, found: false, synced: [], plain: "" });
      });

    return () => {
      cancelled = true;
    };
  }, [current]);

  const activeLyricIndex = useMemo(() => {
    if (!lyricsState.synced.length) return -1;
    let idx = -1;
    for (let i = 0; i < lyricsState.synced.length; i += 1) {
      if (lyricsState.synced[i].time <= currentTime + 0.25) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [lyricsState.synced, currentTime]);

  useEffect(() => {
    if (deckTab === "lyrics" && activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeLyricIndex, deckTab]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((item) => item.id)),
    [favorites]
  );

  const displayedTracks = viewMode === "favorites" ? favorites : results;

  const playTrack = useCallback((track, listContext) => {
    if (!track) return;
    if (Array.isArray(listContext) && listContext.length > 0) {
      setQueue(listContext);
    }
    if (current?.id === track.id && audioRef.current) {
      if (audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
      } else {
        audioRef.current.pause();
      }
      return;
    }
    setCurrent(track);
    setShouldAutoplay(true);
  }, [current]);

  const togglePlayPause = useCallback(() => {
    if (!current) return;
    if (current.source === "youtube") {
      const p = ytPlayerRef.current;
      if (!p) return;
      const ytState = typeof p.getPlayerState === "function" ? p.getPlayerState() : -1;
      if (ytState === 1 || isPlaying) {
        p.pauseVideo?.();
        setIsPlaying(false);
      } else {
        setAudioError("");
        p.playVideo?.();
        setIsPlaying(true);
      }
      return;
    }
    if (!audioRef.current) return;
    if (audioRef.current.paused) {
      setAudioError("");
      audioRef.current.play().catch(() => {
        setAudioError("Нажмите Play ещё раз для запуска потока.");
      });
    } else {
      audioRef.current.pause();
    }
  }, [current, isPlaying]);

  const stepTrack = useCallback(
    (direction) => {
      const list = queue.length > 0 ? queue : displayedTracks;
      if (!list.length) return;

      if (shuffle && list.length > 1) {
        const candidates = list.filter((t) => t.id !== current?.id);
        const picked = candidates[Math.floor(Math.random() * candidates.length)];
        if (picked) {
          setCurrent(picked);
          setShouldAutoplay(true);
        }
        return;
      }

      const idx = list.findIndex((t) => t.id === current?.id);
      const nextIdx =
        idx === -1
          ? 0
          : (idx + direction + list.length) % list.length;
      setCurrent(list[nextIdx]);
      setShouldAutoplay(true);
    },
    [queue, displayedTracks, shuffle, current]
  );

  const handleTrackEnded = useCallback(() => {
    // Live radio streams should NEVER auto-jump to another station on stream hiccup
    if (current?.isLive) {
      if (audioRef.current) {
        audioRef.current.load();
        audioRef.current.play().catch(() => {
          setIsPlaying(false);
        });
      }
      return;
    }
    if (repeatMode === "one") {
      if (current?.source === "youtube" && ytPlayerRef.current) {
        ytPlayerRef.current.seekTo?.(0, true);
        ytPlayerRef.current.playVideo?.();
        return;
      }
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
        return;
      }
    }
    const list = queue.length > 0 ? queue : displayedTracks;
    const idx = list.findIndex((t) => t.id === current?.id);
    if (repeatMode === "all" || shuffle || (idx !== -1 && idx < list.length - 1)) {
      stepTrack(1);
    } else {
      setIsPlaying(false);
    }
  }, [repeatMode, queue, displayedTracks, current, shuffle, stepTrack]);

  useEffect(() => {
    handleTrackEndedRef.current = handleTrackEnded;
  }, [handleTrackEnded]);

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e) {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === "ArrowRight" && audioRef.current && !current?.isLive) {
        audioRef.current.currentTime = Math.min(
          duration || 0,
          (audioRef.current.currentTime || 0) + 5
        );
      } else if (e.code === "ArrowLeft" && audioRef.current && !current?.isLive) {
        audioRef.current.currentTime = Math.max(
          0,
          (audioRef.current.currentTime || 0) - 5
        );
      } else if (e.key === "n" || e.key === "N") {
        stepTrack(1);
      } else if (e.key === "p" || e.key === "P") {
        stepTrack(-1);
      } else if (e.key === "m" || e.key === "M") {
        setMuted((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlayPause, stepTrack, duration, current]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    fetchTracks({ nextQuery: query, nextSource: source, mode: "search" });
  }

  function handleSourceChange(nextSource) {
    setSource(nextSource);
    setViewMode("discover");
    if (nextSource === "radio") {
      setQuery("");
      fetchTracks({
        nextQuery: "",
        nextSource: "radio",
        mode: "trending",
      });
      return;
    }
    fetchTracks({
      nextQuery: query,
      nextSource,
      mode: query.trim() ? "search" : "trending",
    });
  }

  function handleMoodClick(chip) {
    setQuery(chip.query);
    fetchTracks({
      nextQuery: chip.query,
      nextSource: source,
      mode: chip.mode,
    });
  }

  function handleSeek(event) {
    if (current?.isLive) return;
    const nextTime = Number(event.target.value);
    if (current?.source === "youtube" && ytPlayerRef.current) {
      ytPlayerRef.current.seekTo?.(nextTime, true);
      setCurrentTime(nextTime);
      return;
    }
    if (!audioRef.current) return;
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  function seekToLyric(time) {
    if (current?.isLive) return;
    if (current?.source === "youtube" && ytPlayerRef.current) {
      ytPlayerRef.current.seekTo?.(time, true);
      ytPlayerRef.current.playVideo?.();
      setCurrentTime(time);
      return;
    }
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
    setCurrentTime(time);
    if (audioRef.current.paused) {
      audioRef.current.play().catch(() => {});
    }
  }

  function toggleFavorite(track) {
    if (!track?.id) return;
    setFavorites((prev) => {
      const exists = prev.some((item) => item.id === track.id);
      if (exists) {
        return prev.filter((item) => item.id !== track.id);
      }
      return [track, ...prev].slice(0, 200);
    });
  }

  function cycleRepeat() {
    setRepeatMode((prev) =>
      prev === "off" ? "all" : prev === "all" ? "one" : "off"
    );
  }

  const totalApiCount = Object.values(sourceStats).reduce(
    (sum, n) => sum + (Number(n) || 0),
    0
  );

  return (
    <div className="min-h-screen w-full overflow-x-hidden px-3 py-3 sm:px-5 sm:py-4 lg:px-8">
      <div className="mx-auto w-full max-w-[1340px]">
        {/* TOP PIXEL HARDWARE HEADER */}
        <header className="pixel-panel px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-pixel text-[9px] text-[var(--accent)] sm:text-[10px]">
                    RESONANCE // 8-BIT DECK
                  </span>
                  <span className="inline-flex items-center gap-1.5 border border-[var(--border-mid)] bg-[var(--bg-inset)] px-2 py-0.5 text-[9px] font-bold uppercase text-[var(--ink-dim)]">
                    <span
                      className={`inline-block h-2 w-2 ${
                        isPlaying ? "bg-[var(--led-live)] pixel-blink" : "bg-[var(--border-light)]"
                      }`}
                    />
                    {isPlaying ? "ON AIR" : "STANDBY"}
                  </span>
                </div>
                <h1 className="font-pixel-display truncate text-xl font-bold leading-tight text-[var(--ink)] sm:text-2xl">
                  Пиксельный Hi-Fi плеер • Полные треки
                </h1>
              </div>
            </div>

            {/* Theme switcher + dedicated Settings button */}
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              {THEMES.map((item) => {
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleThemeChange(item.id)}
                    className={`pixel-btn px-2.5 py-1.5 text-[10px] font-bold ${
                      active ? "pixel-btn-active" : ""
                    }`}
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 border border-[var(--border-dark)]"
                      style={{ backgroundColor: item.swatch }}
                    />
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="pixel-btn pixel-btn-accent font-pixel ml-1 px-3 py-1.5 text-[9px]"
              >
                ⚙ НАСТРОЙКИ
              </button>
            </div>
          </div>
        </header>

        {/* MAIN 2-COLUMN WORKSPACE */}
        <main className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:items-start">
          {/* LEFT COLUMN: SEARCH, SOURCE SWITCHER, TRACK LIST */}
          <section className="pixel-panel min-w-0 p-4 sm:p-5">
            {/* Search Form */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Трек, артист, жанр или радио..."
                    className="pixel-inset h-12 w-full px-4 pr-10 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]">
                    <PixelSearchIcon className="h-4 w-4" />
                  </span>
                </div>
                <button
                  type="submit"
                  className="pixel-btn pixel-btn-accent font-pixel h-12 px-5 text-[11px]"
                >
                  НАЙТИ
                </button>
                <button
                  type="button"
                  onClick={() =>
                    fetchTracks({
                      nextQuery: "",
                      nextSource: source,
                      mode: "trending",
                    })
                  }
                  className="pixel-btn font-pixel h-12 px-4 text-[10px]"
                >
                  ЧАРТЫ
                </button>
              </div>

              {/* Quick Genre / Radio Chips */}
              <div className="flex flex-wrap gap-2">
                {(source === "radio" ? RADIO_CHIPS : MOOD_CHIPS).map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleMoodClick(chip)}
                    className="pixel-btn px-2.5 py-1 text-[11px] font-bold text-[var(--ink-dim)]"
                  >
                    #{chip.label}
                  </button>
                ))}
              </div>
            </form>

            {/* API Source Tabs + Favorites */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[var(--border-mid)] pt-4">
              <div className="flex flex-wrap gap-2">
                {SOURCES.map((item) => {
                  const active = viewMode === "discover" && source === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.hint}
                      onClick={() => handleSourceChange(item.id)}
                      className={`pixel-btn px-3 py-2 text-[11px] font-bold ${
                        active ? "pixel-btn-active" : ""
                      }`}
                    >
                      {item.id === "radio" && <PixelRadioIcon className="h-3.5 w-3.5" />}
                      {item.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setViewMode("favorites")}
                  className={`pixel-btn px-3 py-2 text-[11px] font-bold ${
                    viewMode === "favorites" ? "pixel-btn-active" : ""
                  }`}
                >
                  <PixelHeartIcon
                    filled={viewMode === "favorites"}
                    className="h-3.5 w-3.5 text-[#cf5b49]"
                  />
                  ИЗБРАННОЕ ({favorites.length})
                </button>
              </div>

              <div className="text-xs text-[var(--ink-muted)]">
                {status === "loading" && (
                  <span className="font-pixel text-[10px] text-[var(--accent)] pixel-blink">
                    ЗАГРУЗКА...
                  </span>
                )}
                {status === "error" && (
                  <span className="text-[var(--led-fav)]">{error}</span>
                )}
                {status === "success" && viewMode === "discover" && (
                  <span>
                    НАЙДЕНО: <strong className="text-[var(--ink)]">{results.length}</strong>
                    {totalApiCount > results.length ? ` / ${totalApiCount}` : ""}
                  </span>
                )}
              </div>
            </div>

            {/* Quick hint on YouTube tab if key not set */}
            {viewMode === "discover" && source === "youtube" && !ytApiKey && (
              <div className="pixel-inset mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs text-[var(--ink-dim)]">
                <span>Чтобы искать треки в YouTube, добавь свой API ключ в настройках.</span>
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="pixel-btn pixel-btn-accent font-pixel px-2.5 py-1 text-[9px]"
                >
                  ⚙ ВВЕСТИ КЛЮЧ
                </button>
              </div>
            )}

            {/* Track List */}
            <div className="pixel-scroll mt-4 block max-h-[760px] w-full space-y-2.5 overflow-y-auto overflow-x-hidden pr-3">
              {status === "loading" && results.length === 0 && (
                <div className="pixel-inset p-8 text-center">
                  <p className="font-pixel text-xs text-[#e0963e] pixel-blink">
                    СКАНИРОВАНИЕ МУЗЫКАЛЬНЫХ API...
                  </p>
                </div>
              )}

              {displayedTracks.length === 0 && status !== "loading" && (
                <div className="pixel-inset p-8 text-center text-sm text-[#9e9082]">
                  {viewMode === "favorites"
                    ? "В избранном пока пусто. Нажми на сердце у любого трека."
                    : "Ничего не найдено — попробуй другой запрос или переключи API."}
                </div>
              )}

              {displayedTracks.map((track, idx) => {
                const isCurrent = current?.id === track.id;
                const isFav = favoriteIds.has(track.id);
                const isThisPlaying = isCurrent && isPlaying;

                return (
                  <div
                    key={track.id}
                    onClick={() => playTrack(track, displayedTracks)}
                    className={`pixel-card w-full max-w-full min-w-0 shrink-0 overflow-hidden cursor-pointer p-3 ${
                      isCurrent ? "pixel-card-active" : ""
                    }`}
                  >
                    <div className="flex w-full min-w-0 items-center gap-3">
                      {/* Index / Mini Equalizer */}
                      <div className="hidden w-7 shrink-0 text-center font-mono text-xs text-[#7f7267] sm:block">
                        {isThisPlaying ? (
                          <div className="mx-auto flex h-4 w-4 items-end justify-center gap-[2px]">
                            <span className="h-3 w-[3px] bg-[#e0963e] pixel-blink" />
                            <span className="h-4 w-[3px] bg-[#f1e7da]" />
                            <span className="h-2 w-[3px] bg-[#e0963e] pixel-blink" />
                          </div>
                        ) : (
                          String(idx + 1).padStart(2, "0")
                        )}
                      </div>

                      {/* Pixel-framed Cover Thumbnail */}
                      <div className="pixel-inset relative h-14 w-14 shrink-0 overflow-hidden">
                        {track.artwork ? (
                          <img
                            src={track.artwork}
                            alt={track.title}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                            className={`h-full w-full object-cover ${
                              pixelCover ? "pixel-art-img" : ""
                            }`}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#7f7267]">
                            <PixelDiscIcon className="h-6 w-6" />
                          </div>
                        )}
                      </div>

                      {/* Track Meta */}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-pixel-display text-base font-bold text-[var(--ink)] sm:text-lg">
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-[var(--ink-dim)] sm:text-sm">
                          {track.artist}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase">
                          <span
                            className={`border px-1.5 py-0.5 ${
                              track.isLive
                                ? "border-[var(--led-live)] bg-[var(--bg-inset)] text-[var(--led-live)]"
                                : "border-[var(--accent)] bg-[var(--bg-inset)] text-[var(--accent)]"
                            }`}
                          >
                            {track.sourceLabel}
                          </span>
                          {track.genre && (
                            <span className="border border-[var(--border-mid)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[var(--ink-muted)]">
                              {track.genre}
                            </span>
                          )}
                          <span className="text-[var(--ink-muted)]">
                            {track.isLive ? "LIVE" : formatTime(track.duration)}
                          </span>
                        </div>
                      </div>

                      {/* Row Actions */}
                      <div
                        className="flex shrink-0 items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => playTrack(track, displayedTracks)}
                          className={`pixel-btn h-10 w-10 ${
                            isCurrent ? "pixel-btn-accent" : ""
                          }`}
                          aria-label={isThisPlaying ? "Пауза" : "Играть"}
                        >
                          {isThisPlaying ? (
                            <PixelPauseIcon className="h-4 w-4" />
                          ) : (
                            <PixelPlayIcon className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(track)}
                          className={`pixel-btn h-10 w-10 ${
                            isFav ? "border-[#cf5b49] text-[#cf5b49]" : "text-[#9e9082]"
                          }`}
                          aria-label="В избранное"
                        >
                          <PixelHeartIcon filled={isFav} className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* RIGHT COLUMN: SPINNING VINYL TURNTABLE + LYRICS + CONTROLS */}
          <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-4">
            <div className="pixel-panel min-w-0 p-4 sm:p-5">
              {/* Deck Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDeckTab("disc")}
                    className={`pixel-btn px-3 py-1.5 text-[10px] font-bold ${
                      deckTab === "disc" ? "pixel-btn-active" : ""
                    }`}
                  >
                    <PixelDiscIcon className="h-3.5 w-3.5" />
                    ВИНИЛ-ДИСК
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeckTab("lyrics")}
                    className={`pixel-btn px-3 py-1.5 text-[10px] font-bold ${
                      deckTab === "lyrics" ? "pixel-btn-active" : ""
                    }`}
                  >
                    <PixelLyricsIcon className="h-3.5 w-3.5" />
                    ТЕКСТ {lyricsState.found ? "• OK" : ""}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPixelCover((v) => !v)}
                  className={`pixel-btn px-2.5 py-1.5 text-[10px] font-bold ${
                    pixelCover ? "pixel-btn-active" : ""
                  }`}
                  title="Переключить пиксельный рендер обложек"
                >
                  8-BIT ART: {pixelCover ? "ON" : "OFF"}
                </button>
              </div>

              {current ? (
                <div className="mt-4 space-y-4">
                  {/* DECK VIEWPORT: SPINNING VINYL DISC OR SYNCED LYRICS */}
                  {deckTab === "disc" ? (
                    <div className="turntable-well flex flex-col items-center justify-center px-3 pb-3.5 pt-4">
                      {/* Top-left RPM LCD */}
                      <div className="absolute left-3 top-3 flex items-center gap-2 border border-[#3d342e] bg-[#14100e] px-2 py-1 text-[10px] font-bold text-[#b5a798]">
                        <span
                          className={`inline-block h-2 w-2 ${
                            isPlaying ? "bg-[#e0963e] pixel-blink" : "bg-[#5a4e46]"
                          }`}
                        />
                        {isBuffering
                          ? "BUFFER"
                          : isPlaying
                            ? "33 RPM"
                            : "PAUSED"}
                      </div>

                      {/* Vinyl Stage: platter + anchored tonearm so needle always touches the disc */}
                      <div className="vinyl-stage">
                        {/* Animated Pixel Tonearm */}
                        <div className="tonearm-assembly" aria-hidden="true">
                          <div className="tonearm-pivot">
                            <div className="tonearm-pivot-dot" />
                          </div>
                          <div
                            className={`tonearm-arm ${isPlaying ? "is-engaged" : ""}`}
                          >
                            <div className="tonearm-rod" />
                            <div className="tonearm-headshell" />
                          </div>
                        </div>

                        {/* Spinning Vinyl Platter with Moving Album Cover */}
                        <div
                          className="vinyl-platter-ring cursor-pointer"
                          onClick={togglePlayPause}
                          title={isPlaying ? "Нажми, чтобы поставить на паузу" : "Нажми, чтобы запустить диск"}
                        >
                          <div
                            className={`vinyl-disc ${isPlaying ? "is-spinning" : ""}`}
                          >
                            {/* Pixel notch so spin is clearly visible */}
                            <span className="vinyl-notch" />

                            {/* Spinning Album Cover Art */}
                            <div className="vinyl-label">
                              {current.artwork ? (
                                <img
                                  src={current.artwork}
                                  alt={current.title}
                                  className={`h-full w-full object-cover ${
                                    pixelCover ? "pixel-art-img" : ""
                                  }`}
                                />
                              ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center bg-[#28221e] text-[#9e9082]">
                                  <PixelDiscIcon className="h-10 w-10" />
                                  <span className="font-pixel mt-1 text-[8px]">
                                    RESONANCE
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Center Spindle */}
                            <div className="vinyl-spindle" />
                          </div>
                        </div>
                      </div>

                      {/* Bottom Deck Strip */}
                      <div className="mt-4 flex w-full items-center justify-between text-[10px] font-bold uppercase text-[#8f8275]">
                        <span>{current.sourceLabel}</span>
                        <span>
                          {current.isLive
                            ? "LIVE STREAM"
                            : current.isFullTrack
                              ? "FULL TRACK"
                              : "PREVIEW 30S"}
                        </span>
                      </div>
                    </div>
                  ) : (
                    /* SYNCED LYRICS PANEL (LRCLIB API) */
                    <div className="pixel-inset pixel-scroll h-[265px] overflow-y-auto p-3.5">
                      {lyricsState.loading ? (
                        <div className="flex h-full items-center justify-center">
                          <span className="font-pixel text-[10px] text-[#e0963e] pixel-blink">
                            ПОИСК ТЕКСТА В LRCLIB...
                          </span>
                        </div>
                      ) : lyricsState.synced.length > 0 ? (
                        <div className="space-y-2.5">
                          {lyricsState.synced.map((line, i) => {
                            const isActive = i === activeLyricIndex;
                            return (
                              <button
                                key={`${line.time}-${i}`}
                                ref={isActive ? activeLyricRef : null}
                                type="button"
                                onClick={() => seekToLyric(line.time)}
                                className={`block w-full text-left font-pixel-display text-base leading-snug transition ${
                                  isActive
                                    ? "bg-[#35291e] px-2 py-1 font-bold text-[#f0ae58] border-l-4 border-[#e0963e]"
                                    : "px-2 py-0.5 text-[#8f8275] hover:text-[#f1e7da]"
                                }`}
                              >
                                <span className="mr-2 font-mono text-[10px] text-[#6e6057]">
                                  {formatTime(line.time)}
                                </span>
                                {line.text}
                              </button>
                            );
                          })}
                        </div>
                      ) : lyricsState.plain ? (
                        <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#d9cbb8]">
                          {lyricsState.plain}
                        </pre>
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-[#8f8275]">
                          <PixelLyricsIcon className="h-6 w-6 text-[#6e6057]" />
                          <p>
                            {current.isLive
                              ? "Для прямого радио текст недоступен."
                              : "Текст для этого трека не найден в базе LRCLIB."}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* LIVE PIXEL SPECTRUM EQUALIZER */}
                  <PixelEqualizer audioRef={audioRef} isPlaying={isPlaying} />

                  {/* NOW PLAYING TRACK READOUT */}
                  <div className="pixel-inset flex items-start justify-between gap-3 px-3.5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-pixel-display text-xl font-bold text-[var(--ink)]">
                        {current.title}
                      </p>
                      <p className="truncate text-xs text-[var(--ink-dim)]">
                        {current.artist}
                        {current.album ? ` — ${current.album}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(current)}
                      className={`pixel-btn h-10 w-10 shrink-0 ${
                        favoriteIds.has(current.id)
                          ? "border-[var(--led-fav)] text-[var(--led-fav)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                      aria-label="Добавить в избранное"
                    >
                      <PixelHeartIcon
                        filled={favoriteIds.has(current.id)}
                        className="h-4 w-4"
                      />
                    </button>
                  </div>

                  {audioError && (
                    <div className="border-2 border-[#cf5b49] bg-[#2a1714] px-3 py-2 text-xs text-[#f0a599]">
                      {audioError}
                    </div>
                  )}

                  {/* PIXEL SEEK BAR */}
                  <div className="space-y-1.5">
                    <input
                      type="range"
                      min="0"
                      max={current.isLive ? 1 : duration || current.duration || 0}
                      step="0.1"
                      value={current.isLive ? 1 : currentTime}
                      disabled={current.isLive}
                      onChange={handleSeek}
                      className="pixel-range w-full disabled:opacity-50"
                      aria-label="Перемотка трека"
                    />
                    <div className="flex items-center justify-between font-pixel text-[10px] text-[var(--ink-dim)]">
                      <span>{current.isLive ? "LIVE" : formatTime(currentTime)}</span>
                      <span>
                        {current.isLive
                          ? "24/7 STREAM"
                          : formatTime(duration || current.duration)}
                      </span>
                    </div>
                  </div>

                  {/* WORKING TRANSPORT CONTROLS */}
                  <div className="flex items-center justify-center gap-2.5 pt-1 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => setShuffle((v) => !v)}
                      className={`pixel-btn h-11 w-11 ${
                        shuffle ? "pixel-btn-active" : "text-[#b5a798]"
                      }`}
                      title="Перемешать"
                      aria-label="Перемешать"
                    >
                      <PixelShuffleIcon className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => stepTrack(-1)}
                      className="pixel-btn h-11 w-11"
                      title="Предыдущий трек (P)"
                      aria-label="Предыдущий трек"
                    >
                      <PixelPrevIcon className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={togglePlayPause}
                      className="pixel-btn pixel-btn-accent h-14 w-16"
                      title="Старт / Пауза (Space)"
                      aria-label={isPlaying ? "Пауза" : "Играть"}
                    >
                      {isPlaying ? (
                        <PixelPauseIcon className="h-6 w-6" />
                      ) : (
                        <PixelPlayIcon className="h-6 w-6" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => stepTrack(1)}
                      className="pixel-btn h-11 w-11"
                      title="Следующий трек (N)"
                      aria-label="Следующий трек"
                    >
                      <PixelNextIcon className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={cycleRepeat}
                      className={`pixel-btn relative h-11 w-11 ${
                        repeatMode !== "off" ? "pixel-btn-active" : "text-[#b5a798]"
                      }`}
                      title={`Повтор: ${repeatMode.toUpperCase()}`}
                      aria-label="Повтор"
                    >
                      <PixelRepeatIcon className="h-4 w-4" />
                      {repeatMode === "one" && (
                        <span className="font-pixel absolute -right-1 -top-1 bg-[#e0963e] px-1 text-[8px] text-[#16110e]">
                          1
                        </span>
                      )}
                    </button>
                  </div>

                  {/* VOLUME CONTROL */}
                  <div className="flex items-center gap-3 border-t-2 border-[var(--border-mid)] pt-3">
                    <button
                      type="button"
                      onClick={() => setMuted((v) => !v)}
                      className="pixel-btn h-9 w-9 shrink-0"
                      aria-label={muted ? "Включить звук" : "Выключить звук"}
                    >
                      <PixelVolumeIcon
                        muted={muted || volume === 0}
                        className="h-4 w-4"
                      />
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={muted ? 0 : volume}
                      onChange={(e) => {
                        setMuted(false);
                        setVolume(Number(e.target.value));
                      }}
                      className="pixel-range flex-1"
                      aria-label="Громкость"
                    />
                    <span className="w-10 text-right font-mono text-xs text-[var(--ink-dim)]">
                      {Math.round((muted ? 0 : volume) * 100)}%
                    </span>
                  </div>

                  <p className="text-center text-[10px] text-[var(--ink-muted)]">
                    SPACE: пауза • ←/→: ±5с • N/P: трек • M: звук
                  </p>

                  {/* HIDDEN YOUTUBE IFRAME MOUNT */}
                  <div className="pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[200px] overflow-hidden opacity-0">
                    <div ref={ytContainerRef} />
                  </div>

                  {/* AUDIO ELEMENT */}
                  <audio
                    ref={audioRef}
                    src={isYoutube ? undefined : current.streamUrl}
                    crossOrigin="anonymous"
                    onTimeUpdate={() => {
                      if (audioRef.current) {
                        setCurrentTime(audioRef.current.currentTime || 0);
                      }
                    }}
                    onLoadedMetadata={() => {
                      if (audioRef.current) {
                        setDuration(
                          Number.isFinite(audioRef.current.duration)
                            ? audioRef.current.duration
                            : 0
                        );
                      }
                    }}
                    onWaiting={() => setIsBuffering(true)}
                    onPlaying={() => {
                      setIsBuffering(false);
                      setIsPlaying(true);
                      setAudioError("");
                    }}
                    onPause={() => setIsPlaying(false)}
                    onEnded={handleTrackEnded}
                    onError={() => {
                      setIsBuffering(false);
                      setIsPlaying(false);
                      setAudioError(
                        "Поток временно недоступен — попробуй другой трек или источник API."
                      );
                    }}
                    className="hidden"
                  />
                </div>
              ) : (
                <div className="pixel-inset mt-4 p-8 text-center text-sm text-[#9e9082]">
                  Выбери любой трек слева, чтобы поставить пластинку на диск.
                </div>
              )}
            </div>

            {/* 3D CASSETTE CRATE (FAVORITES) */}
            <div className="pixel-panel p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="font-pixel text-[10px] text-[var(--accent)]">
                  КАССЕТЫ // ИЗБРАННОЕ
                </span>
                <span className="text-xs text-[var(--ink-muted)]">{favorites.length} шт.</span>
              </div>

              <div className="cassette-crate mt-3">
                {favorites.length > 0 ? (
                  <div className="cassette-crate-rail">
                    {favorites.slice(0, 6).map((track, idx) => {
                      const isThis = current?.id === track.id;
                      const isSpin = isThis && isPlaying;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => playTrack(track, favorites)}
                          className={`cassette-3d text-left ${isThis ? "is-active" : ""}`}
                        >
                          {/* Top 3D cassette spine */}
                          <div className="cassette-spine font-mono">
                            <span>SIDE A • #{String(idx + 1).padStart(2, "0")}</span>
                            <span>
                              {track.isLive ? "LIVE FM" : formatTime(track.duration)}
                            </span>
                          </div>

                          {/* Cassette front body with cover art + reels */}
                          <div className="flex items-center gap-2.5 p-2.5">
                            <div className="pixel-inset h-11 w-11 shrink-0 overflow-hidden">
                              {track.artwork ? (
                                <img
                                  src={track.artwork}
                                  alt={track.title}
                                  loading="lazy"
                                  className={`h-full w-full object-cover ${
                                    pixelCover ? "pixel-art-img" : ""
                                  }`}
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[var(--ink-muted)]">
                                  <PixelDiscIcon className="h-5 w-5" />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate font-pixel-display text-sm font-bold text-[var(--ink)]">
                                {track.title}
                              </p>
                              <p className="truncate text-[10px] text-[var(--ink-muted)]">
                                {track.artist}
                              </p>
                            </div>

                            {/* Dual pixel cassette tape reels */}
                            <div className="flex shrink-0 items-center gap-1.5 border border-[var(--border-mid)] bg-[var(--bg-inset)] px-1.5 py-1">
                              <span
                                className={`cassette-reel ${isSpin ? "is-spinning" : ""}`}
                              />
                              <span
                                className={`cassette-reel ${isSpin ? "is-spinning" : ""}`}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
                    Коробка пуста — нажми на сердце у любого трека, чтобы положить кассету сюда.
                  </p>
                )}

                {/* Front wooden/metal lip of the 3D cassette box */}
                <div className="cassette-crate-lip font-pixel">
                  <span>TAPE BOX</span>
                  <span>{favorites.length > 0 ? "НАЖМИ НА КАССЕТУ" : "EMPTY"}</span>
                </div>
              </div>
            </div>
          </aside>
        </main>
      </div>

      {/* DEDICATED PIXEL SETTINGS MODAL */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="pixel-panel w-full max-w-lg p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-[var(--border-mid)] pb-3">
              <span className="font-pixel text-xs text-[var(--accent)]">
                ⚙ НАСТРОЙКИ САЙТА
              </span>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="pixel-btn font-pixel px-2.5 py-1 text-[10px]"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-5">
              {/* YouTube API Key Section */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="font-pixel text-[9px] text-[var(--ink)]">
                    YOUTUBE API КЛЮЧ
                  </label>
                  <span
                    className={`text-[10px] font-bold ${
                      ytApiKey ? "text-[var(--led-live)]" : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {ytApiKey ? "● СОХРАНЁН" : "○ НЕ ЗАДАН"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                  Хранится только локально в твоём браузере (никто другой его не видит).
                </p>
                <form onSubmit={handleSaveYtKey} className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="password"
                    value={ytKeyInput}
                    onChange={(e) => setYtKeyInput(e.target.value)}
                    placeholder="Вставь ключ AIzaSy..."
                    className="pixel-inset h-10 flex-1 px-3 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    className="pixel-btn pixel-btn-accent font-pixel h-10 px-4 text-[9px]"
                  >
                    СОХРАНИТЬ
                  </button>
                </form>
                {settingsSavedMsg && (
                  <p className="mt-1.5 text-xs font-bold text-[var(--led-live)]">
                    {settingsSavedMsg}
                  </p>
                )}
              </div>

              {/* Theme Picker */}
              <div className="border-t-2 border-[var(--border-mid)] pt-4">
                <p className="font-pixel text-[9px] text-[var(--ink)]">
                  ЦВЕТОВАЯ ТЕМА
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {THEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleThemeChange(item.id)}
                      className={`pixel-btn px-2.5 py-2 text-[10px] font-bold ${
                        theme === item.id ? "pixel-btn-active" : ""
                      }`}
                    >
                      <span
                        className="inline-block h-2.5 w-2.5 border border-[var(--border-dark)]"
                        style={{ backgroundColor: item.swatch }}
                      />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Visual Options */}
              <div className="flex items-center justify-between border-t-2 border-[var(--border-mid)] pt-4">
                <div>
                  <p className="font-pixel text-[9px] text-[var(--ink)]">
                    ПИКСЕЛЬНЫЕ ОБЛОЖКИ (8-BIT ART)
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                    Пиксельный рендер обложек на диске и в списке.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPixelCover((v) => !v)}
                  className={`pixel-btn px-3 py-1.5 text-[10px] font-bold ${
                    pixelCover ? "pixel-btn-active" : ""
                  }`}
                >
                  {pixelCover ? "ON" : "OFF"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
