(()=>{
 const panel=document.querySelector(".quote-panel");
 const book=document.getElementById("book");
 panel.classList.add("ready");
 function reveal(){
   panel.open=true;
   requestAnimationFrame(()=>book.scrollIntoView({block:"start"}));
 }
 document.addEventListener("click",event=>{
   const link=event.target.closest?.('a[href="#book"]');
   if(!link || event.ctrlKey || event.metaKey || event.shiftKey)return;
   if(link.dataset.trip) book.querySelector('[data-mode="'+link.dataset.trip+'"]')?.click();
   reveal();
 });
 function fromHash(){if(location.hash==="#book")reveal()}
 window.addEventListener("hashchange",fromHash);
 fromHash();
 const tools=document.querySelector(".fleet-tools"),rail=document.querySelector(".vehicle-rail");
 tools.hidden=false;
 const cars=Array.from(rail.children);
 function arrows(){
   tools.querySelector('[data-shift="-1"]').disabled=rail.scrollLeft<2;
   tools.querySelector('[data-shift="1"]').disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
 }
 tools.addEventListener("click",event=>{
   const button=event.target.closest("button");
   if(!button)return;
   if(button.dataset.filter){
     const type=button.dataset.filter;
     for(const item of tools.querySelectorAll("[data-filter]"))item.setAttribute("aria-pressed",String(item===button));
     for(const car of cars)car.hidden=type!=="All cars"&&!car.dataset.kind.split(" ").includes(type);
     const count=cars.filter(c=>!c.hidden).length;
     document.querySelector("#fleet-count").textContent=count+" vehicle"+(count===1?"":"s");
     rail.scrollLeft=0; arrows();
   }else{
     const card=rail.querySelector("article:not([hidden])");
     rail.scrollBy({left:Number(button.dataset.shift)*(card.getBoundingClientRect().width+16),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
   }
 });
 rail.addEventListener("scroll",arrows,{passive:true});
 window.addEventListener("resize",arrows);
 arrows();
})();
