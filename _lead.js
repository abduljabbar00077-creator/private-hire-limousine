import { DurableObject } from "cloudflare:workers";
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
// Only collect submissions with an affirmative request for direct follow-up.
const emailReady = env => Boolean(env.LEAD_EMAIL?.send && env.LEAD_FROM && env.LEAD_TO);
export const leadsEnabled = env => Boolean((emailReady(env)||env.PHL_INBOX) && env.LEAD_RATE_LIMITER?.limit && env.LEAD_CAPTURE_ENABLED === "true");
const json = (body,status=200) => new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
export async function handleLead(request,env) {
  if(request.method!=="POST")return json({ok:false},405);
  if(!leadsEnabled(env))return json({ok:false},503);
  const origin=request.headers.get("origin");
  if(origin!==new URL(request.url).origin || !["https://www.privatehirelimousine.com","https://privatehirelimousine.com"].includes(origin))return json({ok:false},403);
  if(!/^application\/json(?:;|$)/i.test(request.headers.get("content-type")||""))return json({ok:false},415);
  const ip=request.headers.get("CF-Connecting-IP");
  if(!ip)return json({ok:false},403);
  try{
    const a=await env.LEAD_RATE_LIMITER.limit({key:"lead:ip:"+ip});
    const b=await env.LEAD_RATE_LIMITER.limit({key:"lead:all"});
    if(!a.success||!b.success)return json({ok:false},429);
    const reader=request.body?.getReader();if(!reader)return json({ok:false},400);
    const decoder=new TextDecoder();let raw="",size=0;
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return json({ok:false},413)}raw+=decoder.decode(value,{stream:true});}
    raw+=decoder.decode();const data=JSON.parse(raw);
    if(!data||data.consent!==true||data.website)return json({ok:false},400);
    const field=(key,max)=>typeof data[key]==="string"?data[key].trim().slice(0,max):"";
    const contact=field("contact",120),pickup=field("Pickup",300),drop=field("Destination",300),date=field("Date",10),time=field("Time",5),pax=field("Passengers",3);
    const urgent=data["Pickup timing"]==="Urgent · subject to availability";
    if(!/^(?:\+?[0-9][0-9 ()-]{5,24}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(contact)||!pickup||!drop||!urgent&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))||!/^([1-7]\+?|[89]|\d{2})$/.test(pax))return json({ok:false},400);
    const trip=Date.parse(date+"T"+time+":00+04:00");if(!urgent&&(!Number.isFinite(trip)||trip<Date.now()+3590000))return json({ok:false},400);
    const customerName=field("customerName",100).replace(/[\r\n]/g," ");
    const record={customerName,contact,pickup,drop,date:urgent?"":date,time:urgent?"":time,urgent,pax,page:field("page",150)};
    const details=["New website quotation request (not a confirmed booking).","Contact: "+contact,"Pickup: "+pickup,"Destination: "+drop,urgent?"Urgent pickup requested, subject to availability":"Date/time (UAE): "+date+" "+time,"Passengers: "+pax];
    if(customerName)details.push("Name: "+customerName);
    for(const key of ["Service type","Duration","Tour package","Transfer type","Vehicle preference","Flight number","Luggage","Itinerary","Journey notes","Return pickup","Airport meet & greet","Child seat","Base fare","Seat charges","Estimated fare"]) {const value=field(key,800);if(value){details.push(key+": "+value);record[key]=value;}}
    const quotePage=quotePages.get(record.page.replace(/\/index\.html$/,"/").replace(/\/?$/,"/"));
    if(quotePage){
      const source=channels.get(field("leadSource",30))||"Unknown";
      record.leadSource=source;record.quotePage=quotePage;
      details.push("Found us via: "+source,"Quote page: "+quotePage);
    }
    details.push("Source page: "+record.page,"The visitor expressly requested direct follow-up. Do not use for marketing.");
    const jobs=[];
    if(env.PHL_INBOX)jobs.push(Promise.resolve().then(()=>inbox(env).enqueue(record)));
    if(emailReady(env))jobs.push(Promise.resolve().then(()=>env.LEAD_EMAIL.send({from:env.LEAD_FROM,to:env.LEAD_TO,subject:"New Private Hire Limousine quote enquiry",text:details.join("\n")})));
    const delivered=(await Promise.allSettled(jobs)).some(r=>r.status==="fulfilled");
    return json({ok:delivered},delivered?200:503);
  }catch{return json({ok:false},503)}
}

