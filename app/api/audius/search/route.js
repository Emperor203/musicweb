export const dynamic = "force-dynamic";

const API_BASE = "https://api.audius.co/v1";

function getBearerToken() {
  return (
    process.env.AUDIUS_API_BEARER ||
    process.env.AUDIUS_API_KEY ||
    process.env.AUDIUS_BEARER_TOKEN ||
    ""
  );
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query")?.trim();
  const limitRaw = searchParams.get("limit") || "24";
  const limit = Math.min(Math.max(parseInt(limitRaw, 10) || 24, 1), 50);

  if (!query) {
    return Response.json({ error: "Missing query parameter." }, { status: 400 });
  }

  const url = new URL(`${API_BASE}/tracks/search`);
  url.searchParams.set("query", query);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("app_name", "music-web");

  const headers = new Headers();
  const token = getBearerToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const upstream = await fetch(url, {
    headers,
    cache: "no-store",
  });

  let data = null;
  try {
    data = await upstream.json();
  } catch (error) {
    return Response.json(
      { error: "Invalid response from Audius." },
      { status: 502 }
    );
  }

  return Response.json(data, {
    status: upstream.status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
