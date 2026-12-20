(()=>{
"use strict";
const $=id=>document.getElementById(id),form=$("quoteForm");
if(!form)return;
const all=selector=>Array.from(form.querySelectorAll(selector));
const track=event=>window.phlTrackEnquiry?.(event);
const value=id=>$(id).value.trim();
const label=id=>$(id).selectedOptions[0].textContent;
const path=location.pathname;
const models=[
 // vehicle, image, intercity/DXB, two hours Dubai, 10h/400km
 ["Lexus ES300","lexus-es300",310,240,800],
 ["BYD Han","byd-han",330,null,850],
 ["Toyota Highlander","toyota-highlander",330,255,850],
 ["EXEED RX","exeed-rx",330,null,850],
 ["EXEED VX","exeed-vx",null,null,950],
 ["GMC Yukon XL","gmc-yukon",605,null,1500],
 ["BMW 5 Series","bmw-5-series",440,375,1250],
 ["BMW 7 Series","bmw-7-series",860,720,2400],
 ["Mercedes-Benz S500","mercedes-s500",860,720,2400]
];
let mode="transfer",step=0,chosen=null,sending=false,service="";
const follow=!!document.querySelector('meta[name="phl-lead-enabled"][content="true"]');
const submit=form.querySelector('[type=submit]'),status=$("quoteStatus");
const returning=()=>mode==="transfer"&&$("round").checked;
const money=n=>"AED "+n.toLocaleString("en-US");
const book=$("book");
const first=form.querySelector('[data-step="0"]');
const firstNext=first.querySelector("[data-next]");
const extras=document.createElement("details");
extras.className="qExtras";
extras.innerHTML='<summary>Additional options</summary>';
firstNext.before(extras);
for(const id of ["seat","flight","itinerary"])extras.append(form.querySelector('label[for="'+id+'"]'),$(id));
const actions=form.querySelector(".qActions");
actions.prepend($("qFare"));
const firstBar=document.createElement("div");
firstBar.className="qFirstBar";
firstNext.before(firstBar);firstBar.append(firstNext);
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
for(const id of Object.keys(icons))form.querySelector('label[for="'+id+'"]').prepend(icon(id));
for(const [i,item] of all(".qSteps span").entries()){
 item.dataset.number=i+1;item.textContent=item.textContent.replace(/^\d+ /,"");
}
const filterBar=document.createElement("div");
filterBar.className="qFilters";filterBar.setAttribute("role","group");filterBar.setAttribute("aria-label","Filter vehicles");
$("qCars").before(filterBar);
function category(car){
 if(!car)return "All";
 if(["bmw-7-series","mercedes-s500"].includes(car[1]))return "VIP";
 return ["toyota-highlander","exeed-rx","exeed-vx","gmc-yukon"].includes(car[1])?"SUV":"Sedan";
}
function filterCars(type){
 for(const button of filterBar.children)button.setAttribute("aria-pressed",String(type===button.textContent));
 for(const b of $("qCars").children)b.hidden=type!=="All"&&b.dataset.type!==type&&!(type==="Sedan"&&b.dataset.type==="VIP");
}
for(const type of ["All","Sedan","SUV","VIP"]){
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
function estimate(car){
 if(returning()||value("pax")==="7+")return "Custom quote";
 let price;
 if(mode==="day"&&["day","auh","dub"].includes(value("package"))){
   if(!car)return "From AED 800 · 10 hours · 400 km";
   price=car[4];
 }
 if(mode==="hour"&&value("qCity")==="Dubai"&&Number(value("hours"))===2)price=car?.[3];
 if(mode==="transfer"&&["ad","dxb"].includes(value("qRoute")))price=car?.[2];
 return price?(mode==="day"?money(price)+" · 10 hours · 400 km":"From "+money(price)):"Custom quote";
}
function current(){
 const parts=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dubai",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 return parts.year+"-"+parts.month+"-"+parts.day+"T"+parts.hour+":"+parts.minute;
}
function sync(){
 for(const b of all("[data-mode]"))b.setAttribute("aria-pressed",String(b.dataset.mode===mode));
 for(const link of document.querySelectorAll("[data-tour-car]")){
   if(mode==="day"&&link.dataset.tourCar===chosen?.[0]&&value("package")===(path.includes("abu-dhabi")?"auh":"dub"))link.setAttribute("aria-current","true");
   else link.removeAttribute("aria-current");
 }
 $("qTransfer").hidden=$("returnBlock").hidden=mode!=="transfer";
 $("qHourly").hidden=mode!=="hour";$("qDaily").hidden=mode!=="day";
 $("returnFields").hidden=!returning();
 $("date").min=current().slice(0,10);$("rdate").min=value("date")||$("date").min;
 $("qFollow").hidden=!follow;
 $("qContact").hidden=!(follow&&$("consent").checked);
 submit.textContent=$("qContact").hidden?"Continue to WhatsApp":"Send enquiry";
 const fare=$("qFare");
 if(step===0&&fare.parentElement!==firstBar)firstBar.prepend(fare);
 if(step===1&&fare.parentElement!==actions)actions.prepend(fare);
 fare.hidden=step===2;
 const display=step===0&&!chosen?"":(chosen?chosen[0]:"Help me choose")+" · "+estimate(chosen).split(" · ")[0];
 if(fare.textContent!==display)fare.textContent=display;
}
function validate(){
 sync();
 for(const el of all("input,select,textarea")){
   el.setCustomValidity("");
   if(el.closest("[hidden]"))continue;
   if(el.required&&!el.value.trim())el.setCustomValidity("Please complete this field.");
   if(el.id==="time"&&value("date")+"T"+value("time")<current())el.setCustomValidity("Choose a future time in the UAE.");
   if(el.id==="rtime"&&value("rdate")+"T"+value("rtime")<=value("date")+"T"+value("time"))el.setCustomValidity("Return pickup must be after your first pickup.");
   if(el.id==="phlLeadContact"&&!/^(?:\+?[0-9][0-9 ()-]{5,24}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(el.value.trim()))el.setCustomValidity("Enter your phone number or email.");
   if(!el.validity.valid&&extras.contains(el))extras.open=true;
   if(!el.reportValidity())return false;
 }
 return true;
}
function details(){
 const data={
 "Service type":mode==="transfer"?(returning()?"Return transfer":"One-way transfer"):mode==="day"?"Full day":"Hourly hire in "+value("qCity"),
 "Transfer type":mode==="transfer"?label("qRoute"):"",
 "Tour package":mode==="day"?label("package"):"",
 Duration:mode==="hour"?value("hours")+" hours":"",
 Pickup:value("pickup"),Destination:value("drop"),Date:value("date"),Time:value("time"),
 "Return pickup":returning()?value("rdate")+" "+value("rtime")+" UAE · reverse journey":"",
 Passengers:value("pax"),Luggage:value("bags")?value("bags")+" bags":"",
 "Child seat":value("seat"),"Flight number":value("flight"),
 "Vehicle preference":chosen?.[0]||"Please advise",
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
   b.append(title,price);b.setAttribute("aria-pressed",String(chosen===car));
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
function show(next,scroll=true){
 if(sending)return;
 step=next;status.replaceChildren();
 all("[data-step]").forEach((el,i)=>el.hidden=i!==step);
 all(".qSteps span").forEach((el,i)=>{el.classList.toggle("qDone",i<step);if(i===step)el.setAttribute("aria-current","step");else el.removeAttribute("aria-current")});
 form.querySelector(".qActions").hidden=step===0;
 form.querySelector(".qActions [data-next]").hidden=step!==1;
 submit.hidden=step!==2;
 if(step===1)showCars();
 if(step===2)renderReview();
 const note=book.querySelector(":scope > h2 + .note");
 if(note)note.hidden=step!==0;
 sync();
 if(scroll){
   const heading=form.querySelector(".qSteps [aria-current]");heading.tabIndex=-1;heading.focus({preventScroll:true});
   $("book").scrollIntoView({block:"start"});
 }
}
function advance(){if(step<2&&validate())show(step+1)}
for(const b of all("[data-next]")){b.disabled=false;b.addEventListener("click",advance)}
$("qBack").addEventListener("click",()=>show(step-1));
for(const b of all("[data-mode]"))b.addEventListener("click",()=>{mode=b.dataset.mode;service="";sync()});
form.addEventListener("input",()=>track("quote_started"),{once:true});
form.addEventListener("change",e=>{if(["qRoute","package","qCity"].includes(e.target.id))service="";sync()});
form.addEventListener("input",e=>{e.target.setCustomValidity?.("");sync()});
form.addEventListener("keydown",e=>{if(e.key==="Enter"&&step<2&&e.target.tagName==="INPUT"&&!e.isComposing){e.preventDefault();advance()}});
function preset(type,kind,model,notes=""){
 if(sending)return;
 mode=type;service=notes;
 if(kind)$(type==="day"?"package":"qRoute").value=kind;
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
 });
}
function whatsappURL(data){
 const car=data["Vehicle preference"];
 const intro=car==="Please advise"
   ?"Hello Private Hire Limousine, please recommend a vehicle and send me a quotation."
   :"Hello Private Hire Limousine, please send me a quotation for the "+car+".";
 const fare=data["Estimated fare"];
 const body=lines(data).filter(([key])=>!["Vehicle preference","Estimated fare"].includes(key));
 const message=[intro, fare==="Custom quote"?"Please confirm the fare and availability.":"Estimated fare: "+fare,
   "",...body.map(([key,v])=>key+": "+v)].join("\n");
 return "https://wa.me/971508361599?text="+encodeURIComponent(message);
}
// Build the shortcut at tap time so switching vehicles or editing a trip never leaves a stale quote.
document.addEventListener("click",event=>{
 const link=event.target.closest?.('a[href^="https://wa.me/971508361599"]');
 if(!link||event.defaultPrevented||form.contains(link))return;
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
 if(step<2)return advance();
 if(value("date")+"T"+value("time")<current()){show(0);validate();return}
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
     const response=await fetch("/api/lead",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...data,contact:value("phlLeadContact"),consent:true,website:value("website"),page:path}),signal:ctrl.signal});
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

        const wrapper = document.createElement("div");
        wrapper.className = "place-field";
        input.parentNode.insertBefore(wrapper, input);
        wrapper.appendChild(input);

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
                .map((s) => ({ text: s.placePrediction.text.toString() }));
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
