/* SWEKSHA direct-contact assistant: WhatsApp and phone only; no paid AI service. */
(function(){
'use strict';
if(document.getElementById('sweksha-guide'))return;
var root=document.createElement('div');root.id='sweksha-guide';
root.innerHTML=`<style>
#sweksha-guide{position:fixed;left:14px;bottom:18px;z-index:9000;font:15px/1.45 system-ui,sans-serif;color:#18334a}
#sweksha-guide *{box-sizing:border-box}#sweksha-guide button{font:inherit;cursor:pointer}
#sweksha-guide .sg-toggle{border:0;border-radius:28px;background:#123b54;color:white;padding:12px 17px;box-shadow:0 4px 18px #0003;font-weight:700}
#sweksha-guide .sg-panel{position:absolute;bottom:58px;left:0;width:min(340px,calc(100vw - 28px));max-height:70vh;overflow:auto;background:white;border:1px solid #b8d2dd;border-radius:16px;box-shadow:0 8px 30px #0003;padding:15px}
#sweksha-guide [hidden]{display:none!important}
#sweksha-guide .sg-head{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:700;font-size:18px}
#sweksha-guide .sg-close{background:none;border:0;font-size:24px;color:#18334a}
#sweksha-guide .sg-option{display:block;width:100%;text-align:center;border:1px solid #c3d8e2;border-radius:9px;background:#f3f8fa;color:#123b54;padding:11px;margin:8px 0;font-weight:700}
#sweksha-guide .sg-option:hover{background:#dceef1}
#sweksha-guide p{margin:9px 0}#sweksha-guide .sg-note{font-size:12px;color:#526979}
@media(max-width:600px){#sweksha-guide{left:10px;bottom:12px}#sweksha-guide .sg-toggle{padding:10px 12px;font-size:13px}}
</style>
<button class="sg-toggle" type="button" aria-expanded="false" aria-controls="sg-panel">💬 SWEKSHA Assistant</button>
<div class="sg-panel" id="sg-panel" hidden role="region" aria-label="SWEKSHA contact options">
<div class="sg-head">SWEKSHA Assistant<button class="sg-close" type="button" aria-label="Close assistant">×</button></div>
<p>नमस्कार! हमारी टीम से सीधे संपर्क करें।</p>
<p class="sg-note">Choose a contact option • हिंदी / English</p>
<div class="sg-content"></div></div>`;
document.body.appendChild(root);
var toggle=root.querySelector('.sg-toggle'),panel=root.querySelector('.sg-panel'),content=root.querySelector('.sg-content');
function addButton(label,handler){
 var b=document.createElement('button');b.type='button';b.className='sg-option';b.textContent=label;b.addEventListener('click',handler);content.appendChild(b);
}
addButton('WhatsApp पर चैट करें',function(){
 window.open('https://wa.me/917827474249?text='+encodeURIComponent('Hello SWEKSHA, I would like to discuss CVD/MPCVD machine service. Please assist me.'),'_blank','noopener');
});
addButton('सीधे कॉल करें / Call us',function(){window.location.href='tel:+917827474249';});
function close(){panel.hidden=true;toggle.setAttribute('aria-expanded','false');}
toggle.addEventListener('click',function(){
 if(!panel.hidden){close();return;}
 panel.hidden=false;toggle.setAttribute('aria-expanded','true');
});
root.querySelector('.sg-close').addEventListener('click',function(){close();toggle.focus();});
/* Close when the visitor clicks or taps anywhere outside the assistant. */
document.addEventListener('pointerdown',function(event){
 if(!panel.hidden&&!root.contains(event.target))close();
},true);
document.addEventListener('keydown',function(event){
 if(event.key==='Escape'&&!panel.hidden){close();toggle.focus();}
});
})();