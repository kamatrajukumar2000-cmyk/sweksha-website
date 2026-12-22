/* SWEKSHA guided enquiry assistant: existing service menu and enquiry routing preserved. */
(function(){
'use strict';
if(document.getElementById('sweksha-guide'))return;
var root=document.createElement('div');root.id='sweksha-guide';
root.innerHTML=`<style>
#sweksha-guide{position:fixed;left:14px;bottom:18px;z-index:9000;font:15px/1.45 system-ui,sans-serif;color:#18334a}
#sweksha-guide *{box-sizing:border-box}#sweksha-guide button{font:inherit;cursor:pointer}
#sweksha-guide .sg-toggle{border:0;border-radius:28px;background:#123b54;color:white;padding:12px 17px;box-shadow:0 4px 18px #0003;font-weight:700}
#sweksha-guide .sg-panel{position:absolute;bottom:58px;left:0;width:min(340px,calc(100vw - 28px));max-height:70vh;overflow:auto;background:white;border:1px solid #b8d2dd;border-radius:16px;box-shadow:0 8px 30px #0003;padding:15px}
#sweksha-guide [hidden]{display:none!important}#sweksha-guide .sg-head{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:700;font-size:18px}
#sweksha-guide .sg-close{background:none;border:0;font-size:24px;color:#18334a}
#sweksha-guide .sg-option{display:block;width:100%;text-align:left;border:1px solid #c3d8e2;border-radius:9px;background:#f3f8fa;color:#123b54;padding:9px;margin:6px 0}
#sweksha-guide .sg-option:hover{background:#dceef1}#sweksha-guide p{margin:9px 0}#sweksha-guide .sg-note{font-size:12px;color:#526979}
@media(max-width:600px){#sweksha-guide{left:10px;bottom:12px}#sweksha-guide .sg-toggle{padding:10px 12px;font-size:13px}}
</style>
<button class="sg-toggle" type="button" aria-expanded="false" aria-controls="sg-panel">💬 SWEKSHA Assistant</button>
<div class="sg-panel" id="sg-panel" hidden role="region" aria-label="SWEKSHA enquiry assistant">
<div class="sg-head">SWEKSHA Assistant<button class="sg-close" type="button" aria-label="Close assistant">×</button></div>
<p class="sg-note">Guided enquiry • हिंदी / English</p>
<div class="sg-content" aria-live="polite"></div></div>`;
document.body.appendChild(root);
var toggle=root.querySelector('.sg-toggle'),panel=root.querySelector('.sg-panel'),content=root.querySelector('.sg-content');
var items=[
['CVD/MPCVD Machine Service','CVD / MPCVD Machine Service','CVD/MPCVD Machine Service, inspection or maintenance'],
['Complete CVD Plant Setup','CVD Plant Setup / Installation','Complete CVD Plant Setup'],
['Spare Parts & Components','New CVD / MPCVD Parts & Components','Spare parts enquiry'],
['Machine Buy & Sell','CVD / MPCVD Machine Buy / Sell','Machine buy / sell'],
['Lab-Grown Diamond Trade','Lab-Grown Diamond Trade','Lab-grown diamond trade'],
['Talk to our team','Other Business Enquiry','General business enquiry']];
function button(label,fn){var b=document.createElement('button');b.type='button';b.className='sg-option';b.textContent=label;b.addEventListener('click',fn);content.appendChild(b);}
function menu(){content.replaceChildren();var p=document.createElement('p');p.textContent='नमस्कार! आपको किस सर्विस की जरूरत है? How can we help?';content.appendChild(p);items.forEach(function(item){button(item[0],function(){choose(item);});});}
function choose(item){content.replaceChildren();if(item[0]==='Talk to our team'){var p=document.createElement('p');p.textContent='आप SWEKSHA टीम से सीधे बात कर सकते हैं। Choose how you would like to contact us.';content.appendChild(p);button('WhatsApp पर चैट करें',function(){window.open('https://wa.me/917827474249?text='+encodeURIComponent('Hello SWEKSHA, I would like to speak with your team. Please assist me.'),'_blank','noopener');});button('सीधे कॉल करें / Call us',function(){location.href='tel:+917827474249';});button('← Back / वापस',menu);return;}var p=document.createElement('p');p.textContent='Selected: '+item[0]+'. Please share your contact and requirement in the enquiry form. हमारी टीम आपकी enquiry पर संपर्क करेगी।';content.appendChild(p);
button('Open enquiry form →',function(){close();var link=document.querySelector('a[href="#request"]');if(link)link.click();else location.hash='request';var select=document.getElementById('service');if(select){select.value=item[1];select.dispatchEvent(new Event('change',{bubbles:true}));}var problem=document.getElementById('problem');if(problem&&!problem.value)problem.value=item[2]+' — ';var name=document.getElementById('name');if(name)name.focus();});
button('← Back / वापस',menu);}
function close(){panel.hidden=true;toggle.setAttribute('aria-expanded','false');}
toggle.addEventListener('click',function(){if(!panel.hidden){close();return;}menu();panel.hidden=false;toggle.setAttribute('aria-expanded','true');root.querySelector('.sg-close').focus();});
root.querySelector('.sg-close').addEventListener('click',function(){close();toggle.focus();});
/* Outside click/tap closes the panel; clicks within the chatbot are ignored. */
document.addEventListener('pointerdown',function(event){if(!panel.hidden&&!root.contains(event.target))close();},true);
root.addEventListener('keydown',function(e){if(e.key==='Escape'){close();toggle.focus();}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden){close();toggle.focus();}});
})();