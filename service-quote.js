(() => {
  "use strict";
  const form = document.getElementById("quoteForm");
  if (!form) return;
  const date = form.querySelector("#date");
  const time = form.querySelector("#time");
  const status = form.querySelector("#quoteStatus");
  const submit = form.querySelector('button[type="submit"]');
  const uaeNow = () => Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dubai",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  const refreshDate = () => { const n = uaeNow(); date.min = n.year+"-"+n.month+"-"+n.day; };
  refreshDate();
  const track = name => window.phlTrackEnquiry?.(name);
  form.addEventListener("input",()=>track("quote_started"),{once:true});
  const extras=document.createElement("details");
  extras.style.cssText="margin:14px 0;min-width:0;line-height:1.5";
  extras.innerHTML='<summary style="cursor:pointer;text-decoration:underline;text-underline-offset:4px">Vehicle &amp; trip details (optional)</summary>';
  const fleet=[...document.querySelectorAll(".fleet-card h4")].map(h=>h.textContent.trim());
  if(!form.elements.namedItem("Vehicle preference")){
    extras.insertAdjacentHTML("beforeend",'<label for="vehicle">Preferred vehicle</label><select id="vehicle" name="Vehicle preference"><option value="">Please advise</option></select>');
    const select=extras.querySelector("select");
    for(const model of ["Sedan","SUV",...fleet])select.add(new Option(model,model));
  }
  extras.insertAdjacentHTML("beforeend",'<label for="phlNotes">Return pickup, additional stops or special requests</label><textarea id="phlNotes" name="Journey notes" maxlength="400" rows="3" style="display:block;box-sizing:border-box;width:100%;font:inherit;font-size:16px;padding:10px;border-radius:6px;color:#14213a;background:white" placeholder="e.g. Return at 6 pm, two suitcases, child seat requested"></textarea>');
  const before=submit.previousElementSibling?.matches("p.note")?submit.previousElementSibling:submit;
  before.before(extras);
  function setField(name,value){
    const field=form.elements.namedItem(name);
    if(!field)return;
    field.value=value;
    field.dispatchEvent(new Event("input",{bubbles:true}));
  }
  for(const link of document.querySelectorAll("a[data-svc]")){
    link.addEventListener("click",()=>setField("Service type",link.dataset.svc));
  }
  for(const link of document.querySelectorAll("a.fleet-quote")){
    const model=link.closest(".fleet-card")?.querySelector("h4")?.textContent.trim();
    if(!model||!fleet.includes(model))continue;
    link.href="#book";link.removeAttribute("target");
    link.addEventListener("click",()=>{extras.open=true;setField("Vehicle preference",model)});
  }
  for(const link of document.querySelectorAll("a.route-link")){
    const route=link.closest("article")?.querySelector("h3")?.textContent.trim();
    if(!route)continue;
    link.addEventListener("click",()=>{
      const field=form.elements.namedItem("Journey notes");
      const old=field.value.replace(/^Route request: [^\n]*(?:\n|$)/,"");
      const notes="Route request: "+route+(old?"\n"+old:"");
      extras.open=true;
      if(notes.length<=field.maxLength)setField("Journey notes",notes);
      else {status.textContent="Please add your route to the notes before sending.";return}
      if(!form.elements.namedItem("Pickup").value){
        if(route.startsWith("DXB "))setField("Pickup","Dubai International Airport (DXB)");
        if(route.startsWith("AUH ")||route.startsWith("Abu Dhabi airport"))setField("Pickup","Zayed International Airport (AUH)");
      }
    });
  }
  if(document.querySelector('meta[name="phl-lead-enabled"][content="true"]')){
    const follow=document.createElement("fieldset");follow.style.cssText="margin:14px 0;padding:12px;border:1px solid #c9ad7a;border-radius:8px";
    follow.innerHTML='<legend>Optional direct follow-up</legend><label for="phlLeadContact">Phone or email (optional)</label><input id="phlLeadContact" name="contact" maxlength="120" autocomplete="off" placeholder="Your phone or email"><label style="display:flex;gap:8px;align-items:flex-start"><input style="width:18px;min-width:18px;min-height:18px;margin-top:4px" type="checkbox" name="consent"> <span>Please send my journey details and contact information to Private Hire Limousine for a quotation. <a href="/privacy-policy/">Privacy policy</a></span></label><div hidden aria-hidden="true"><label>Leave blank<input name="website" tabindex="-1" autocomplete="off"></label></div>';
    follow.style.minWidth="0";
    submit.before(follow);
    const consent=follow.querySelector("[name=consent]");
    const contact=follow.querySelector("#phlLeadContact");
    const original=submit.textContent;
    function syncConsent(){
      contact.required=consent.checked;
      submit.textContent=consent.checked?"Send my enquiry":original;
    }
    consent.addEventListener("change",syncConsent);
    syncConsent();
  }
  date.addEventListener("focus", refreshDate);
  const clearTimeError = () => time.setCustomValidity("");
  date.addEventListener("input", clearTimeError);
  time.addEventListener("input", clearTimeError);
  const review=document.createElement("details");
  review.innerHTML='<summary style="cursor:pointer;text-decoration:underline;text-underline-offset:4px">Review journey details</summary><div style="white-space:pre-line;overflow-wrap:anywhere"></div>';
  review.style.margin="14px 0";
  submit.before(review);
  const updateReview=()=>{
    if(!review.open)return;
    review.lastElementChild.textContent=[...new FormData(form)].filter(([key,value])=>!["contact","website","consent"].includes(key)&&String(value).trim()).map(([key,value])=>key+": "+value).join("\n")||"Add your journey details above.";
  };
  review.addEventListener("toggle",updateReview);
  form.addEventListener("input",updateReview);
  form.addEventListener("change",updateReview);
  form.addEventListener("submit", async e => {
    e.preventDefault();
    refreshDate();
    clearTimeError();
    const n=uaeNow();
    if (date.value===date.min && time.value<n.hour+":"+n.minute) time.setCustomValidity("Please choose a pickup time that is not in the past (UAE time).");
    if (!form.reportValidity()) return;
    const d = new FormData(form);
    for(const name of ["Pickup","Destination"]){
      if(!String(d.get(name)||"").trim()){
        const input=form.elements.namedItem(name);
        input.setCustomValidity("Enter a location.");
        input.addEventListener("input",()=>input.setCustomValidity(""),{once:true});
        input.reportValidity();return;
      }
    }
    const message = ["Hello, I would like a chauffeur quotation.","",...(d.get("Journey notes")?["Journey notes: "+String(d.get("Journey notes")).trim()]:[]),...(d.get("Service type")?["Service type: "+d.get("Service type")]:[]),...(d.get("Duration")?["Requested duration: "+d.get("Duration")]:[]),...(d.get("Tour package")?["Tour package: "+d.get("Tour package")]:[]),...(d.get("Itinerary")?["Preferred itinerary: "+String(d.get("Itinerary")).trim()]:[]),...(d.get("Transfer type")?["Transfer type: "+d.get("Transfer type")]:[]),...(d.get("Flight number")?["Flight number: "+String(d.get("Flight number")).trim()]:[]),...(d.get("Luggage")?["Luggage: "+String(d.get("Luggage")).trim()]:[]),"Pickup: "+String(d.get("Pickup")).trim(),"Destination: "+String(d.get("Destination")).trim(),"Date and pickup time (UAE): "+d.get("Date")+" "+d.get("Time"),"Passengers: "+d.get("Passengers"),"Vehicle preference: "+(d.get("Vehicle preference")||"Please advise.")].join("\n");
    const url = "https://wa.me/971508361599?text="+encodeURIComponent(message);
    const capture=d.get("consent")==="on";
    if(capture&&!/^(?:\+?[0-9][0-9 ()-]{5,24}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(String(d.get("contact")||"").trim())){const contact=form.querySelector("#phlLeadContact");contact.setCustomValidity("Enter a valid phone or email for direct follow-up, or uncheck the optional request.");contact.reportValidity();contact.addEventListener("input",()=>contact.setCustomValidity(""),{once:true});form.querySelector("[name=consent]").addEventListener("change",()=>contact.setCustomValidity(""),{once:true});return;}
    track("quote_form_submit");
    if(capture){
      submit.disabled=true;status.classList.add("ok");status.textContent="Sending your optional direct enquiry…";
      let delivered=false;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),4500);
      try{const data=Object.fromEntries(d.entries());data.consent=true;data.page=location.pathname;const response=await fetch("/api/lead",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:controller.signal});delivered=response.ok&&(await response.json()).ok===true;}catch{}finally{clearTimeout(timer);submit.disabled=false;}
      status.textContent=delivered?"Your direct enquiry has been sent. Continue to WhatsApp if you wish.":"We could not confirm direct delivery. Please send the message in WhatsApp.";
      const next=document.createElement("a");next.href=url;next.textContent=" Continue to WhatsApp";next.rel="noopener";status.appendChild(next);
      track(delivered?"lead_email_success":"lead_email_unconfirmed");
      if (!delivered) {track("whatsapp_handoff");location.assign(url);}
      return;
    }
    status.classList.add("ok");
    status.textContent="Your enquiry is ready. Please press Send in WhatsApp. This is not a confirmed booking.";
    const fallback=document.createElement("button");
    fallback.type="button";
    fallback.textContent="Open WhatsApp again";
    fallback.addEventListener("click",()=>window.open(url,"_blank","noopener"));
    status.appendChild(fallback);
    track("whatsapp_handoff");
    window.open(url,"_blank","noopener");
  });
  submit.disabled=false;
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
