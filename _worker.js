export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return response;

    const html = await response.text();
    const key = env.GOOGLE_MAPS_API_KEY || "";
    let updatedHtml = html.replaceAll("__GOOGLE_MAPS_API_KEY__", key);
    const analyticsId = String(env.GA4_MEASUREMENT_ID || "").trim();
    if (/^G-[A-Z0-9]+$/.test(analyticsId) && /<\/head>/i.test(updatedHtml)) {
      updatedHtml = updatedHtml.replace(/<\/head>/i, `<meta name="phl-ga4-id" content="${analyticsId}">\n</head>`);
    }

    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    headers.delete("etag");

    return new Response(updatedHtml, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
