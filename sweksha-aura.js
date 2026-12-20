/* SWEKSHA image viewer: full-size photos open in a new tab with a return button. */
(()=>{"use strict";
const isImageURL=(value)=>{try{const u=new URL(value,location.href);return /\.(?:avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(u.pathname)&&!u.pathname.endsWith("/")}catch(_){return false}};
const viewerURL=(src)=>{const u=new URL("image-viewer.html",location.href);u.searchParams.set("src",src);u.searchParams.set("return",location.href);return u.href};
const photoContext=(img,link)=>[
 img?.alt,img?.getAttribute("title"),img?.getAttribute("aria-label"),
 img?.getAttribute("src"),img?.currentSrc,link?.href,
 link?.getAttribute("title"),link?.getAttribute("aria-label"),
 img?.parentElement?.textContent,img?.parentElement?.parentElement?.textContent
].filter(Boolean).join(" ");
const isRajuPhoto=(img,link)=>/raju[\s_-]*kamat/i.test(photoContext(img,link));
document.addEventListener("DOMContentLoaded",()=>{
 // Block clicks on Raju Kamat photos, including images wrapped in links.
 document.addEventListener("click",event=>{
  const target=event.target;
  const img=target instanceof Element?target.closest("img"):null;
  if(!img||!isRajuPhoto(img,img.closest("a")))return;
  event.preventDefault();
  event.stopImmediatePropagation();
 },true);
 document.querySelectorAll("a[href]").forEach(a=>{
  const linkedImage=a.querySelector("img");
  if(linkedImage&&isRajuPhoto(linkedImage,a)){
   linkedImage.style.cursor="default";
   linkedImage.removeAttribute("title");
   return;
  }
  if(isImageURL(a.href)&&!isRajuPhoto(linkedImage,a)){a.href=viewerURL(a.href);a.target="_blank";a.rel="noopener noreferrer"}
 });
 document.querySelectorAll("img").forEach(img=>{
  // Raju Kamat profile/award photographs are fixed display thumbnails, never zoomable.
  if(isRajuPhoto(img,img.closest("a"))){img.style.cursor="default";img.removeAttribute("title");return;}
  if(img.closest("a, [data-seed-zoom], .seed-collection-card, .seed-collection-lightbox, .core-team-avatar, .portrait, .about-photo-figure")||!isImageURL(img.currentSrc||img.src))return;
  img.style.cursor="default";
  img.setAttribute("title","Click to view full image");
  img.addEventListener("click",()=>window.open(viewerURL(img.currentSrc||img.src),"_blank","noopener"));
 });
});
})();

/* SWEKSHA Aura Field — lightweight, accessible pointer interaction */
(()=>{"use strict";
const root=document.documentElement;
if(document.body?.hasAttribute("data-sweksha-static-ui"))return;
const fine=window.matchMedia&&window.matchMedia("(hover:hover) and (pointer:fine)").matches;
const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if(!fine||reduced)return;
let raf=0,lastX=innerWidth/2,lastY=innerHeight/3,hue=184,target=null;
const paint=(x,y)=>{root.style.setProperty("--sx-x",x+"px");root.style.setProperty("--sx-y",y+"px");root.style.setProperty("--sx-hue",String(Math.round(hue)))};
addEventListener("pointermove",e=>{lastX=e.clientX;lastY=e.clientY;const nx=e.clientX/Math.max(1,innerWidth),ny=e.clientY/Math.max(1,innerHeight);hue=178+nx*92+ny*28;if(!raf)raf=requestAnimationFrame(()=>{paint(lastX,lastY);raf=0});const next=e.target&&e.target.closest("a,button,[role='button'],.card,.panel,.expertise-card,article,summary");if(next!==target){if(target)target.classList.remove("sx-aura-active");target=next;if(target)target.classList.add("sx-aura-active")}},{passive:true});
addEventListener("pointerleave",()=>{if(target){target.classList.remove("sx-aura-active");target=null}root.style.setProperty("--sx-aura-opacity",".12")});
addEventListener("pointerenter",()=>root.style.setProperty("--sx-aura-opacity",".34"));
paint(lastX,lastY);
})();

/* Site-wide card lift and gentle pointer tilt. Delegated so cards loaded later work too. */
(()=>{"use strict";
 if(document.body?.hasAttribute("data-sweksha-static-ui"))return;
 const fine=window.matchMedia&&window.matchMedia("(hover:hover) and (pointer:fine)").matches;
 const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(!fine||reduced)return;
 const selector='[class*="card"],[class*="tile"],[class*="step"],[class*="faq"],[class*="feature"],[class*="listing"],[class*="service"],[class*="guide"],[class*="panel"],[class*="item"]';
 const excluded='header,footer,nav,main,.hero,.hero-slide,.sx3d-hero,.sx3d-copy,.container,.grid,.grid3,.section-head';
 let active=null;
 function findCard(node){
  if(!(node instanceof Element))return null;
  const card=node.closest(selector);
  if(!card||card.matches(excluded))return null;
  const rect=card.getBoundingClientRect();
  return rect.width>110&&rect.height>65?card:null;
 }
 function reset(){
  if(!active)return;
  active.classList.remove("sx-card-hover-active");
  active.style.removeProperty("--sx-card-tilt-x");
  active.style.removeProperty("--sx-card-tilt-y");
  active=null;
 }
 document.addEventListener("pointermove",event=>{
  const card=findCard(event.target);
  if(card!==active){reset();active=card;if(active)active.classList.add("sx-card-hover","sx-card-hover-active")}
  if(!card)return;
  const r=card.getBoundingClientRect();
  const px=(event.clientX-r.left)/Math.max(1,r.width);
  const py=(event.clientY-r.top)/Math.max(1,r.height);
  card.style.setProperty("--sx-card-tilt-x",((.5-py)*3.2).toFixed(2)+"deg");
  card.style.setProperty("--sx-card-tilt-y",((px-.5)*3.2).toFixed(2)+"deg");
 },{passive:true});
 document.addEventListener("pointerout",event=>{
  if(!active)return;
  if(event.target===active||active.contains(event.target)){
   if(!active.contains(event.relatedTarget))reset();
  }
 });
 document.addEventListener("focusin",event=>{
  const card=findCard(event.target);
  if(card)card.classList.add("sx-card-hover");
 });
})();
