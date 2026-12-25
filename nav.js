// Enquiry attribution uses public channel codes only. No identifiers or storage.
(()=>{
"use strict";
const quotePages=new Map(Object.entries({
  "/": "Homepage",
  "/abu-dhabi-airport-transfer/": "Abu Dhabi airport transfers",
  "/dubai-airport-transfer/": "Dubai airport transfers",
  "/abu-dhabi-limousine/": "Abu Dhabi chauffeur services",
  "/dubai-limousine/": "Dubai chauffeur services",
  "/dubai-to-abu-dhabi-limousine/": "Dubai–Abu Dhabi transfers",
  "/abu-dhabi-full-day-tour/": "Abu Dhabi full-day tour",
  "/dubai-full-day-tour/": "Dubai full-day tour",
  "/plan-your-journey/": "Plan your journey",
  "/abu-dhabi-event-transport/": "Abu Dhabi event transport",
  "/monthly-chauffeur/": "Monthly chauffeur packages",
  "/corporate-chauffeur/": "Corporate chauffeur services",
  "/travel-partners/": "Hotel and travel partnerships",
  "/contact/": "Contact"
}));
const channels=new Map(Object.entries({
  "instagram": "Instagram",
  "facebook": "Facebook",
  "google_business_profile": "Google Business Profile",
  "google": "Google",
  "tiktok": "TikTok",
  "getlisteduae": "GetListedUAE",
  "uaeclick": "UAEClick",
  "aioby": "Aioby",
  "bing": "Bing",
  "whatsapp": "WhatsApp",
  "directory": "Business directory"
}));

const clean=p=>p.replace(/\/index\.html$/,"/").replace(/\/?$/,"/");
const current=clean(location.pathname);
const aliases=new Map([["ig","instagram"],["fb","facebook"],["gbp","google_business_profile"],["gmb","google_business_profile"]]);
const query=new URLSearchParams(location.search);
function channel(){
  for(const key of ["utm_source","phl_source"]){
    const raw=(query.get(key)||"").trim().toLowerCase();
    const code=aliases.get(raw)||raw;
    if(channels.has(code))return code;
  }
  if(!document.referrer)return "";
  try{
    const ref=new URL(document.referrer);
    if(!["http:","https:"].includes(ref.protocol))return "";
    const domains={"instagram.com":"instagram","facebook.com":"facebook","tiktok.com":"tiktok","google.com":"google","google.ae":"google","google.co.uk":"google","bing.com":"bing","getlisteduae.com":"getlisteduae","uaeclick.com":"uaeclick","aioby.com":"aioby"};
    for(const [domain,code] of Object.entries(domains)){
      if(ref.hostname===domain||ref.hostname.endsWith("."+domain))return code;
    }
  }catch{}
  return "";
}
const code=channel();
const page=quotePages.get(current)||(/^\/[a-z0-9-]{1,90}\/$/.test(current)?current:"Website");
const labels={"Found us via":channels.get(code)||"Unknown","Quote page":page};
const suffix=Object.entries(labels).map(([k,v])=>k+": "+v).join("\n");
window.phlEnquirySource=Object.freeze({code,labels:Object.freeze(labels),suffix});
function prepare(event){
  const link=event.target.closest?.("a[href]");
  if(!link||event.defaultPrevented||link.hasAttribute("download"))return;
  let u;
  try{u=new URL(link.href,location.href)}catch{return}
  if(u.origin===location.origin){
    if(!code||clean(u.pathname)===current||!/^\/(?:[a-z0-9-]+\/)?$/.test(clean(u.pathname))||u.searchParams.has("utm_source")||u.searchParams.has("phl_source"))return;
    u.searchParams.set("phl_source",code);
    link.href=u.href;
    return;
  }
  const mail=u.protocol==="mailto:"&&u.pathname==="contact@privatehirelimousine.com";
  if(!mail&&(u.origin!=="https://wa.me"||u.pathname!=="/971508361599"))return;
  const key=mail?"body":"text";
  const msg=u.searchParams.get(key)||(mail?"":"Hello Private Hire Limousine, I’d like a quote.");
  if(msg.endsWith(suffix))return;
  u.searchParams.set(key,msg+"\n\n"+suffix);
  link.href=mail?u.href.replace(/\+/g,"%20"):u.href;
}
document.addEventListener("click",prepare,true);
document.addEventListener("auxclick",prepare,true);
})();

