export const dynamic = "force-dynamic";

const AUDIUS_BASES = [
  "https://api.audius.co/v1",
  "https://discoveryprovider.audius.co/v1",
  "https://discoveryprovider2.audius.co/v1",
];

const CURATED_RADIO_STREAMS = {
  "curated-groovesalad": "https://ice1.somafm.com/groovesalad-128-mp3",
  "curated-vaporwaves": "https://ice1.somafm.com/vaporwaves-128-mp3",
  "curated-nightride": "https://stream.nightride.fm/nightride.mp3",
  "curated-defcon": "https://ice1.somafm.com/defcon-128-mp3",
  "curated-lush": "https://ice1.somafm.com/lush-128-mp3",
  "curated-sonicuniverse": "https://ice1.somafm.com/sonicuniverse-128-mp3",
  "curated-indiepop": "https://ice1.somafm.com/indiepop-128-mp3",
  "curated-beatblender": "https://ice1.somafm.com/beatblender-128-mp3",
};

const RADIO_BASES = [
  "https://de1.api.radio-browser.info/json",
  "https://fr1.api.radio-browser.info/json",
];

function getAudiusToken() {
  return (
    process.env.AUDIUS_API_BEARER ||
    process.env.AUDIUS_API_KEY ||
    process.env.AUDIUS_BEARER_TOKEN ||
    ""
  );
}

function isAllowedItunesUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname.endsWith(".itunes.apple.com") ||
        parsed.hostname.endsWith(".mzstatic.com"))
    );
  } catch {
    return false;
  }
}

function isSafePublicHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      host === "::1"
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function proxyStream(targetUrl, request, extraHeaders = {}) {
  const headers = new Headers(extraHeaders);
  const range = request.headers.get("range");
  if (range) {
    headers.set("Range", range);
  }

  const upstream = await fetch(targetUrl, {
    headers,
    redirect: "follow",
    cache: "no-store",
  });

  if (!upstream.ok && upstream.status !== 206) {
    return null;
  }

  const responseHeaders = new Headers();
  const passthrough = [
    "content-type",
    "content-length",
    "content-range",
    "accept-ranges",
  ];
  for (const key of passthrough) {
    const val = upstream.headers.get(key);
    if (val) responseHeaders.set(key, val);
  }
  if (!responseHeaders.has("content-type")) {
    responseHeaders.set("content-type", "audio/mpeg");
  }
  responseHeaders.set("Cache-Control", "no-store");

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const source = (searchParams.get("source") || "audius").toLowerCase();
  const id = (searchParams.get("id") || "").trim();
  const rawUrl = (searchParams.get("url") || "").trim();

  try {
    if (source === "audius") {
      if (!id) {
        return Response.json({ error: "Missing Audius id." }, { status: 400 });
      }
      const token = getAudiusToken();
      const extraHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      for (const base of AUDIUS_BASES) {
        const url = `${base}/tracks/${encodeURIComponent(id)}/stream?app_name=music-web`;
        const response = await proxyStream(url, request, extraHeaders);
        if (response) return response;
      }
      return Response.json({ error: "Audius stream unavailable." }, { status: 502 });
    }

    if (source === "deezer") {
      if (!id) {
        return Response.json({ error: "Missing Deezer track id." }, { status: 400 });
      }
      const metaRes = await fetch(
        `https://api.deezer.com/track/${encodeURIComponent(id)}`,
        { cache: "no-store" }
      );
      if (!metaRes.ok) {
        return Response.json({ error: "Deezer track lookup failed." }, { status: 502 });
      }
      const meta = await metaRes.json();
      const previewUrl = meta?.preview;
      if (!previewUrl || !isSafePublicHttpUrl(previewUrl)) {
        return Response.json({ error: "Deezer preview unavailable." }, { status: 404 });
      }
      const response = await proxyStream(previewUrl, request);
      if (response) return response;
      return Response.json({ error: "Deezer stream unavailable." }, { status: 502 });
    }

    if (source === "itunes") {
      if (!rawUrl || !isAllowedItunesUrl(rawUrl)) {
        return Response.json({ error: "Invalid iTunes preview URL." }, { status: 400 });
      }
      const response = await proxyStream(rawUrl, request);
      if (response) return response;
      return Response.json({ error: "iTunes stream unavailable." }, { status: 502 });
    }

    if (source === "radio") {
      if (!id) {
        return Response.json({ error: "Missing radio station UUID." }, { status: 400 });
      }
      let stationUrl = CURATED_RADIO_STREAMS[id] || "";
      if (!stationUrl) {
        for (const base of RADIO_BASES) {
          try {
            const res = await fetch(
              `${base}/stations/byuuid/${encodeURIComponent(id)}`,
              {
                headers: { "User-Agent": "ResonancePixelDeck/2.0" },
                cache: "no-store",
              }
            );
            if (!res.ok) continue;
            const list = await res.json();
            const candidate = list?.[0]?.url_resolved || list?.[0]?.url || "";
            if (candidate && isSafePublicHttpUrl(candidate)) {
              stationUrl = candidate;
              break;
            }
          } catch {
            continue;
          }
        }
      }
      if (!stationUrl) {
        return Response.json({ error: "Radio station not found." }, { status: 404 });
      }
      const response = await proxyStream(stationUrl, request, {
        "User-Agent": "ResonancePixelDeck/2.0",
      });
      if (response) return response;
      return Response.json({ error: "Radio stream unavailable." }, { status: 502 });
    }

    return Response.json({ error: "Unsupported source." }, { status: 400 });
  } catch (error) {
    return Response.json(
      { error: error?.message || "Stream error." },
      { status: 502 }
    );
  }
}
