import {header,footer,mobileBar} from "./_site-shell.js";
import {leadsEnabled,handleLead,handleSync} from "./_lead.js";

export {WebsiteEnquiries} from "./_lead.js";

const security = h => {
  h.set("Strict-Transport-Security","max-age=86400");
  h.set("X-Content-Type-Options","nosniff");
  h.set("Content-Security-Policy","object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  h.set("X-Frame-Options","DENY");
  return h;
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if(url.pathname==="/api/lead")return handleLead(request,env);
    if(url.pathname==="/api/lead-sync")return handleSync(request,env);
    if ((request.method === "GET" || request.method === "HEAD") &&
        (url.pathname === "/guggenheim" || url.pathname === "/louvre-abu-dhabi")) {
      return new Response(null, {status: 301, headers: {Location: url.pathname + "/" + url.search}});
    }
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html") || request.method==="HEAD" || (response.status>=300&&response.status<400)) return response;
    const html = await response.text();
    const key = env.GOOGLE_MAPS_API_KEY || "";
    let updatedHtml = html.replaceAll("__GOOGLE_MAPS_API_KEY__", key).replaceAll('src="/nav.js"','src="/nav.js?v=4"').replaceAll('src="/booking-v2.js"','src="/booking-v2.js?v=prices1"').replaceAll('href="/booking-v2.css"','href="/booking-v2.css?v=prices1"').replaceAll('src="/abu-dhabi-event-transport/quote.js"','src="/abu-dhabi-event-transport/quote.js?v=4"');
    // Keep the typography local; remove Google Fonts stylesheet and preconnect links.
    updatedHtml = updatedHtml.replace(/<link\b[^>]*\bhref=["\']https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"\']*["\'][^>]*>/gi,"");
    const analyticsId = String(env.GA4_MEASUREMENT_ID || "").trim();
    let extra='<link rel="stylesheet" href="/local-fonts.css?v=1"><link rel="stylesheet" href="/premium-actions.css?v=1"><link rel="stylesheet" href="/site-shell.css?v=1"><noscript><style>.phl-menu-toggle,.phl-guides-toggle,.phl-more-toggle{display:none!important}.phl-main-nav{display:flex!important;flex-wrap:wrap}.phl-guides-menu{display:block!important;position:static!important;max-height:none!important}.phl-more-links[hidden]{display:block!important}</style></noscript>';
    if(!/<link\b[^>]*\brel=["\'](?:shortcut )?icon["\']/i.test(updatedHtml)) extra += '<link rel="icon" href="/favicon.svg" type="image/svg+xml">';
    if (/^G-[A-Z0-9]+$/.test(analyticsId)) extra += '<meta name="phl-ga4-id" content="'+analyticsId+'">';
    if(leadsEnabled(env))extra += '<meta name="phl-lead-enabled" content="true">';
    const headers=security(new Headers(response.headers));
    headers.delete("content-length");headers.delete("content-encoding");headers.delete("etag");
    return new HTMLRewriter()
      .on("head",{element(e){e.append(extra,{html:true});}})
      .on("body",{element(e){e.prepend(header,{html:true});e.append(footer.replace("© 2026","© "+new Date().getFullYear())+mobileBar,{html:true});}})
      .on("body > header",{element(e){if(!(e.getAttribute("class")||"").split(/\s+/).includes("hero"))e.remove();}})
      .on("body > footer",{element(e){e.remove();}})
      .transform(new Response(updatedHtml,{status:response.status,statusText:response.statusText,headers}));
  }
};
