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
  const id = searchParams.get("id");

  if (!id) {
    return Response.json({ error: "Missing id parameter." }, { status: 400 });
  }

  const url = new URL(`${API_BASE}/tracks/${id}/stream`);
  url.searchParams.set("app_name", "music-web");

  const headers = new Headers();
  const token = getBearerToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const range = request.headers.get("range");
  if (range) {
    headers.set("Range", range);
  }

  const upstream = await fetch(url, {
    headers,
    redirect: "follow",
    cache: "no-store",
  });

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.set("Cache-Control", "no-store");

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
