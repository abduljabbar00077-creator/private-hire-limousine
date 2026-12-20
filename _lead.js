// Optional email enquiry capture. Disabled until all server-side bindings are configured.
export const leadsEnabled = env => Boolean(env.LEAD_EMAIL?.send && env.LEAD_RATE_LIMITER?.limit && env.LEAD_FROM && env.LEAD_TO && env.LEAD_CAPTURE_ENABLED === "true");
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
    const details=["New website quotation request (not a confirmed booking).","Contact: "+contact,"Pickup: "+pickup,"Destination: "+drop,urgent?"Urgent pickup requested, subject to availability":"Date/time (UAE): "+date+" "+time,"Passengers: "+pax];
    for(const key of ["Service type","Duration","Tour package","Transfer type","Vehicle preference","Flight number","Luggage","Itinerary","Journey notes","Return pickup","Airport meet & greet","Child seat","Base fare","Seat charges","Estimated fare"]) {const value=field(key,800);if(value)details.push(key+": "+value);}
    details.push("Source page: "+field("page",150),"The visitor expressly requested direct follow-up. Do not use for marketing.");
    await env.LEAD_EMAIL.send({from:env.LEAD_FROM,to:env.LEAD_TO,subject:"New Private Hire Limousine quote enquiry",text:details.join("\n")});
    return json({ok:true});
  }catch{return json({ok:false},503)}
}
