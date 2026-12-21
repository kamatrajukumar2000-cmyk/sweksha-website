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


/* SWEKSHA floating WhatsApp contact button — shared public-page component. */
(()=>{"use strict";
 if(document.getElementById("sweksha-floating-whatsapp"))return;
 const style=document.createElement("style");
 style.id="sweksha-floating-whatsapp-style";
 style.textContent=`
 #sweksha-floating-whatsapp{
  position:fixed;right:22px;bottom:24px;z-index:10040;
  width:60px;height:60px;display:grid;place-items:center;
  border-radius:50%;background:#25D366;color:#fff;
  border:2px solid rgba(255,255,255,.96);
  box-shadow:0 7px 24px rgba(0,0,0,.25),0 0 0 1px rgba(37,211,102,.18);
  text-decoration:none;transition:transform .18s ease,box-shadow .18s ease;
  -webkit-tap-highlight-color:transparent;
 }
 #sweksha-floating-whatsapp:hover{transform:translateY(-3px);box-shadow:0 10px 28px rgba(0,0,0,.3)}
 #sweksha-floating-whatsapp:focus-visible{outline:3px solid #07111f;outline-offset:4px}
 #sweksha-floating-whatsapp svg{width:32px;height:32px;display:block;fill:currentColor}
 #sweksha-floating-whatsapp .sweksha-wa-label{
  position:absolute;right:70px;white-space:nowrap;padding:7px 11px;
  border-radius:8px;background:#07111f;color:#fff;font:700 12px/1.2 Arial,sans-serif;
  box-shadow:0 4px 14px rgba(0,0,0,.18);opacity:0;pointer-events:none;
  transform:translateX(5px);transition:opacity .18s ease,transform .18s ease;
 }
 #sweksha-floating-whatsapp:hover .sweksha-wa-label,
 #sweksha-floating-whatsapp:focus-visible .sweksha-wa-label{opacity:1;transform:translateX(0)}
 @media(max-width:600px){
  #sweksha-floating-whatsapp{right:16px;bottom:18px;width:56px;height:56px}
  #sweksha-floating-whatsapp svg{width:30px;height:30px}
  #sweksha-floating-whatsapp .sweksha-wa-label{display:none}
 }
 @media(prefers-reduced-motion:reduce){#sweksha-floating-whatsapp,#sweksha-floating-whatsapp .sweksha-wa-label{transition:none}}
 `;
 document.head.appendChild(style);
 const link=document.createElement("a");
 link.id="sweksha-floating-whatsapp";
 link.href="https://wa.me/917827474249?text="+encodeURIComponent("Hello SWEKSHA, I need assistance with CVD / MPCVD machine service or a business enquiry.");
 link.target="_blank";link.rel="noopener noreferrer";
 link.setAttribute("aria-label","Chat with SWEKSHA on WhatsApp");
 link.setAttribute("title","Chat with SWEKSHA on WhatsApp");
 link.innerHTML='<span class="sweksha-wa-label" aria-hidden="true">Chat on WhatsApp</span><svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16.02 3C8.86 3 3.04 8.78 3.04 15.9c0 2.27.6 4.49 1.75 6.45L3 29l6.86-1.79a13.1 13.1 0 0 0 6.16 1.55h.01c7.15 0 12.97-5.79 12.97-12.9A12.8 12.8 0 0 0 25.2 6.7 12.9 12.9 0 0 0 16.02 3Zm0 23.56h-.01c-1.9 0-3.77-.51-5.4-1.48l-.39-.23-4.07 1.06 1.09-3.94-.25-.4a10.65 10.65 0 0 1-1.64-5.67c0-5.9 4.82-10.7 10.68-10.7 2.84 0 5.52 1.11 7.53 3.12a10.58 10.58 0 0 1 3.12 7.55c0 5.9-4.81 10.69-10.66 10.69Zm5.86-8.01c-.32-.16-1.9-.94-2.2-1.05-.3-.1-.51-.16-.73.16-.21.32-.83 1.05-1.02 1.27-.19.21-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.6-1.9-1.79-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.86.4-.3.32-1.13 1.1-1.13 2.68s1.16 3.11 1.32 3.33c.16.21 2.28 3.46 5.52 4.85.77.33 1.37.53 1.84.68.77.24 1.47.2 2.02.12.62-.1 1.9-.78 2.17-1.54.27-.75.27-1.4.19-1.54-.08-.13-.3-.21-.62-.37Z"/></svg>';
 document.body.appendChild(link);
})();