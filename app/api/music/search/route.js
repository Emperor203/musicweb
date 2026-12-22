export const dynamic = "force-dynamic";

const AUDIUS_BASES = [
  "https://api.audius.co/v1",
  "https://discoveryprovider.audius.co/v1",
  "https://discoveryprovider2.audius.co/v1",
];
const DEEZER_BASE = "https://api.deezer.com";
const ITUNES_BASE = "https://itunes.apple.com/search";
const YOUTUBE_SEARCH_BASE = "https://www.googleapis.com/youtube/v3/search";
const RADIO_BASES = [
  "https://de1.api.radio-browser.info/json",
  "https://fr1.api.radio-browser.info/json",
  "https://at1.api.radio-browser.info/json",
];

function getAudiusHeaders() {
  const headers = new Headers({ Accept: "application/json" });
  const token =
    process.env.AUDIUS_API_BEARER ||
    process.env.AUDIUS_API_KEY ||
    process.env.AUDIUS_BEARER_TOKEN ||
    "";
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 6500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function pickAudiusArtwork(artwork) {
  if (!artwork) return "";
  return (
    artwork["1000x1000"] ||
    artwork["480x480"] ||
    artwork["150x150"] ||
    artwork["100x100"] ||
    ""
  );
}

function normalizeAudiusTrack(track) {
  if (!track?.id) return null;
  return {
    id: `audius:${track.id}`,
    rawId: String(track.id),
    source: "audius",
    sourceLabel: "AUDIUS FULL",
    isFullTrack: true,
    isLive: false,
    title: track.title || "Untitled",
    artist: track?.user?.name || track?.user?.handle || "Unknown Artist",
    album: track.genre || "Audius",
    genre: track.genre || "Indie",
    duration: Number(track.duration) || 0,
    artwork: pickAudiusArtwork(track.artwork),
    streamUrl: `/api/music/stream?source=audius&id=${encodeURIComponent(track.id)}`,
    externalUrl: track.permalink ? `https://audius.co${track.permalink}` : "",
    playCount: Number(track.play_count) || 0,
  };
}

function normalizeDeezerTrack(track) {
  if (!track?.id || !track?.preview) return null;
  const artwork =
    track?.album?.cover_xl ||
    track?.album?.cover_big ||
    track?.album?.cover_medium ||
    track?.artist?.picture_big ||
    "";
  return {
    id: `deezer:${track.id}`,
    rawId: String(track.id),
    source: "deezer",
    sourceLabel: "DEEZER 30S",
    isFullTrack: false,
    isLive: false,
    title: track.title_short || track.title || "Untitled",
    artist: track?.artist?.name || "Unknown Artist",
    album: track?.album?.title || "Single",
    genre: "Global Catalog",
    duration: Number(track.duration) || 30,
    artwork,
    streamUrl: `/api/music/stream?source=deezer&id=${encodeURIComponent(track.id)}`,
    externalUrl: track.link || "",
    playCount: Number(track.rank) || 0,
  };
}

function normalizeItunesTrack(track) {
  if (!track?.trackId || !track?.previewUrl) return null;
  const artwork = (track.artworkUrl100 || track.artworkUrl60 || "").replace(
    /\/\d+x\d+bb\./,
    "/600x600bb."
  );
  return {
    id: `itunes:${track.trackId}`,
    rawId: String(track.trackId),
    source: "itunes",
    sourceLabel: "ITUNES 30S",
    isFullTrack: false,
    isLive: false,
    title: track.trackName || "Untitled",
    artist: track.artistName || "Unknown Artist",
    album: track.collectionName || "Single",
    genre: track.primaryGenreName || "Music",
    duration: Math.round((Number(track.trackTimeMillis) || 30000) / 1000),
    artwork,
    streamUrl: `/api/music/stream?source=itunes&url=${encodeURIComponent(track.previewUrl)}`,
    externalUrl: track.trackViewUrl || "",
    playCount: 0,
  };
}

function normalizeRadioStation(station) {
  if (!station?.stationuuid || !station?.url_resolved) return null;
  const tags = (station.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  return {
    id: `radio:${station.stationuuid}`,
    rawId: String(station.stationuuid),
    source: "radio",
    sourceLabel: `LIVE ${station.bitrate ? `${station.bitrate}K` : "FM"}`,
    isFullTrack: true,
    isLive: true,
    title: (station.name || "Live Station").trim().slice(0, 80),
    artist: [station.countrycode, tags[0] || "LIVE STREAM"]
      .filter(Boolean)
      .join(" • "),
    album: "Radio Browser",
    genre: tags[0] || "Radio",
    duration: 0,
    artwork: station.favicon && station.favicon.startsWith("https://") ? station.favicon : "",
    streamUrl: `/api/music/stream?source=radio&id=${encodeURIComponent(station.stationuuid)}`,
    externalUrl: station.homepage || "",
    playCount: Number(station.clickcount) || 0,
  };
}

function decodeHtmlEntities(text) {
  return (text || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function normalizeYoutubeTrack(item) {
  const videoId = item?.id?.videoId;
  const snippet = item?.snippet;
  if (!videoId || !snippet) return null;
  const artwork =
    snippet?.thumbnails?.high?.url ||
    snippet?.thumbnails?.medium?.url ||
    snippet?.thumbnails?.default?.url ||
    "";
  return {
    id: `youtube:${videoId}`,
    rawId: String(videoId),
    youtubeId: String(videoId),
    source: "youtube",
    sourceLabel: "YOUTUBE FULL",
    isFullTrack: true,
    isLive: false,
    title: decodeHtmlEntities(snippet.title || "YouTube Track"),
    artist: decodeHtmlEntities(snippet.channelTitle || "YouTube"),
    album: "YouTube Music",
    genre: "YouTube",
    duration: 0,
    artwork,
    streamUrl: "",
    externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
    playCount: 0,
  };
}

async function queryYoutube(query, mode, limit, customApiKey = "") {
  const apiKey = customApiKey || process.env.YOUTUBE_API_KEY || "";
  if (!apiKey) {
    throw new Error("Вставь свой YouTube API ключ в поле выше (или добавь YOUTUBE_API_KEY на хостинге).");
  }
  const q = mode === "trending" || !query ? "top music hits official audio" : `${query} audio`;
  const url = new URL(YOUTUBE_SEARCH_BASE);
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("videoCategoryId", "10");
  url.searchParams.set("videoEmbeddable", "true");
  url.searchParams.set("maxResults", String(Math.min(limit, 25)));
  url.searchParams.set("q", q);
  url.searchParams.set("key", apiKey);

  const json = await fetchJsonWithTimeout(url.toString(), {}, 8000);
  const items = Array.isArray(json?.items) ? json.items : [];
  return items.map(normalizeYoutubeTrack).filter(Boolean);
}

async function queryAudius(query, mode, limit) {
  const headers = getAudiusHeaders();
  for (const base of AUDIUS_BASES) {
    try {
      const url = new URL(
        mode === "trending" ? `${base}/tracks/trending` : `${base}/tracks/search`
      );
      if (mode !== "trending") {
        url.searchParams.set("query", query);
      }
      url.searchParams.set("limit", String(limit));
      url.searchParams.set("app_name", "music-web");
      const json = await fetchJsonWithTimeout(url.toString(), { headers });
      const items = Array.isArray(json?.data) ? json.data : [];
      return items.map(normalizeAudiusTrack).filter(Boolean);
    } catch {
      continue;
    }
  }
  return [];
}

async function queryDeezer(query, mode, limit) {
  const url =
    mode === "trending"
      ? `${DEEZER_BASE}/chart/0/tracks?limit=${limit}`
      : `${DEEZER_BASE}/search?q=${encodeURIComponent(query)}&limit=${limit}`;
  const json = await fetchJsonWithTimeout(url);
  const items = Array.isArray(json?.data) ? json.data : [];
  return items.map(normalizeDeezerTrack).filter(Boolean);
}

async function queryItunes(query, mode, limit) {
  const term = mode === "trending" ? "top hits 2025" : query;
  const url = `${ITUNES_BASE}?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}`;
  const json = await fetchJsonWithTimeout(url);
  const items = Array.isArray(json?.results) ? json.results : [];
  return items.map(normalizeItunesTrack).filter(Boolean);
}

const CURATED_RADIO_STATIONS = [
  {
    id: "radio:curated-groovesalad",
    rawId: "curated-groovesalad",
    source: "radio",
    sourceLabel: "LIVE 128K",
    isFullTrack: true,
    isLive: true,
    title: "SomaFM — Groove Salad (Ambient / Lo-Fi)",
    artist: "US • LO-FI / CHILL",
    album: "SomaFM 24/7",
    genre: "lofi",
    duration: 0,
    artwork: "https://somafm.com/img3/groovesalad-400.jpg",
    streamUrl: "/api/music/stream?source=radio&id=curated-groovesalad",
    externalUrl: "https://somafm.com/groovesalad/",
    playCount: 99999,
  },
  {
    id: "radio:curated-vaporwaves",
    rawId: "curated-vaporwaves",
    source: "radio",
    sourceLabel: "LIVE 128K",
    isFullTrack: true,
    isLive: true,
    title: "SomaFM — Vaporwaves (Synthwave / Retrowave)",
    artist: "US • SYNTHWAVE",
    album: "SomaFM 24/7",
    genre: "synthwave",
    duration: 0,
    artwork: "https://somafm.com/img3/vaporwaves-400.jpg",
    streamUrl: "/api/music/stream?source=radio&id=curated-vaporwaves",
    externalUrl: "https://somafm.com/vaporwaves/",
    playCount: 95000,
  },
  {
    id: "radio:curated-nightride",
    rawId: "curated-nightride",
    source: "radio",
    sourceLabel: "LIVE 192K",
    isFullTrack: true,
    isLive: true,
    title: "Nightride FM — Outrun & Cyberpunk Synthwave",
    artist: "INTL • SYNTHWAVE",
    album: "Nightride FM",
    genre: "synthwave",
    duration: 0,
    artwork: "",
    streamUrl: "/api/music/stream?source=radio&id=curated-nightride",
    externalUrl: "https://nightride.fm/",
    playCount: 92000,
  },
  {
    id: "radio:curated-defcon",
    rawId: "curated-defcon",
    source: "radio",
    sourceLabel: "LIVE 128K",
    isFullTrack: true,
    isLive: true,
    title: "SomaFM — DEF CON Radio (Hacking / Electronic)",
    artist: "US • ELECTRONIC",
    album: "SomaFM 24/7",
    genre: "electronic",
    duration: 0,
    artwork: "https://somafm.com/img3/defcon-400.jpg",
    streamUrl: "/api/music/stream?source=radio&id=curated-defcon",
    externalUrl: "https://somafm.com/defcon/",
    playCount: 89000,
  },
  {
    id: "radio:curated-lush",
    rawId: "curated-lush",
    source: "radio",
    sourceLabel: "LIVE 128K",
    isFullTrack: true,
    isLive: true,
    title: "SomaFM — Lush (Dreamy Electronic & Vocals)",
    artist: "US • CHILL",
    album: "SomaFM 24/7",
    genre: "lofi",
    duration: 0,
    artwork: "https://somafm.com/img3/lush-400.jpg",
    streamUrl: "/api/music/stream?source=radio&id=curated-lush",
    externalUrl: "https://somafm.com/lush/",
    playCount: 86000,
  },
  {
    id: "radio:curated-sonicuniverse",
    rawId: "curated-sonicuniverse",
    source: "radio",
    sourceLabel: "LIVE 128K",
    isFullTrack: true,
    isLive: true,
    title: "SomaFM — Sonic Universe (Nu-Jazz & Avant-Garde)",
    artist: "US • JAZZ",
    album: "SomaFM 24/7",
    genre: "jazz",
    duration: 0,
    artwork: "https://somafm.com/img3/sonicuniverse-400.jpg",
    streamUrl: "/api/music/stream?source=radio&id=curated-sonicuniverse",
    externalUrl: "https://somafm.com/sonicuniverse/",
    playCount: 84000,
  },
  {
    id: "radio:curated-indiepop",
    rawId: "curated-indiepop",
    source: "radio",
    sourceLabel: "LIVE 128K",
    isFullTrack: true,
    isLive: true,
    title: "SomaFM — Indie Pop Rocks!",
    artist: "US • ROCK / INDIE",
    album: "SomaFM 24/7",
    genre: "rock",
    duration: 0,
    artwork: "https://somafm.com/img3/indiepop-400.jpg",
    streamUrl: "/api/music/stream?source=radio&id=curated-indiepop",
    externalUrl: "https://somafm.com/indiepop/",
    playCount: 82000,
  },
  {
    id: "radio:curated-beatblender",
    rawId: "curated-beatblender",
    source: "radio",
    sourceLabel: "LIVE 128K",
    isFullTrack: true,
    isLive: true,
    title: "SomaFM — Beat Blender (Deep House & Downtempo)",
    artist: "US • HOUSE / HIP-HOP",
    album: "SomaFM 24/7",
    genre: "hiphop",
    duration: 0,
    artwork: "https://somafm.com/img3/beatblender-400.jpg",
    streamUrl: "/api/music/stream?source=radio&id=curated-beatblender",
    externalUrl: "https://somafm.com/beatblender/",
    playCount: 80000,
  },
];

async function queryRadio(query, mode, limit) {
  const raw = (query || "").trim().toLowerCase();
  const isUzbek =
    raw.includes("узб") ||
    raw.includes("uzb") ||
    raw.includes("ozbek") ||
    raw.includes("o'zbek") ||
    raw.includes("tashkent") ||
    raw.includes("ташкент");

  const tagMap = {
    "русское": "russian",
    "русское радио": "russian",
    "lofi fm": "lofi",
    "phonk fm": "phonk",
    "8-bit fm": "chiptune",
    "jazz fm": "jazz",
    "rock fm": "rock",
  };
  const mapped = tagMap[raw] || raw;
  const tag =
    mode === "trending" || !mapped
      ? "lofi"
      : mapped.split(/\s+/)[0];

  let apiStations = [];
  for (const base of RADIO_BASES) {
    try {
      let items = [];
      if (isUzbek) {
        const uzUrl = `${base}/stations/bycountrycodeexact/UZ?hidebroken=true&order=clickcount&reverse=true&limit=${limit}`;
        items = await fetchJsonWithTimeout(uzUrl, {
          headers: { "User-Agent": "ResonancePixelDeck/2.0" },
        });
        if (!Array.isArray(items) || items.length < 4) {
          const uzTag = await fetchJsonWithTimeout(
            `${base}/stations/search?tag=uzbek&hidebroken=true&order=clickcount&reverse=true&limit=${limit}`,
            { headers: { "User-Agent": "ResonancePixelDeck/2.0" } }
          );
          items = [...(Array.isArray(items) ? items : []), ...(Array.isArray(uzTag) ? uzTag : [])];
        }
      } else {
        const searchUrl =
          mode === "trending" || !mapped
            ? `${base}/stations/search?tag=lofi&codec=MP3&hidebroken=true&order=clickcount&reverse=true&limit=${limit}`
            : `${base}/stations/search?name=${encodeURIComponent(mapped)}&codec=MP3&hidebroken=true&order=clickcount&reverse=true&limit=${limit}`;
        items = await fetchJsonWithTimeout(searchUrl, {
          headers: { "User-Agent": "ResonancePixelDeck/2.0" },
        });
        if (!Array.isArray(items) || items.length < 6) {
          const tagUrl = `${base}/stations/search?tag=${encodeURIComponent(tag)}&codec=MP3&hidebroken=true&order=clickcount&reverse=true&limit=${limit}`;
          const byTag = await fetchJsonWithTimeout(tagUrl, {
            headers: { "User-Agent": "ResonancePixelDeck/2.0" },
          });
          items = [...(Array.isArray(items) ? items : []), ...(Array.isArray(byTag) ? byTag : [])];
        }
      }
      const seen = new Set();
      apiStations = items
        .filter((s) => {
          if (!s?.stationuuid || seen.has(s.stationuuid)) return false;
          if (s.hls === 1 || s.lastcheckok === 0) return false;
          const url = s.url_resolved || "";
          if (!url.startsWith("http")) return false;
          seen.add(s.stationuuid);
          return true;
        })
        .slice(0, limit)
        .map(normalizeRadioStation)
        .filter(Boolean);
      if (apiStations.length > 0) break;
    } catch {
      continue;
    }
  }

  // Filter curated stations that match the query/tag, or include all as rock-solid defaults
  const matchingCurated =
    mode === "trending" || !mapped
      ? CURATED_RADIO_STATIONS
      : CURATED_RADIO_STATIONS.filter(
          (s) =>
            s.title.toLowerCase().includes(mapped) ||
            s.genre.toLowerCase().includes(tag) ||
            s.artist.toLowerCase().includes(tag)
        );

  const combined = [...matchingCurated, ...apiStations];
  if (combined.length === 0) {
    return CURATED_RADIO_STATIONS.slice(0, limit);
  }
  return combined.slice(0, limit);
}

function interleaveAndDedupe(lists, limit) {
  const result = [];
  const seenKeys = new Set();
  const maxLen = Math.max(0, ...lists.map((l) => l.length));

  for (let i = 0; i < maxLen && result.length < limit; i += 1) {
    for (const list of lists) {
      if (result.length >= limit) break;
      const item = list[i];
      if (!item) continue;
      const key = `${item.title.toLowerCase().replace(/[^a-zа-я0-9]/gi, "")}::${item.artist
        .toLowerCase()
        .replace(/[^a-zа-я0-9]/gi, "")}`;
      if (seenKeys.has(key) && item.source !== "audius") continue;
      seenKeys.add(key);
      result.push(item);
    }
  }
  return result;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("query") || "").trim();
  const source = (searchParams.get("source") || "all").toLowerCase();
  const mode = (searchParams.get("mode") || (query ? "search" : "trending")).toLowerCase();
  const limit = Math.min(Math.max(parseInt(searchParams.get("limit") || "24", 10) || 24, 1), 40);

  if (mode !== "trending" && !query) {
    return Response.json({ error: "Missing query parameter." }, { status: 400 });
  }

  try {
    if (source === "youtube") {
      const customKey = (request.headers.get("x-youtube-api-key") || "").trim();
      const tracks = await queryYoutube(query, mode, limit, customKey);
      return Response.json(
        { data: tracks, sources: { youtube: tracks.length } },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (source === "audius") {
      const tracks = await queryAudius(query, mode, limit);
      return Response.json(
        { data: tracks, sources: { audius: tracks.length } },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (source === "deezer") {
      const tracks = await queryDeezer(query, mode, limit);
      return Response.json(
        { data: tracks, sources: { deezer: tracks.length } },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (source === "itunes") {
      const tracks = await queryItunes(query, mode, limit);
      return Response.json(
        { data: tracks, sources: { itunes: tracks.length } },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (source === "radio") {
      const tracks = await queryRadio(query, mode, limit);
      return Response.json(
        { data: tracks, sources: { radio: tracks.length } },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // Unified "all" search: Audius (full tracks) + Deezer (mainstream/charts) + iTunes (global)
    const perSource = Math.max(8, Math.ceil(limit / 2));
    const [audiusRes, deezerRes, itunesRes] = await Promise.allSettled([
      queryAudius(query, mode, perSource),
      queryDeezer(query, mode, perSource),
      queryItunes(query, mode, Math.ceil(perSource * 0.75)),
    ]);

    const audiusTracks = audiusRes.status === "fulfilled" ? audiusRes.value : [];
    const deezerTracks = deezerRes.status === "fulfilled" ? deezerRes.value : [];
    const itunesTracks = itunesRes.status === "fulfilled" ? itunesRes.value : [];

    const merged = interleaveAndDedupe([audiusTracks, deezerTracks, itunesTracks], limit);

    return Response.json(
      {
        data: merged,
        sources: {
          audius: audiusTracks.length,
          deezer: deezerTracks.length,
          itunes: itunesTracks.length,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return Response.json(
      { error: error?.message || "Music search failed." },
      { status: 502 }
    );
  }
}