const inbox=env=>env.PHL_INBOX.get(env.PHL_INBOX.idFromName("phl-inbox-v1"));
const verifyKey={"kty":"EC","x":"VeSTWc5RW0XwYNVRsreCMmiJP8MTfJYIXfU7U5_q4Ik","y":"r3NCHrrgk_7N8PgKEQQFqtRKyC861hHZXTkxzhGmXSI","crv":"P-256"};
const encode=s=>new TextEncoder().encode(s);
const day=86400000;
export async function handleSync(request,env){
  if(request.method==="GET")return json({version:1,ready:Boolean(leadsEnabled(env)&&env.PHL_INBOX)});
  if(request.method!=="POST")return json({ok:false},405);
  if(!env.PHL_INBOX)return json({ok:false},503);
  try{
    const encoded=request.headers.get("x-phl-signature")||"";
    if(encoded.length!==88 || Number(request.headers.get("content-length"))>2048)return json({ok:false},403);
    const raw=await request.text();
    if(raw.length>2048)return json({ok:false},413);
    const key=await crypto.subtle.importKey("jwk",verifyKey,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    const signature=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    if(!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,signature,encode("phl-website-v1\n"+raw)))return json({ok:false},403);
    const {time,nonce,ack}=JSON.parse(raw);
    if(!Number.isSafeInteger(time)||Math.abs(time-Date.now())>60000||!isId(nonce)||!Array.isArray(ack)||ack.length>25||!ack.every(isId))return json({ok:false},403);
    const result=await inbox(env).exchange(nonce,ack);
    return result?json(result):json({ok:false},409);
  }catch{return json({ok:false},503)}
}
const isId=id=>typeof id==="string"&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id);
export class WebsiteEnquiries extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    this.sql=ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, at INTEGER NOT NULL, fingerprint TEXT NOT NULL, payload TEXT)");
    this.sql.exec("CREATE INDEX IF NOT EXISTS recent ON requests(fingerprint,at)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS used(nonce TEXT PRIMARY KEY, at INTEGER NOT NULL)");
  }
  purge(now){
    this.sql.exec("DELETE FROM used WHERE at < ?",now-130000);
    this.sql.exec("DELETE FROM requests WHERE at <= ? OR (payload IS NULL AND at <= ?)",now-30*day,now-600000);
  }
  async schedule(){
    if(await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(Date.now()+day);
  }
  async alarm(){
    this.purge(Date.now());
    if(this.sql.exec("SELECT 1 FROM requests LIMIT 1").toArray().length)await this.ctx.storage.setAlarm(Date.now()+day);
  }
  async enqueue(record){
    const body=JSON.stringify(record);
    const digest=await crypto.subtle.digest("SHA-256",encode(body));
    const hash=btoa(String.fromCharCode(...new Uint8Array(digest)));
    await this.schedule();
    const at=Date.now();
    this.purge(at);
    if(!this.sql.exec("SELECT 1 FROM requests WHERE fingerprint=? AND at>? LIMIT 1",hash,at-600000).toArray().length)
      this.sql.exec("INSERT INTO requests VALUES(?,?,?,?)",crypto.randomUUID(),at,hash,body);
    return true;
  }
  exchange(nonce,ack){
    const now=Date.now();
    this.purge(now);
    if(!this.sql.exec("INSERT OR IGNORE INTO used VALUES(?,?)",nonce,now).rowsWritten)return null;
    for(const id of ack)this.sql.exec("UPDATE requests SET payload=NULL WHERE id=?",id);
    const rows=this.sql.exec("SELECT id,at,payload FROM requests WHERE payload IS NOT NULL ORDER BY at,id LIMIT 26").toArray();
    return {version:1,records:rows.slice(0,25).map(r=>({id:r.id,at:r.at,data:JSON.parse(r.payload)})),more:rows.length>25};
  }
}
