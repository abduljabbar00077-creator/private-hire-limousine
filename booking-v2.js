(()=>{
"use strict";
const $=id=>document.getElementById(id),form=$("quoteForm");
if(!form)return;
const all=selector=>Array.from(form.querySelectorAll(selector));
const track=event=>window.phlTrackEnquiry?.(event);
const value=id=>$(id).value.trim();
const label=id=>$(id).selectedOptions[0].textContent;
const path=location.pathname;
// Carry only named campaign channels on the two pilot pages; no browser storage.
const quotePages=new Map([["/","Homepage"],["/abu-dhabi-airport-transfer/","Abu Dhabi airport transfers"]]);
const channels=new Map([["instagram","Instagram"],["facebook","Facebook"],["google_business_profile","Google Business Profile"]]);
const cleanPath=p=>p.replace(/\/index\.html$/,"/").replace(/\/?$/,"/");
const quotePage=quotePages.get(cleanPath(path));
const query=new URLSearchParams(location.search);
const sourceCode=[query.get("utm_source"),query.get("phl_source")].map(v=>(v||"").trim().toLowerCase()).find(v=>channels.has(v))||"";
const enquiryLabels=()=>quotePage?{"Found us via":channels.get(sourceCode)||"Unknown","Quote page":quotePage}:{};
const addQuickLinkLabels=link=>{
 const url=new URL(link.href);
 if(url.origin!=="https://wa.me"||url.pathname!=="/971508361599")return;
 const current=url.searchParams.get("text")||"Hello Private Hire Limousine, I’d like a quote.";
 const base=current.replace(/\n\nFound us via: (?:Instagram|Facebook|Google Business Profile|Unknown)\nQuote page: (?:Homepage|Abu Dhabi airport transfers)$/,"");
 url.searchParams.set("text",base+"\n\n"+Object.entries(enquiryLabels()).map(([k,v])=>k+": "+v).join("\n"));
 link.href=url.href;
};
if(quotePage&&sourceCode)document.addEventListener("click",event=>{
 const link=event.target.closest?.("a[href]");
 if(!link||event.defaultPrevented)return;
 const next=new URL(link.href,location.href);
 if(next.origin!==location.origin||cleanPath(next.pathname)===cleanPath(path)||!quotePages.has(cleanPath(next.pathname)))return;
 if(!next.searchParams.has("utm_source"))next.searchParams.set("phl_source",sourceCode);
 link.href=next.href;
});
const groupRates=[605,null,1500]; // Yukon XL and Mercedes-Benz Van
const models=[
 // vehicle, image, Abu Dhabi to Dubai, two hours Dubai, 10h/400km
 ["Lexus ES300","lexus-es300",350,240,800],
 ["BYD Han","byd-han",350,null,850],
 ["Toyota Highlander","toyota-highlander",350,255,850],
 ["EXEED RX","exeed-rx",350,null,850],
 ["EXEED VX","exeed-vx",380,null,950],
 ["GMC Yukon XL","gmc-yukon",...groupRates],
 ["BMW 5 Series","bmw-5-series",440,375,1250],
 ["BMW 7 Series","bmw-7-series",860,720,2400],
 ["Mercedes-Benz S500","mercedes-s500",1075,720,3000],
 ["Mercedes-Benz Van","mercedes-van",...groupRates]
];
// Suitcase estimates only. The operator supplied both VX configurations.
// Check uncertain seat layouts and mixed loads without blocking quotes or changing fares.
const largeBags={
 "lexus-es300":2, "byd-han":2, "bmw-5-series":2, "bmw-7-series":2,
 "mercedes-s500":2, "exeed-rx":2, "toyota-highlander":3, "gmc-yukon":5
};
function bagLabel(n,size){return n+" "+size+(n===1?" bag":" bags")}
function bagCount(){
 return [qty.bags&&bagLabel(qty.bags,"large"),qty.small&&bagLabel(qty.small,"small")].filter(Boolean).join(" + ")||"0 bags";
}
function luggage(car,party){
 const id=car?.[1],pax=party?.pax||0,large=party?.bags||0,small=party?.small||0;
 const total=large+small;
 if(id==="exeed-vx"){
   const folded="4 large bags with the third row folded",upright="2 small bags with the third row in use";
   if(pax>=6)return {label:upright,check:large>0||small>2};
   if(!pax||pax>=4)return {label:folded+" or "+upright,check:large>0||small>2};
   return {label:folded,check:total>4};
 }
 if(id==="toyota-highlander"&&pax>=4)return {label:"Luggage depends on third-row seating",check:total>0};
 const limit=largeBags[id];
 if(!limit)return {label:"Extra luggage space · Confirm layout",check:total>0};
 const label="About "+bagLabel(limit,"large")+(id==="toyota-highlander"?" with the third row folded":"");
 return {label,check:total>limit};
}
function luggageRequest(){
 const count=bagCount();
 return chosen&&luggage(chosen,qty).check?count+" · Please check luggage space":count;
}
let mode="transfer",step=0,chosen=null,sending=false,service="";
const follow=!!document.querySelector('meta[name="phl-lead-enabled"][content="true"]');
if(follow&&$("qContact")&&!$("phlLeadName")){
 const label=document.createElement("label"),input=document.createElement("input");
 input.id=label.htmlFor="phlLeadName";input.maxLength=100;input.autocomplete="name";
 label.textContent="Name (optional)";
 $("qContact").prepend(label,input);
}
const submit=form.querySelector('[type=submit]'),status=$("quoteStatus");
const returning=()=>mode==="transfer"&&$("round").checked;
const money=n=>"AED "+n.toLocaleString("en-US");
const book=$("book");
const icons={
 pickup:"M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0M15 10a3 3 0 11-6 0 3 3 0 016 0",
 drop:"M5 21V4m0 0c5-5 9 5 15 0v10c-6 5-10-5-15 0",
 date:"M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
 time:"M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 7v5l4 2",
 pax:"M13 8a4 4 0 11-8 0 4 4 0 018 0M2 21a7 6 0 0114 0M17 5a4 4 0 010 7m1 3q4 1 4 6",
 bags:"M4 7h16v13H4zM9 7V3h6v4M8 11v5m8-5v5M7 20v2m10-2v2"
};
function icon(key){
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");svg.setAttribute("class","qIcon");
 const path=document.createElementNS(svg.namespaceURI,"path");path.setAttribute("d",icons[key]);svg.append(path);return svg;
}
for(const id of ["pickup","drop","time","date"])form.querySelector('label[for="'+id+'"]').prepend(icon(id));
for(const [i,item] of all(".qSteps span").entries()){
 item.dataset.number=i+1;item.textContent=item.textContent.replace(/^\d+ /,"");
}
const filterBar=document.createElement("div");
filterBar.className="qFilters";filterBar.setAttribute("role","group");filterBar.setAttribute("aria-label","Filter vehicles");
$("qCars").before(filterBar);
function category(car){
 if(!car)return "All";
 if(car[1]==="mercedes-van")return "Van";
 if(["bmw-7-series","mercedes-s500"].includes(car[1]))return "VIP";
 return ["toyota-highlander","exeed-rx","exeed-vx","gmc-yukon"].includes(car[1])?"SUV":"Sedan";
}
function filterCars(type){
 for(const button of filterBar.children)button.setAttribute("aria-pressed",String(type===button.textContent));
 for(const b of $("qCars").children)b.hidden=type!=="All"&&b.dataset.type!==type&&!(type==="Sedan"&&b.dataset.type==="VIP");
}
for(const type of ["All","Sedan","SUV","Van","VIP"]){
 const button=document.createElement("button");button.type="button";button.textContent=type;
 button.addEventListener("click",()=>filterCars(type));filterBar.append(button);
}
const review=document.createElement("div");
review.className="qSummary";
review.innerHTML='<div class="qVehicle"><div><small>Vehicle preference</small><strong></strong></div></div><div class="qTotal"><span>Estimated fare</span><strong></strong></div><ul><li>Fuel and road tolls included</li><li>Free cancellation at least 24 hours before pickup</li></ul>';
$("qReview").before(review);review.querySelector(".qTotal").before($("qReview"));
function renderReview(){
 const vehicle=review.querySelector(".qVehicle");
 vehicle.querySelector("strong").textContent=chosen?.[0]||"Please recommend a vehicle";
 vehicle.querySelector("img")?.remove();
 if(chosen){
   const img=new Image();img.src="/images/fleet/"+chosen[1]+".webp";img.alt="";vehicle.prepend(img);
 }
 review.querySelector(".qTotal strong").textContent=estimate(chosen).split(" · ")[0];
 const data=details();
 const rows=$("qReview");rows.replaceChildren();
 const names={Pickup:"pickup",Destination:"drop",Date:"date",Time:"time",Passengers:"pax",Luggage:"bags"};
 for(let [key,v] of Object.entries(data)){
   if(["Vehicle preference","Estimated fare"].includes(key))continue;
   const row=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");
   if(names[key])dt.append(icon(names[key]));
   if(key==="Date")v=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(v+"T00:00:00Z"));
   dt.append(key==="Time"?"Time (UAE)":key);dd.textContent=v;row.append(dt,dd);rows.append(row);
 }
}
if("IntersectionObserver" in window){
 const observer=new IntersectionObserver(([entry])=>{
   document.body.classList.toggle("phl-quoting",entry.isIntersecting);
 });
 observer.observe(form);
}
const actions=form.querySelector(".qActions"),next=actions.querySelector("[data-next]");
const qty={pax:1,bags:0,small:0,infant:0,child:0,booster:0};
const seatLabels={infant:"Infant seat",child:"Child seat",booster:"Booster seat"};
const fee=()=>35*(qty.infant+qty.child+qty.booster);
let scheduled="",urgent=false;
const uae=ms=>new Date(ms+4*3600000).toISOString().slice(0,16);
const earliest=()=>uae(Math.ceil(Date.now()/60000)*60000+3600000);
const timeOK=()=>urgent||scheduled>=earliest();
const dateText=t=>new Date(t+"Z").toLocaleString("en-GB",{timeZone:"UTC",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
const isAirport=s=>/\b(airport|DXB|AUH|DWC|SHJ)\b|مطار/i.test(s);
const airportPickup=()=>isAirport(value("pickup"))||mode==="transfer"&&["dxb","arrival","connection"].includes(value("qRoute"));
function region(s){
 if(/\b(al ain|liwa|al dhafra|ruwais|sharjah|ajman|fujairah|ras al khaimah|umm al quwain|hatta)\b/i.test(s))return "";
 const a=/\b(abu dhabi|yas island|saadiyat|auh|zayed international airport)\b|أبوظبي|أبو ظبي/i.test(s);
 const d=/\b(dubai|dxb|dwc|burj khalifa|palm jumeirah)\b|دبي/i.test(s);
 return a===d?"":a?"auh":"dub";
}
function addressRoute(){
 const from=value("pickup"),to=value("drop"),a=region(from),b=region(to);
 const dxb=/\b(DXB|Dubai (?:International |Intl )?Airport)\b/i.test(from);
 let route="custom";
 // Match published intercity fares before the general airport category.
 if(dxb&&b==="auh")route="dxb";
 else if(a==="auh"&&b==="dub")route="ad";
 else if(isAirport(from)&&isAirport(to))route="connection";
 else if(isAirport(from))route="arrival";
 else if(isAirport(to))route="departure";
 else if(a==="dub"&&b==="auh")route="reverse";
 return route;
}
const pricedRoutes=new Set(["ad","reverse","dxb"]);
function syncRoutes(){
 const select=$("qRoute"),match=addressRoute();
 for(const option of select.options){
  option.disabled=pricedRoutes.has(option.value)&&option.value!==match;
 }
 if(pricedRoutes.has(select.value)&&select.value!==match)select.value=match;
}
function infer(){
 const route=addressRoute();
 $("qRoute").value=route;
 $("qTransfer").open=route==="custom";
 if(mode==="hour"&&value("pickup")){
  const city=region(value("pickup"));
  $("qCity").selectedIndex=city==="dub"?0:city==="auh"?1:2;
 }
}
function counter(id,name,min,max){
 const box=document.createElement("div");
 const label=document.createElement("span");label.textContent=name;box.append(label);
 const output=document.createElement("output");output.id=id;output.setAttribute("aria-label",name);
 for(const delta of [-1,1]){
  const b=document.createElement("button");b.type="button";b.textContent=delta<0?"−":"+";
  b.setAttribute("aria-label",(delta<0?"Decrease ":"Increase ")+name);
  b.onclick=()=>{qty[id]=Math.min(max,Math.max(min,qty[id]+delta));paint();sync()};
  box.append(b);if(delta<0)box.append(output);
 }
 function paint(){
  output.value=String(qty[id]);box.querySelector("button").disabled=qty[id]===min;box.lastChild.disabled=qty[id]===max;
 }
 $(seatLabels[id]?"seats":"party").append(box);paint();
}
counter("pax","Passengers",1,99);counter("bags","Large bags",0,99);counter("small","Small bags",0,99);
const bagHelp=document.createElement("p");
bagHelp.className="qHelp";bagHelp.id="bagHelp";
bagHelp.textContent="Large bags are about 70 × 45 × 28 cm including wheels. Count cabin-size bags as small. Mention strollers or oversized items under Extras.";
$("party").after(bagHelp);
for(const id of ["bags","small"])$(id).setAttribute("aria-describedby","bagHelp");
const bagNote=document.createElement("p");
bagNote.className="qHelp";bagNote.id="bagNote";bagNote.hidden=true;
$("selectedCar").after(bagNote);
const carHelp=form.querySelector('[data-step="2"] .qHelp');
if(carHelp)carHelp.textContent="Large bag estimates assume 70 × 45 × 28 cm. We’ll confirm space before booking.";
for(const [id,name] of Object.entries(seatLabels))counter(id,name,0,9);
const dialog=$("schedule");
$("when").onclick=()=>{
 const start=scheduled||uae(Math.ceil((Date.now()+3600000)/900000)*900000);
 $("date").min=uae(Date.now()).slice(0,10);
 $("date").value=start.slice(0,10);$("time").value=start.slice(11);$("time").setCustomValidity("");
 dialog.showModal();
};
$("today").onclick=()=>$("date").value=uae(Date.now()).slice(0,10);
$("tomorrow").onclick=()=>$("date").value=uae(Date.now()+86400000).slice(0,10);
$("cancelDate").onclick=()=>dialog.close();
$("urgent").onclick=()=>{urgent=true;scheduled="";dialog.close();sync()};
$("setDate").onclick=()=>{
 $("time").setCustomValidity("");
 if(!$("date").reportValidity()||!$("time").reportValidity())return;
 const at=value("date")+"T"+value("time");
 if(at<earliest()){
  $("time").setCustomValidity("Choose a time at least one hour ahead, or request urgent pickup.");$("time").reportValidity();return;
 }
 scheduled=at;urgent=false;dialog.close();sync();
};
function basePrice(car){
 if(returning()||qty.pax>=7)return null;
 if(mode==="day"&&value("package")!=="custom")return car?car[4]:800;
 if(mode==="hour"&&value("qCity")==="Dubai"&&Number(value("hours"))===2)return car?.[3];
 if(mode==="transfer"&&car){
  const route=value("qRoute");
  // A stale or manually changed selection cannot establish a published fare.
  if(route!==addressRoute())return null;
  if(route==="ad")return car[2];
  const dubaiCity=car[2]+40;
  if(route==="reverse")return dubaiCity;
  if(route==="dxb")return dubaiCity+20;
 }
}
function estimate(car){
 const n=basePrice(car);
 return n?((mode==="day"&&car?"":"From ")+money(n+fee())):"Custom quote";
}
// Keep only the current transfer in memory. Route estimates never set fares.
const drive=document.createElement("div");
drive.id="driveEstimate";
drive.setAttribute("role","status");
drive.hidden=true;
$("tripBrief").after(drive);
let lastDrive=null;
function selectedPlace(id){
 const input=$(id);
 return input.value===input.dataset.placeLabel ? input.dataset.placeId : "";
}
function driveKey(){
 const a=selectedPlace("pickup"),b=selectedPlace("drop");
 return mode==="transfer" && a && b && a!==b ? JSON.stringify([a,b]) : "";
}
function displayDrive(){
 const visible=step>=2 && lastDrive?.key===driveKey() && lastDrive.text;
 drive.hidden=!visible;
 if(!visible){drive.replaceChildren();return}
 const source=document.createElement("span");
 source.textContent="Google Maps";
 source.setAttribute("translate","no");
 drive.replaceChildren((returning()?"Outbound":"Drive")+" estimate · "+lastDrive.text,source);
}
async function requestDrive(){
 const key=driveKey();
 if(!key || lastDrive?.key===key)return;
 const current=lastDrive={key,text:""};
 try{
  const [{Route},{Place}]=await Promise.all(["routes","places"].map(name=>google.maps.importLibrary(name)));
  if(current!==lastDrive || key!==driveKey() || step<2){if(current===lastDrive)lastDrive=null;return}
  const [origin,destination]=JSON.parse(key).map(id=>new Place({id}));
  const {routes}=await Route.computeRoutes({
   origin,destination,travelMode:"DRIVING",routingPreference:"TRAFFIC_UNAWARE",
   fields:["distanceMeters","durationMillis"]
  });
  const {distanceMeters:m,durationMillis:ms}=routes?.[0]||{};
  if(current!==lastDrive || !Number.isFinite(m) || !Number.isFinite(ms) || m<=0 || ms<=0)return;
  const minutes=Math.ceil(ms/60000);
  const duration=[minutes>=60?Math.floor(minutes/60)+" hr":"",minutes%60?minutes%60+" min":""].filter(Boolean).join(" ");
  current.text=(m<1000?Math.round(m)+" m":Math.round(m/100)/10+" km")+" · "+duration;
  displayDrive();
 }catch{
  // Quota, network or authorization errors must never interrupt a quotation.
  if(current===lastDrive)lastDrive=null;
 }
}
function sync(){
 if(mode==="transfer")syncRoutes();
 for(const b of all("[data-mode]"))b.setAttribute("aria-pressed",String(b.dataset.mode===mode));
 for(const a of document.querySelectorAll("[data-tour-car]")){
  if(mode==="day"&&a.dataset.tourCar===chosen?.[0]&&value("package")===(path.includes("abu-dhabi")?"auh":"dub"))a.setAttribute("aria-current","true");
  else a.removeAttribute("aria-current");
 }
 $("destination").hidden=$("qTransfer").hidden=$("returnBlock").hidden=mode!=="transfer";
 $("qHourly").hidden=mode!=="hour";$("qDaily").hidden=mode!=="day";
 $("returnFields").hidden=!returning();
 $("rdate").min=(scheduled||uae(Date.now())).slice(0,10);
 $("routeSummary").textContent=label("qRoute")+" · Edit";
 $("when").textContent=urgent?"Urgent pickup · Edit":scheduled?dateText(scheduled)+" UAE · Edit":"Select pickup date & time";
 $("timing").textContent=urgent?"Subject to availability. We’ll confirm the earliest pickup.":"Schedule at least one hour ahead or request urgent pickup.";
 $("flightBox").hidden=!(airportPickup()||mode==="transfer"&&(isAirport(value("drop"))||value("qRoute")==="departure"));
 $("meetLabel").hidden=!airportPickup();$("signBox").hidden=!airportPickup()||!$("meet").checked;
 $("qFollow").hidden=!follow;$("qContact").hidden=!(follow&&$("consent").checked);
 submit.textContent=$("qContact").hidden?"Continue to WhatsApp":"Send enquiry";
 const fare=$("qFare");fare.hidden=step===4||(step<2&&!chosen);
 const total=estimate(chosen);
 const display=(chosen?.[0]||"Help me choose")+" · "+total+(fee()&&!basePrice(chosen)?" + "+money(fee())+" seats":"");
 if(fare.textContent!==display)fare.textContent=display;
 $("tripBrief").hidden=step===0||step===4;
 $("tripBrief").textContent=[value("pickup")+(mode==="transfer"?" → "+value("drop"):""),step>=2?[urgent?"Urgent":scheduled?dateText(scheduled):"",qty.pax+" pax",bagCount()].join(" · "):""].filter(Boolean).join("\n");
 displayDrive();
}
function validate(){
 sync();
 if(step===1&&!timeOK()){$("when").click();return false}
 for(const el of all('[data-step="'+step+'"] input,[data-step="'+step+'"] select,[data-step="'+step+'"] textarea')){
  el.setCustomValidity("");
  if(el.closest("[hidden]"))continue;
  if(el.required&&!el.value.trim())el.setCustomValidity("Please complete this field.");
  if(el.id==="rtime"&&value("rdate")+"T"+value("rtime")<=(scheduled||uae(Date.now())))el.setCustomValidity("Return pickup must be after pickup.");
  if(el.id==="phlLeadContact"&&!/^(?:\+?[0-9][0-9 ()-]{5,24}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(el.value.trim()))el.setCustomValidity("Enter a phone number or email.");
  if(!el.reportValidity())return false;
 }
 return true;
}
function details(){
 const greet=airportPickup()&&$("meet").checked;
 const data={
 "Service type":mode==="transfer"?(returning()?"Return transfer":"One-way transfer"):mode==="day"?"Full day":"Hourly hire in "+value("qCity"),
 "Transfer type":mode==="transfer"?label("qRoute"):"",
 "Tour package":mode==="day"?label("package"):"",
 Duration:mode==="hour"?value("hours")+" hours":"",
 Pickup:value("pickup"),Destination:mode==="transfer"?value("drop"):"As per itinerary",
 Date:scheduled.slice(0,10),Time:scheduled.slice(11),"Pickup timing":urgent?"Urgent · subject to availability":"",
 "Return pickup":returning()?value("rdate")+" "+value("rtime")+" UAE · reverse journey":"",
 Passengers:String(qty.pax),Luggage:luggageRequest(),
 "Airport meet & greet":greet?"Free · "+value("sign"):"",
 "Child seat":Object.entries(seatLabels).filter(([id])=>qty[id]).map(([id,name])=>name+" × "+qty[id]).join(", "),
 "Seat charges":fee()?money(fee())+" at AED 35 each":"",
 "Base fare":fee()&&basePrice(chosen)?money(basePrice(chosen)):"",
 "Flight number":$("flightBox").hidden?"":value("flight"),"Vehicle preference":chosen?.[0]||"Please advise",
 Itinerary:value("itinerary"),"Journey notes":service,"Estimated fare":estimate(chosen)
 };
 return Object.fromEntries(Object.entries(data).filter(([,v])=>v));
}
function showCars(){
 $("qCars").replaceChildren();
 for(const car of [null,...models]){
   const b=document.createElement("button");b.type="button";b.dataset.type=category(car);
   if(car){
     const img=new Image();img.src="/images/fleet/"+car[1]+".webp";img.alt="";img.width=512;img.height=341;b.append(img);
   }
   const title=document.createElement("span"),price=document.createElement("small");
   title.textContent=car?.[0]||"Help me choose";price.textContent=estimate(car).split(" · ")[0];
   b.append(title,price);
   if(car){
     const info=document.createElement("small");info.className="qBenefit";
     info.textContent=category(car)+" · "+(airportPickup()?"60":"15")+" min free waiting";
     const guide=luggage(car,qty);
     const space=document.createElement("small");space.className="qBenefit qBags";
     space.append(icon("bags"),guide.label);
     if(guide.check){
       const flag=document.createElement("strong");flag.textContent=car[1]==="exeed-vx"?"Need more room? Try the Yukon XL or Mercedes-Benz Van.":"We’ll check the fit";
       space.append(flag);
     }
     b.append(space,info);
   }b.setAttribute("aria-pressed",String(chosen===car));
   b.addEventListener("click",()=>{
     chosen=car;
     for(const item of all("#qCars button"))item.setAttribute("aria-pressed",String(item===b));
     sync();
   });
   $("qCars").append(b);
 }
 filterCars("All");
}
function lines(data){
 return Object.entries(data).map(([k,v])=>[k==="Time"?"Time (UAE)":k,v]);
}
function show(n,scroll=true){
 if(sending)return;
 step=n;status.replaceChildren();
 all("[data-step]").forEach((e,i)=>e.hidden=i!==step);
 const titleNode=book.querySelector("h2");
 if(titleNode){
  if(!titleNode.dataset.original)titleNode.dataset.original=titleNode.textContent;
  titleNode.textContent=[titleNode.dataset.original,"Journey details","Choose your vehicle","Optional extras","Review your quote"][step];
 }
 const steps=form.querySelector(".qSteps");steps.hidden=!step;
 all(".qSteps span").forEach((e,i)=>{e.classList.toggle("qDone",i<step);if(i===step)e.setAttribute("aria-current","step");else e.removeAttribute("aria-current")});
 $("qBack").hidden=step===0;next.hidden=step===4;submit.hidden=step!==4;
 next.textContent=["Continue","See prices","Continue","Review quote",""][step];
 if(step===2){showCars();requestDrive()}
 if(step===3){
  const target=$("selectedCar");target.replaceChildren();
  if(chosen){const img=new Image();img.src="/images/fleet/"+chosen[1]+".webp";img.alt="";target.append(img)}
  target.append(chosen?.[0]||"Help me choose");
  const guide=luggage(chosen,qty);
  bagNote.hidden=!chosen||!guide.check;
  bagNote.textContent=bagNote.hidden?"":"We’ll check space for "+bagCount()+". Add bag sizes under special requests."+(chosen[1]==="exeed-vx"?" For more room, consider the GMC Yukon XL or Mercedes-Benz Van.":"");
 }
 if(step===4)renderReview();
 sync();
 if(scroll){
  const title=step?form.querySelector(".qSteps [aria-current]"):book.querySelector("h2");
  if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
  book.scrollIntoView({block:"start"});
 }
}
function advance(){
 if(step>=4||!validate())return;
 if(step===0&&mode==="transfer"&&value("qRoute")==="custom")$("qTransfer").open=true;
 show(step+1);
}
next.disabled=false;next.onclick=advance;
$("qBack").onclick=()=>show(step-1);
for(const b of all("[data-mode]"))b.onclick=()=>{mode=b.dataset.mode;service="";infer();sync()};
form.addEventListener("input",()=>track("quote_started"),{once:true});
function update(e){
 e.target.setCustomValidity?.("");
 if(["pickup","drop"].includes(e.target.id)){infer();service=""}
 if(e.target.id==="qRoute")$("qTransfer").open=false;
 sync();
}
form.addEventListener("input",update);
form.addEventListener("change",update);
form.addEventListener("keydown",e=>{
 if(e.key!=="Enter"||e.target.tagName!=="INPUT"||e.isComposing)return;
 if(dialog.open){e.preventDefault();$("setDate").click()}
 else if(step<4){e.preventDefault();advance()}
});
function preset(type,kind,model,notes=""){
 if(sending)return;
 mode=type;service=notes;
 if(kind)$(type==="day"?"package":"qRoute").value=kind;
 if(type==="transfer"&&value("pickup")&&value("drop"))infer();
 if(model)chosen=models.find(c=>c[0]===model)||null;
 show(0,false);
}
if(path.includes("full-day-tour"))preset("day",path.includes("abu-dhabi")?"auh":"dub");
else if(path.includes("airport-transfer"))preset("transfer","arrival");
else if(path.includes("dubai-to-abu-dhabi-limousine"))preset("transfer","reverse");
else if(path.includes("abu-dhabi-limousine"))$("qCity").value="Abu Dhabi";
for(const link of document.querySelectorAll("[data-tour-car]")){
 link.addEventListener("click",()=>preset("day",path.includes("abu-dhabi")?"auh":"dub",link.dataset.tourCar));
}
for(const link of document.querySelectorAll("a[data-fare]")){
 link.addEventListener("click",()=>{
   if(sending)return;
   if(link.dataset.fare==="hour"){
     $("qCity").value="Dubai";$("hours").value="2";preset("hour");
   }else preset("transfer",link.dataset.fare);
 });
}
for(const card of document.querySelectorAll("#fleet .fleet-card")){
 const car=models.find(c=>c[0]===card.querySelector(".model-name")?.textContent.trim());
 const rate=card.querySelector(".day-rate");
 if(!car||!rate)continue;
 const space=document.createElement("div");space.className="fleet-bags";
 space.append(icon("bags"),luggage(car).label);
 rate.before(space);
}
for(const link of document.querySelectorAll(".fleet-quote,.day-rate")){
 const model=link.closest(".fleet-card")?.querySelector(".model-name,h4")?.textContent.trim();
 if(!models.some(c=>c[0]===model))continue;
 link.href="#book";link.removeAttribute("target");
 link.addEventListener("click",()=>link.matches(".day-rate")?preset("day","day",model):preset(mode,null,model,service));
}
for(const link of document.querySelectorAll("[data-svc]")){
 link.addEventListener("click",()=>{
   const name=link.dataset.svc;
   if(/Hour/.test(name))preset("hour",null,null,name);
   else if(/Full-Day|Sightseeing/.test(name))preset("day",/Sightseeing/.test(name)?"custom":"day",null,name);
   else preset("transfer",/Airport/.test(name)?"arrival":"custom",null,name);
 });
}
for(const link of document.querySelectorAll("#tour a[href='#book'],#dubai-tour a[href='#book']"))link.addEventListener("click",()=>preset("day",link.closest("#tour")?"auh":"dub"));
for(const link of document.querySelectorAll("a.route-link")){
 link.addEventListener("click",()=>{
   const route=link.closest("article")?.querySelector("h3")?.textContent.trim()||"";
   preset("transfer","arrival",null,route);
   if(!value("pickup")&&route.startsWith("DXB "))$("pickup").value="Dubai International Airport (DXB)";
   if(!value("pickup")&&/^(AUH |Abu Dhabi airport)/.test(route))$("pickup").value="Zayed International Airport (AUH)";
   infer();sync();
 });
}
function whatsappURL(data){
 const car=data["Vehicle preference"];
 const intro=car==="Please advise"
   ?"Hello Private Hire Limousine, please recommend a vehicle and send me a quotation."
   :"Hello Private Hire Limousine, please send me a quotation for the "+car+".";
 const fare=data["Estimated fare"];
 const body=lines({...data,...enquiryLabels()}).filter(([key])=>!["Vehicle preference","Estimated fare"].includes(key));
 const message=[intro, fare==="Custom quote"?"Please confirm the fare and availability.":"Estimated fare: "+fare,
   "",...body.map(([key,v])=>key+": "+v)].join("\n");
 return "https://wa.me/971508361599?text="+encodeURIComponent(message);
}
// Build the shortcut at tap time so switching vehicles or editing a trip never leaves a stale quote.
document.addEventListener("click",event=>{
 const link=event.target.closest?.('a[href^="https://wa.me/971508361599"]');
 if(!link||event.defaultPrevented||form.contains(link))return;
 if(quotePage)addQuickLinkLabels(link);
 if(link.matches("#tourWa,#tourWa2")){
   if(!chosen)return;
   const city=link.id==="tourWa"?"Abu Dhabi":"Dubai";
   const data=mode==="day"&&value("package")===(link.id==="tourWa"?"auh":"dub")?details():{
     "Vehicle preference":chosen[0],"Tour package":city+" tour · 10 hours · 400 km",
     "Estimated fare":chosen[4]?money(chosen[4]):"Custom quote"
   };
   event.preventDefault();track("whatsapp_handoff");window.open(whatsappURL(data),"_blank","noopener");return;
 }
 if(!link.matches(".phl-mobile-wa,.phl-whatsapp,.phl-site-footer a,.hero-action,#waBtn,#waFloat,.floating-wa,.wa,.btn.ghost"))return;
 if(!chosen&&!step&&!["pickup","drop","date","time","pax","itinerary","flight"].some(value))return;
 const url=whatsappURL(details());
 event.preventDefault();
 track("whatsapp_handoff");
 if(link.target==="_blank")window.open(url,"_blank","noopener");
 else location.assign(url);
});
form.addEventListener("submit",async e=>{
 e.preventDefault();
 if(sending)return;
 if(step<4)return advance();
 if(!timeOK()||returning()&&value("rdate")+"T"+value("rtime")<=(scheduled||uae(Date.now()))){show(1);validate();return}
 if(!validate())return;
 const data=details();
 const url=whatsappURL(data);
 const link=document.createElement("a");link.href=url;link.textContent="Continue to WhatsApp";link.rel="noopener";
 track("quote_form_submit");
 if(follow&&$("consent").checked){
   sending=true;submit.disabled=$("qBack").disabled=$("consent").disabled=$("phlLeadContact").disabled=true;
   status.textContent="Sending your enquiry…";
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),7000);
   let sent=false;
   try{
     const response=await fetch("/api/lead",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...data,customerName:$("phlLeadName")?.value.trim()||"",contact:value("phlLeadContact"),consent:true,website:value("website"),page:path,...(quotePage?{leadSource:sourceCode}:{})}),signal:ctrl.signal});
     sent=response.ok&&(await response.json()).ok===true;
   }catch{}finally{
     clearTimeout(timer);sending=false;submit.disabled=$("qBack").disabled=$("consent").disabled=$("phlLeadContact").disabled=false;
   }
   track(sent?"lead_email_success":"lead_email_unconfirmed");
   status.textContent=sent?"Enquiry received. We’ll contact you with a quote. WhatsApp is optional. ":"Delivery unconfirmed. Please continue on WhatsApp and press Send. ";
   status.append(link);
   if(!sent){track("whatsapp_handoff");location.assign(url)}
 }else{
   status.textContent="Press Send in WhatsApp to request your quote. ";status.append(link);
   track("whatsapp_handoff");window.open(url,"_blank","noopener");
 }
});
show(0,false);
})();
(() => {
  const form = document.getElementById("quoteForm");
  if (!form) return;
  const mapsKey = form.dataset.mapsKey || "";
  if (!mapsKey || mapsKey === "__GOOGLE_MAPS_API_KEY__") return;

  window.initPrivateHirePlaces = async () => {
    try {
      const { AutocompleteSuggestion } = await google.maps.importLibrary("places");
      ["pickup", "drop"].forEach((id) => {
        const input = document.getElementById(id);
        if (!input || input.dataset.placesReady) return;
        input.dataset.placesReady = "true";
        input.setAttribute("role", "combobox");
        input.setAttribute("aria-autocomplete", "list");
        input.setAttribute("aria-expanded", "false");

        const hadFocus = document.activeElement === input;
        const wrapper = document.createElement("div");
        wrapper.className = "place-field";
        input.parentNode.insertBefore(wrapper, input);
        wrapper.appendChild(input);
        if (hadFocus) input.focus({ preventScroll: true });

        const panel = document.createElement("div");
        panel.className = "place-suggestions";
        panel.hidden = true;
        panel.setAttribute("role", "listbox");
        wrapper.appendChild(panel);

        let timer;
        let requestNumber = 0;
        const close = () => {
          panel.hidden = true;
          panel.replaceChildren();
          input.setAttribute("aria-expanded", "false");
        };
        const show = (items) => {
          panel.replaceChildren();
          items.forEach((item) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "place-suggestion";
            button.setAttribute("role", "option");
            button.textContent = item.text;
            button.addEventListener("click", () => {
              ++requestNumber;
              clearTimeout(timer);
              input.dataset.placeId = item.id || "";
              input.dataset.placeLabel = item.text;
              input.value = item.text;
              input.dispatchEvent(new Event("change", { bubbles: true }));
              input.focus();close();
            });
            panel.appendChild(button);
          });
          if (items.length) {
            const attribution = document.createElement("div");
            attribution.className = "place-powered";
            attribution.textContent = "Powered by Google";
            panel.appendChild(attribution);
            panel.hidden = false;
            input.setAttribute("aria-expanded", "true");
          } else close();
        };

        input.addEventListener("input", () => {
          clearTimeout(timer);
          delete input.dataset.placeId;
          delete input.dataset.placeLabel;
          close();
          const query = input.value.trim();
          const thisRequest = ++requestNumber;
          if (query.length < 3) { close(); return; }
          timer = setTimeout(async () => {
            try {
              const response = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
                input: query,
                includedRegionCodes: ["ae"]
              });
              if (thisRequest !== requestNumber) return;
              const items = (response.suggestions || [])
                .filter((s) => s.placePrediction)
                .slice(0, 6)
                .map((s) => ({ id: s.placePrediction.placeId, text: s.placePrediction.text.toString() }));
              show(items);
            } catch (error) {
              close();
              console.warn("Place suggestions unavailable", error);
            }
          }, 250);
        });
        input.addEventListener("keydown", (event) => {
          if (event.key === "Escape") close();
          if (event.key === "ArrowDown" && !panel.hidden) {
            event.preventDefault();
            panel.querySelector("button")?.focus();
          }
        });
        panel.id=id+"-suggestions";input.setAttribute("aria-controls",panel.id);
        wrapper.addEventListener("focusout",()=>setTimeout(()=>{if(!wrapper.contains(document.activeElement)){++requestNumber;clearTimeout(timer);close();}},0));
        panel.addEventListener("keydown",event=>{const options=Array.from(panel.querySelectorAll("button"));const i=options.indexOf(document.activeElement);if(event.key==="Escape"){event.preventDefault();input.focus();close();}else if(event.key==="ArrowDown"||event.key==="ArrowUp"){event.preventDefault();const next=i+(event.key==="ArrowDown"?1:-1);if(next<0)input.focus();else options[Math.min(next,options.length-1)]?.focus();}});
        if (document.activeElement === input && input.value.trim().length >= 3) input.dispatchEvent(new Event("input"));
      });
    } catch (error) {
      console.warn("Google Places could not be initialized", error);
    }
  };

  let requested = false;
  const loadMaps = () => {
    if (requested) return;
    requested = true;
    const googleScript = document.createElement("script");
    googleScript.async = true;
    googleScript.src = "https://maps.googleapis.com/maps/api/js?key=" +
      encodeURIComponent(mapsKey) + "&v=weekly&loading=async&callback=initPrivateHirePlaces";
    googleScript.onerror = () => console.warn("Google Maps could not be loaded");
    document.head.appendChild(googleScript);
  
  };
  ["pickup","drop"].forEach(id => {
    const input = document.getElementById(id);
    if (input) {
      input.addEventListener("focus", loadMaps, {once:true});
    }
  });
})();
