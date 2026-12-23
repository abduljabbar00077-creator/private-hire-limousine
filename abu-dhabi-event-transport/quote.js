(() => {
  "use strict";
  const form = document.getElementById("event-quote-form");
  if (!form) return;
  const rows = [
    ["company", "Company or agency"],
    ["dates", "Event date(s)"],
    ["passengers", "Estimated passengers"],
    ["venue", "Venue or destination"],
    ["pickup", "Pickup points and timings"],
    ["notes", "Other requirements"]
  ];
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const lines = ["Hello Private Hire Limousine, I would like a quote for event transport in Abu Dhabi.", ""];
    for (const [name, label] of rows) {
      const value = String(data.get(name) || "").trim();
      if (value) lines.push(label + ": " + value);
    }
    if(window.phlEnquirySource) lines.push("",window.phlEnquirySource.suffix);
    const target = new URL("https://wa.me/971508361599");
    target.searchParams.set("text", lines.join("\n"));
    window.location.assign(target.toString());
  });
  form.hidden = false;
})();
