export const dynamic = "force-dynamic";

function cleanQueryPart(value) {
  return (value || "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/feat\.?.*$/i, "")
    .replace(/ft\.?.*$/i, "")
    .trim();
}

function parseSyncedLyrics(lrcText) {
  if (!lrcText) return [];
  const lines = lrcText.split(/\r?\n/);
  const parsed = [];
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lines) {
    const matches = [...rawLine.matchAll(timeRegex)];
    if (!matches.length) continue;
    const text = rawLine.replace(timeRegex, "").trim();
    if (!text) continue;
    for (const match of matches) {
      const mins = parseInt(match[1], 10) || 0;
      const secs = parseInt(match[2], 10) || 0;
      const fracRaw = match[3] || "0";
      const frac =
        fracRaw.length === 3
          ? parseInt(fracRaw, 10) / 1000
          : parseInt(fracRaw, 10) / Math.pow(10, fracRaw.length);
      parsed.push({
        time: mins * 60 + secs + frac,
        text,
      });
    }
  }

  return parsed.sort((a, b) => a.time - b.time);
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const rawTitle = searchParams.get("title") || "";
  const rawArtist = searchParams.get("artist") || "";

  const title = cleanQueryPart(rawTitle);
  const artist = cleanQueryPart(rawArtist);

  if (!title) {
    return Response.json({ error: "Missing title parameter." }, { status: 400 });
  }

  try {
    // 1. Try exact match first
    const exactUrl = new URL("https://lrclib.net/api/get");
    exactUrl.searchParams.set("track_name", title);
    if (artist) exactUrl.searchParams.set("artist_name", artist);

    let record = null;
    const exactRes = await fetch(exactUrl, {
      headers: { "User-Agent": "ResonancePixelDeck/2.0" },
      cache: "no-store",
    });

    if (exactRes.ok) {
      record = await exactRes.json();
    } else {
      // 2. Fallback to fuzzy search
      const searchUrl = new URL("https://lrclib.net/api/search");
      searchUrl.searchParams.set("q", `${artist} ${title}`.trim());
      const searchRes = await fetch(searchUrl, {
        headers: { "User-Agent": "ResonancePixelDeck/2.0" },
        cache: "no-store",
      });
      if (searchRes.ok) {
        const list = await searchRes.json();
        if (Array.isArray(list) && list.length > 0) {
          record =
            list.find((item) => item.syncedLyrics) ||
            list.find((item) => item.plainLyrics) ||
            list[0];
        }
      }
    }

    if (!record || (!record.syncedLyrics && !record.plainLyrics)) {
      return Response.json(
        { found: false, synced: [], plain: "" },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    return Response.json(
      {
        found: true,
        trackName: record.trackName || title,
        artistName: record.artistName || artist,
        synced: parseSyncedLyrics(record.syncedLyrics),
        plain: record.plainLyrics || "",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return Response.json(
      { found: false, synced: [], plain: "", error: error?.message || "Lyrics lookup failed." },
      { status: 200 }
    );
  }
}