(() => {
  "use strict";
  const ROOT = "/";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[ch]);

  async function loadArticles() {
    try {
      const response = await fetch(ROOT + "articles.json", { cache: "no-cache" });
      if (!response.ok) throw new Error("Could not load articles.json");
      const data = await response.json();
      return Array.isArray(data) ? data.filter(item => item && item.title && item.url) : [];
    } catch (error) {
      console.error("Travel guide menu:", error);
      return [];
    }
  }

  function buildHeader(articles) {
    const existing = document.querySelector(".phl-site-header");
    if (existing) { bindHeader(existing); return; }
    const oldHeader = document.querySelector("body > header:not(.phl-site-header):not(.hero)");
    if (oldHeader) oldHeader.remove();

    const header = document.createElement("header");
    header.className = "phl-site-header";
    const firstFive = articles.slice(0, 5);
    const remaining = articles.slice(5);
    header.innerHTML = `
      <div class="phl-nav-inner">
        <a class="phl-brand" href="/" aria-label="Private Hire Limousine home"><img src="/images/private-hire-limousine-logo.svg?v=6" alt="Private Hire Limousine" width="340" height="81"></a>
        <button class="phl-menu-toggle" type="button" aria-expanded="false" aria-controls="phl-main-nav"><span aria-hidden="true">☰</span> Menu</button>
        <nav class="phl-main-nav" id="phl-main-nav" aria-label="Main navigation">
          <a href="/">Home</a><a href="/abu-dhabi-limousine/">Abu Dhabi</a><a href="/dubai-limousine/">Dubai</a>
          <a href="/#services">Services</a><a href="/plan-your-journey/">Plan Your Journey</a>
          <div class="phl-guides">
            <button class="phl-guides-toggle" type="button" aria-expanded="false" aria-controls="phl-guides-menu">Articles &amp; Guides <span aria-hidden="true">▾</span></button>
            <div class="phl-guides-menu" id="phl-guides-menu">
              <a class="phl-all-guides" href="/articles/">All Articles</a>
              <div class="phl-guide-links">${firstFive.map(item => `<a href="${esc(item.url)}">${esc(item.title)}</a>`).join("")}</div>
              ${remaining.length ? `<button class="phl-more-toggle" type="button" aria-expanded="false">More articles <span aria-hidden="true">＋</span></button><div class="phl-more-links" hidden>${remaining.map(item => `<a href="${esc(item.url)}">${esc(item.title)}</a>`).join("")}</div>` : ""}
            </div>
          </div>
          <a href="/contact/">Contact</a><a class="phl-whatsapp" href="https://wa.me/971508361599?text=Hello%20Private%20Hire%20Limousine%2C%20I%20would%20like%20a%20chauffeur%20quotation." target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </nav>
      </div>`;
    const style = document.createElement("style");
    style.textContent = `
      .phl-site-header{position:relative;z-index:1000;background:#050505;color:#fff;border-bottom:2px solid #c49a55;font:15px/1.4 Arial,Helvetica,sans-serif}
      .phl-nav-inner{max-width:1180px;margin:auto;padding:13px 20px;display:flex;align-items:center;justify-content:space-between;gap:18px}
      .phl-brand{display:flex;align-items:center;flex:0 1 380px;width:380px;min-width:250px;text-decoration:none;line-height:0}
      .phl-brand img{display:block;width:100%;max-width:380px;height:auto;max-height:76px;object-fit:contain}
      .phl-main-nav{display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:flex-end}
      .phl-main-nav>a,.phl-guides-toggle{color:#fff;text-decoration:none;font:500 14px Arial,Helvetica,sans-serif;background:none;border:0;padding:9px 0;cursor:pointer}
      .phl-main-nav>a:hover,.phl-guides-toggle:hover{color:#e2c38f}
      .phl-main-nav>a.phl-whatsapp{background:#c49a55;color:#101820;font-weight:700;padding:9px 16px;border-radius:5px}
      .phl-guides{position:relative}.phl-guides-menu{display:none;position:absolute;top:100%;left:0;width:260px;max-height:70vh;overflow:auto;background:#fff;color:#17212b;border:1px solid #e5e8eb;border-radius:7px;box-shadow:0 12px 28px rgba(0,0,0,.2);padding:9px}
      .phl-guides.is-open .phl-guides-menu{display:block}.phl-guides-menu a{display:block;color:#263442;text-decoration:none;padding:9px 10px;border-radius:4px;font-size:14px}
      .phl-guides-menu a:hover{background:#f5f1e9;color:#8b672f}.phl-guides-menu .phl-all-guides{font-weight:700;border-bottom:1px solid #e5e8eb;border-radius:0;margin-bottom:4px}
      .phl-more-toggle{display:block;width:100%;text-align:left;background:#f5f1e9;color:#765626;border:0;border-radius:4px;padding:10px;margin-top:6px;font-weight:700;cursor:pointer}
      .phl-menu-toggle{display:none;background:transparent;border:1px solid rgba(255,255,255,.45);border-radius:5px;color:#fff;padding:8px 11px;font-size:14px}
      .phl-site-footer{background:#0b1b36;color:#f7f4ee;padding:28px 20px 90px;font:14px/1.7 Arial,Helvetica,sans-serif}
      .phl-footer-inner{max-width:1180px;margin:auto;display:grid;grid-template-columns:2fr 1fr 1fr;gap:24px}
      .phl-site-footer a{color:#e2c38f;text-decoration:none}.phl-site-footer a:hover{text-decoration:underline}
      .phl-site-footer h2{font-size:15px;margin:0 0 8px;color:#fff}.phl-site-footer p{margin:5px 0}
      .phl-footer-bottom{max-width:1180px;margin:20px auto 0;padding-top:14px;border-top:1px solid rgba(255,255,255,.18);font-size:12px;color:#c6cddb}
      #phl-mobile-contact-bar{display:none}
      .wa,.floating-wa{display:none!important}
      .phl-guide-cta{margin:36px 0;padding:24px;border:1px solid #c49a55;border-radius:10px;background:#f8f5ee;color:#17243a}
      .phl-guide-cta h2{margin:0 0 8px;font-size:clamp(21px,3vw,28px)}
      .phl-guide-cta p{margin:6px 0 16px}
      .phl-guide-cta-actions{display:flex;gap:12px;flex-wrap:wrap}
      .phl-guide-cta a{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:11px 18px;border-radius:6px;background:#c49a55;color:#101820;text-decoration:none;font-weight:700}
      .phl-guide-cta a.secondary{background:transparent;border:1px solid #9b7a45;color:#60491f}
      @media(max-width:760px){
        .phl-nav-inner{flex-wrap:wrap;padding:10px 16px;gap:10px}.phl-brand{width:280px;max-width:68%;min-width:0;flex-basis:280px}.phl-brand img{max-height:54px}
        .phl-menu-toggle{display:block;margin-left:auto}.phl-main-nav{display:none;flex:0 0 100%;align-items:stretch;flex-direction:column;gap:2px;padding:8px 0 4px}
        .phl-main-nav.is-open{display:flex}.phl-main-nav>a,.phl-guides-toggle{display:block;width:100%;text-align:left;padding:11px 5px;border-top:1px solid rgba(255,255,255,.12)}
        .phl-guides-menu{position:static;width:100%;max-height:none;margin:4px 0 8px;box-shadow:none}.phl-guides-toggle{border:0}
        .phl-main-nav>a.phl-whatsapp{text-align:center;margin-top:8px;border-top:0}
        .phl-footer-inner{grid-template-columns:1fr;gap:16px}
        #phl-mobile-contact-bar{display:flex;position:fixed;z-index:999999;left:0;right:0;bottom:0;gap:10px;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));background:#0b1b36;border-top:1px solid #c49a55;box-shadow:0 -4px 14px rgba(0,0,0,.16)}
        #phl-mobile-contact-bar a{flex:1;display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:6px;text-decoration:none;font:700 14px Arial,sans-serif}
        #phl-mobile-contact-bar .phl-mobile-wa{background:#25D366;color:#fff}#phl-mobile-contact-bar .phl-mobile-call{background:#fff;color:#17243a}
        body{padding-bottom:82px!important}
      }
    `;
    document.head.appendChild(style);
    document.body.insertBefore(header, document.body.firstChild);

    bindHeader(header);
  }

  function bindHeader(header) {
    const menuToggle=header.querySelector(".phl-menu-toggle"),mainNav=header.querySelector(".phl-main-nav");
    menuToggle.addEventListener("click",()=>{const open=menuToggle.getAttribute("aria-expanded")!=="true";menuToggle.setAttribute("aria-expanded",String(open));mainNav.classList.toggle("is-open",open);});
    const guides=header.querySelector(".phl-guides"),guidesToggle=header.querySelector(".phl-guides-toggle");
    guidesToggle.addEventListener("click",()=>{const open=guidesToggle.getAttribute("aria-expanded")!=="true";guidesToggle.setAttribute("aria-expanded",String(open));guides.classList.toggle("is-open",open);});
    const moreToggle=header.querySelector(".phl-more-toggle");
    if(moreToggle){const moreLinks=header.querySelector(".phl-more-links");moreToggle.addEventListener("click",()=>{const open=moreToggle.getAttribute("aria-expanded")!=="true";moreToggle.setAttribute("aria-expanded",String(open));moreLinks.hidden=!open;moreToggle.innerHTML=open?'Show fewer <span aria-hidden="true">−</span>':'More articles <span aria-hidden="true">＋</span>';});}
    document.addEventListener("click",event=>{if(!guides.contains(event.target)){guides.classList.remove("is-open");guidesToggle.setAttribute("aria-expanded","false");}});
  }

  function buildFooter() {
    if(document.querySelector(".phl-site-footer")) return;
    document.querySelectorAll("body > footer:not(.phl-site-footer)").forEach(node=>node.remove());
    const footer=document.createElement("footer");
    footer.className="phl-site-footer";
    footer.innerHTML=`
      <div class="phl-footer-inner">
        <div><h2>Private Hire Limousine</h2><p>Private chauffeur enquiries in Abu Dhabi and Dubai, United Arab Emirates.</p><p><a href="https://wa.me/971508361599?text=Hello%20Private%20Hire%20Limousine%2C%20I%20would%20like%20a%20quotation." target="_blank" rel="noopener noreferrer">WhatsApp +971 50 836 1599</a></p><p><a href="tel:+971508361599">Call +971 50 836 1599</a> · <a href="mailto:contact@privatehirelimousine.com">Email us</a></p></div>
        <div><h2>Explore</h2><p><a href="/">Home</a></p><p><a href="/about/">About</a></p><p><a href="/contact/">Contact</a></p><p><a href="/articles/">Travel Guides</a></p><p><a href="/plan-your-journey/">Plan Your Journey</a></p></div>
        <div><h2>Information</h2><p><a href="/privacy-policy/">Privacy Policy</a></p><p><a href="/terms-and-conditions/">Terms &amp; Conditions</a></p><p><a href="/#reviews">Customer Reviews</a></p><p><a href="https://g.page/r/CRhpVoFhxRLEEBM/review" target="_blank" rel="noopener noreferrer">Leave a Google Review</a></p><p><a href="https://www.instagram.com/privatehirelimousine" target="_blank" rel="noopener noreferrer">Instagram</a> · <a href="https://www.facebook.com/share/1CwPmo2gRb/" target="_blank" rel="noopener noreferrer">Facebook</a> · <a href="https://www.tiktok.com/@privatehirelimousi" target="_blank" rel="noopener noreferrer">TikTok</a></p></div>
      </div><div class="phl-footer-bottom">© <span class="phl-year"></span> Private Hire Limousine · Abu Dhabi &amp; Dubai, UAE</div>`;
    footer.querySelector(".phl-year").textContent=String(new Date().getFullYear());
    document.body.appendChild(footer);
  }

  function buildMobileContactBar() {
    if(document.getElementById("phl-mobile-contact-bar")) return;
    const bar=document.createElement("div");
    bar.id="phl-mobile-contact-bar";
    bar.innerHTML='<a class="phl-mobile-wa" href="https://wa.me/971508361599?text=Hello%20Private%20Hire%20Limousine%2C%20I%20would%20like%20a%20chauffeur%20quotation." target="_blank" rel="noopener noreferrer">WhatsApp</a><a class="phl-mobile-call" href="tel:+971508361599">Call Now</a>';
    document.body.appendChild(bar);
  }

  function buildArticleListing(articles) {
    const list=document.getElementById("all-articles");
    if(!list||list.dataset.rendered==="true") return;
    list.dataset.rendered="true";
    const firstFive=articles.slice(0,5),remaining=articles.slice(5);
    const renderItems=items=>items.map(item=>`<li class="article-card"><a href="${esc(item.url)}">${esc(item.title)}</a>${item.description?`<p>${esc(item.description)}</p>`:""}</li>`).join("");
    list.innerHTML=renderItems(firstFive);
    if(remaining.length){const more=document.createElement("div");more.className="articles-more-wrap";more.innerHTML=`<button class="articles-more-button" type="button" aria-expanded="false">More articles <span aria-hidden="true">＋</span></button><ul class="articles-extra" hidden>${renderItems(remaining)}</ul>`;list.insertAdjacentElement("afterend",more);const button=more.querySelector("button"),extra=more.querySelector(".articles-extra");button.addEventListener("click",()=>{const open=button.getAttribute("aria-expanded")!=="true";button.setAttribute("aria-expanded",String(open));extra.hidden=!open;button.innerHTML=open?'Show fewer articles <span aria-hidden="true">−</span>':'More articles <span aria-hidden="true">＋</span>';});}
  }

  function installEnquiryEventHooks() {
    const id=document.querySelector('meta[name="phl-ga4-id"]')?.content || "";
    const configured=/^G-[A-Z0-9]+$/.test(id);
    const allowed=new Set(["whatsapp_click","phone_click","quote_form_submit","quote_started","lead_email_success","lead_email_unconfirmed","whatsapp_handoff"]);
    const preferenceKey="phl-analytics-consent-v1";
    let enabled=false,started=false;
    const cleanLocation=new URL(location.origin+location.pathname);
    for(const key of ["utm_source","utm_medium","utm_campaign","utm_id","utm_source_platform"]){const value=new URLSearchParams(location.search).get(key);if(value&&/^[a-z0-9_-]{1,80}$/i.test(value)&&!/\d{7,}/.test(value))cleanLocation.searchParams.set(key,value);}
    const pageLocation=cleanLocation.href;
    let referrer="";
    try { if(document.referrer) referrer=new URL(document.referrer).origin+"/"; } catch(e){}
    window.dataLayer=window.dataLayer||[];
    const readPreference=()=>{try{return localStorage.getItem(preferenceKey)}catch(e){return null}};
    const writePreference=v=>{try{localStorage.setItem(preferenceKey,v)}catch(e){}};
    const start=()=>{
      if(!configured||started)return;
      started=true;enabled=true;
      window["ga-disable-"+id]=false;
      window.gtag=function(){window.dataLayer.push(arguments)};
      window.gtag("consent","default",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
      window.gtag("js",new Date());
      window.gtag("config",id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:pageLocation,page_referrer:referrer});
      window.gtag("event","page_view",{send_to:id,page_location:pageLocation,page_referrer:referrer,page_title:document.title});
      const script=document.createElement("script");
      script.async=true;script.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(id);
      document.head.appendChild(script);
    };
    // Only named interaction events; never include form values or WhatsApp message URLs.
    window.phlTrackEnquiry=name=>{
      if(!allowed.has(name)||!enabled||typeof window.gtag!=="function")return;
      window.gtag("event",name,{send_to:id,page_location:pageLocation,page_referrer:referrer,page_title:document.title});
    };
    document.addEventListener("click",e=>{
      const link=e.target.closest?.("a[href]");
      if(!link)return;
      const href=link.getAttribute("href")||"";
      if(/^https?:\/\/wa\.me\//i.test(href))window.phlTrackEnquiry("whatsapp_click");
      else if(/^tel:/i.test(href))window.phlTrackEnquiry("phone_click");
    },true);
    if(!configured)return;
    const style=document.createElement("style");
    style.textContent=".phl-analytics-box{position:fixed;z-index:1000001;left:16px;right:16px;bottom:16px;max-width:540px;margin:auto;padding:18px;background:#fff;color:#14213a;border:1px solid #c49a55;border-radius:8px;box-shadow:0 8px 28px #0003;font:14px/1.5 Arial,sans-serif}.phl-analytics-box[hidden]{display:none}.phl-analytics-box p{margin:6px 0 12px}.phl-analytics-box a{color:#765626}.phl-analytics-actions{display:flex;flex-wrap:wrap;gap:8px}.phl-analytics-actions button{font:600 14px Arial,sans-serif;cursor:pointer;min-height:44px;padding:9px 14px;border:1px solid #8f6f36;border-radius:4px;background:#fff;color:#14213a}.phl-analytics-actions button:first-child{background:#d8bd88}.phl-analytics-pref{background:transparent;border:0;color:#e2c38f;padding:0;text-decoration:underline;cursor:pointer;font:inherit}@media(max-width:760px){.phl-analytics-box{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}";
    document.head.appendChild(style);
    const box=document.createElement("section");
    box.className="phl-analytics-box";box.setAttribute("aria-label","Analytics preferences");box.hidden=true;
    box.innerHTML='<p>Allow optional Google Analytics to measure visits and enquiry clicks? <a href="/privacy-policy/">Privacy policy</a>.</p><div class="phl-analytics-actions"><button type="button" data-analytics-choice="accepted">Accept</button><button type="button" data-analytics-choice="declined">Decline</button></div>';
    document.body.appendChild(box);
    box.querySelectorAll("[data-analytics-choice]").forEach(button=>button.addEventListener("click",()=>{
      const choice=button.dataset.analyticsChoice;
      writePreference(choice);box.hidden=true;
      if(choice==="accepted"){if(started&&!enabled){location.reload();return}start()}
      else{enabled=false;window["ga-disable-"+id]=true;if(started)location.reload()}
    }));
    function installPreferenceLink(){
      if(document.querySelector(".phl-analytics-pref"))return;
      const host=document.querySelector(".phl-footer-bottom")||document.querySelector("footer");
      if(!host)return;
      const button=document.createElement("button");button.type="button";button.className="phl-analytics-pref";button.textContent="Analytics preferences";button.addEventListener("click",()=>{box.hidden=false;box.querySelector("button").focus()});host.append(" · ",button);
    }
    document.addEventListener("phl-footer-ready",installPreferenceLink);
    installPreferenceLink();
    if(readPreference()==="accepted")start();
    else if(readPreference()!=="declined")box.hidden=false;
  }

  function applyPremiumActions() {
    if(!document.querySelector('link[href^="/premium-actions.css"]')){
      const sheet=document.createElement("link");
      sheet.rel="stylesheet";sheet.href="/premium-actions.css?v=1";document.head.appendChild(sheet);
    }
    const paths={
      car:'<path d="m5 11 2-5a2 2 0 0 1 1.9-1.3h6.2A2 2 0 0 1 17 6l2 5M4 11h16a1.5 1.5 0 0 1 1.5 1.5V17a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1v-4.5A1.5 1.5 0 0 1 4 11ZM5 18v2m14-2v2M6.5 14.5h2m7 0h2"/>',
      chat:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-4.2A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 10h8m-8 4h5"/>',
      phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2A18 18 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.8 3.1a2 2 0 0 1-.5 2.1L8.1 10a14 14 0 0 0 5.9 5.9l1.1-1.3a2 2 0 0 1 2.1-.5l3.1.8a2 2 0 0 1 1.7 2Z"/>',
      calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7.5 14h.01m4.5 0h.01m4.5 0h.01M7.5 17.5h.01m4.5 0h.01"/>',
      arrow:'<path d="m9 5 7 7-7 7"/>',
      mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
      review:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-4.2A8.5 8.5 0 1 1 21 11.5Z"/><path d="m9 12 2 2 4-4"/>'
    };
    const icon=(key,className)=>{
      const span=document.createElement("span");span.className=className;span.setAttribute("aria-hidden","true");
      span.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">'+paths[key]+'</svg>';
      return span;
    };
    const candidates=document.querySelectorAll('a.btn,a.button,a.cta-link,a.phl-about-button,a.primary,a.secondary,.phl-guide-cta-actions a');
    for(const a of candidates){
      if(a.matches('.hero-action,.phl-premium-action,.floating-wa,.wa,.phl-whatsapp,.phl-social-links')||a.querySelector('svg,img,button,div'))continue;
      const href=a.getAttribute("href")||"",label=a.textContent.trim();
      if(!href||!label)continue;
      let u;try{u=new URL(href,location.href)}catch(e){continue}
      const own=u.origin===location.origin||["www.privatehirelimousine.com","privatehirelimousine.com"].includes(u.hostname);
      const isWA=u.hostname==="wa.me",isPhone=u.protocol==="tel:",isMail=u.protocol==="mailto:",isReview=u.hostname==="g.page"||(u.hostname==="www.google.com"&&u.searchParams.has("kgmid"));
      if(!own&&!isWA&&!isPhone&&!isMail&&!isReview)continue;
      const secondary=a.matches('.ghost,.outline,.alt,.secondary,.phl-about-call,.review-outline')||isPhone||href==="/#fleet"||href==="/contact/"||/^(View|Explore|Read|Visit our website|Contact details)/i.test(label);
      const key=isPhone?"phone":isWA?"chat":isMail?"mail":isReview?"review":/plan|tour|journey/i.test(label)?"calendar":"car";
      const text=document.createElement("span");text.className="phl-action-label";
      while(a.firstChild)text.appendChild(a.firstChild);
      a.classList.add("phl-premium-action");if(secondary)a.classList.add("phl-premium-secondary");
      a.append(icon(key,"phl-action-icon"),text,icon("arrow","phl-action-arrow"));
    }
    document.querySelectorAll('button.btn[type="submit"]').forEach(b=>b.classList.add("phl-premium-submit"));
    // Keep the approved homepage hero unchanged. Stack existing service-page hero actions without recreating their links.
    document.querySelectorAll(".hero").forEach(hero=>{
      if(hero.querySelector(".hero-actions,.phl-action-stack"))return;
      const links=Array.from(hero.querySelectorAll("a.phl-premium-action"));
      if(links.length!==2||links[0].parentElement!==links[1].parentElement||links[0].nextElementSibling!==links[1])return;
      const group=document.createElement("div");group.className="phl-action-stack";
      const after=links[1].nextElementSibling;
      links[0].before(group);group.append(links[0],links[1]);
      if(after&&after.tagName==="BR")after.remove();
    });
    if(location.pathname.replace(/\/$/,"")==="/contact"){
      document.querySelectorAll(".steps li").forEach(li=>{if(li.textContent.trim()==="Tap the green WhatsApp button.")li.textContent="Tap the WhatsApp button."});
    }
  }

  document.addEventListener("DOMContentLoaded",async()=>{
    applyPremiumActions();
    installEnquiryEventHooks();
    const existing=document.querySelector(".phl-site-header");
    if(existing){buildHeader([]);buildFooter();buildMobileContactBar();}
    else { buildHeader([]);buildFooter();buildMobileContactBar(); }
    document.dispatchEvent(new Event("phl-footer-ready"));
    if(!existing || document.getElementById("all-articles")) {const articles=await loadArticles();buildArticleListing(articles);if(!existing){const old=document.querySelector(".phl-site-header");if(old){old.remove();buildHeader(articles);}}}
  });
})();