/* SWEKSHA bilingual AI chat assistant */
(() => {
  "use strict";
  if (window.__swekshaChatLoaded) return;
  window.__swekshaChatLoaded = true;
  const URL_BASE = "https://xotqafgkubodqpirfpfb.supabase.co";
  const PUBLIC_KEY = "sb_publishable_BDsby1luWPSrviDTYNT83g_Y6eMqLpf";
  const ENDPOINT = URL_BASE + "/functions/v1/sweksha-chat";
  const PHONE = "917827474249";
  const css = [
    "#sweksha-ai-launch{position:fixed;left:18px;bottom:20px;z-index:9998;border:0;border-radius:999px;padding:13px 17px;background:#092238;color:#fff;font:700 14px Arial;box-shadow:0 8px 28px #07111f38;cursor:pointer}",
    "#sweksha-ai-launch span{color:#55ddca;margin-right:7px}",
    "#sweksha-ai-panel{position:fixed;left:18px;bottom:82px;z-index:9999;width:min(380px,calc(100vw - 36px));height:min(570px,calc(100dvh - 115px));display:none;flex-direction:column;background:#fff;border:1px solid #d9e5ed;border-radius:18px;box-shadow:0 18px 60px #07111f38;overflow:hidden;font:14px/1.45 Arial;color:#172638}",
    "#sweksha-ai-panel.open{display:flex}#sweksha-ai-head{background:#081a2b;color:#fff;padding:15px 16px;display:flex;align-items:center;justify-content:space-between}",
    "#sweksha-ai-head strong{display:block;font-size:15px}#sweksha-ai-head small{color:#b9d0df}#sweksha-ai-close{border:1px solid #587184;background:transparent;color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer}",
    "#sweksha-ai-lang{padding:8px 12px;background:#f1f7f9;border-bottom:1px solid #e2ebef;display:flex;gap:7px;align-items:center;font-size:12px;color:#536577}",
    "#sweksha-ai-lang button{border:1px solid #b8c9d4;background:#fff;border-radius:20px;padding:5px 10px;cursor:pointer;color:#24384a}#sweksha-ai-lang button.active{background:#0b877d;color:#fff;border-color:#0b877d}",
    "#sweksha-ai-messages{padding:13px;flex:1;overflow:auto;background:#f7fafc;display:flex;flex-direction:column;gap:10px}",
    ".sweksha-ai-msg{max-width:88%;padding:10px 12px;border-radius:13px;white-space:pre-wrap;overflow-wrap:anywhere}.sweksha-ai-msg.bot{align-self:flex-start;background:#fff;border:1px solid #e0e9ef}.sweksha-ai-msg.user{align-self:flex-end;background:#dff7f2;color:#123c3a}",
    ".sweksha-ai-quick{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 10px;background:#f7fafc}.sweksha-ai-quick button{border:1px solid #b9d8d4;border-radius:18px;background:#fff;color:#14645d;padding:6px 9px;font-size:12px;cursor:pointer}",
    "#sweksha-ai-form{display:flex;gap:7px;padding:11px;border-top:1px solid #e0e9ef;background:#fff}#sweksha-ai-input{flex:1;min-width:0;border:1px solid #cbd8e1;border-radius:10px;padding:11px;font:14px Arial;outline:none}#sweksha-ai-input:focus{border-color:#15998c;box-shadow:0 0 0 2px #15998c20}",
    "#sweksha-ai-send{border:0;border-radius:10px;background:#13b9a7;color:#05201d;font-weight:800;padding:0 15px;cursor:pointer}#sweksha-ai-send:disabled{opacity:.55;cursor:wait}#sweksha-ai-foot{padding:0 12px 9px;color:#748493;background:#fff;font-size:10px}",
    "@media(max-width:480px){#sweksha-ai-launch{left:12px;bottom:12px;padding:12px 14px}#sweksha-ai-panel{left:10px;bottom:70px;width:calc(100vw - 20px);height:min(590px,calc(100dvh - 88px))}}"
  ].join("\n");
  const style = document.createElement("style");
  style.id = "sweksha-ai-chat-style";
  style.textContent = css;
  document.head.appendChild(style);
  const launch = document.createElement("button");
  launch.id = "sweksha-ai-launch";
  launch.type = "button";
  launch.setAttribute("aria-expanded", "false");
  launch.setAttribute("aria-controls", "sweksha-ai-panel");
  launch.innerHTML = "<span>✦</span> SWEKSHA AI Help";
  document.body.appendChild(launch);
  const panel = document.createElement("section");
  panel.id = "sweksha-ai-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "SWEKSHA bilingual AI assistant");
  panel.innerHTML = [
    '<header id="sweksha-ai-head"><div><strong>SWEKSHA FOUNDATION CLUB</strong><small>CVD / MPCVD Technical Assistant</small></div><button id="sweksha-ai-close" type="button">Close</button></header>',
    '<div id="sweksha-ai-lang"><span>Language / भाषा:</span><button type="button" data-lang="hi" class="active">हिन्दी</button><button type="button" data-lang="en">English</button><button type="button" data-lang="mix">Hinglish</button></div>',
    '<div id="sweksha-ai-messages" aria-live="polite"></div>',
    '<div class="sweksha-ai-quick" id="sweksha-ai-quick"><button type="button">Machine repair</button><button type="button">Installation</button><button type="button">Spare parts</button><button type="button">Technical support</button></div>',
    '<form id="sweksha-ai-form"><input id="sweksha-ai-input" maxlength="1200" autocomplete="off" placeholder="अपना सवाल लिखें / Type your question…" aria-label="Your message"><button id="sweksha-ai-send" type="submit">Send</button></form>',
    '<div id="sweksha-ai-foot">No payment is collected here. We will ask before saving your enquiry.</div>'
  ].join("");
  document.body.appendChild(panel);
  const messagesEl = panel.querySelector("#sweksha-ai-messages");
  const input = panel.querySelector("#sweksha-ai-input");
  const send = panel.querySelector("#sweksha-ai-send");
  const history = [];
  let language = "hi", greeted = false;
  function addMessage(role, text) {
    const item = document.createElement("div");
    item.className = "sweksha-ai-msg " + (role === "user" ? "user" : "bot");
    item.textContent = text;
    messagesEl.appendChild(item);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function welcome() {
    if (greeted) return;
    greeted = true;
    const greeting = language === "en"
      ? "Hello! I’m SWEKSHA’s CVD/MPCVD assistant. I can help with machine repair, installation, maintenance, spare parts and technical support. What do you need help with?"
      : language === "mix"
      ? "Namaste! Main SWEKSHA ka CVD/MPCVD assistant hoon. Machine repair, installation, maintenance, spare parts aur technical support mein help kar sakta hoon. Aapko kis cheez mein help chahiye?"
      : "नमस्ते! मैं SWEKSHA का CVD/MPCVD Assistant हूँ। Machine repair, installation, maintenance, spare parts और technical support में मदद कर सकता हूँ। आपको किस चीज़ में सहायता चाहिए?";
    addMessage("assistant", greeting);
    history.push({ role: "assistant", content: greeting });
  }
  function open() { panel.classList.add("open"); launch.setAttribute("aria-expanded", "true"); welcome(); input.focus(); }
  function close() { panel.classList.remove("open"); launch.setAttribute("aria-expanded", "false"); launch.focus(); }
  launch.addEventListener("click", open);
  panel.querySelector("#sweksha-ai-close").addEventListener("click", close);
  panel.querySelectorAll("[data-lang]").forEach(button => button.addEventListener("click", () => {
    language = button.dataset.lang;
    panel.querySelectorAll("[data-lang]").forEach(b => b.classList.toggle("active", b === button));
    if (!greeted) welcome();
    input.placeholder = language === "en" ? "Type your question…" : language === "mix" ? "Apna sawal likhein…" : "अपना सवाल लिखें…";
  }));
  panel.querySelector("#sweksha-ai-quick").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    input.value = button.textContent;
    panel.querySelector("#sweksha-ai-form").requestSubmit();
  });
  async function submitMessage(value) {
    if (!value || send.disabled) return;
    addMessage("user", value);
    history.push({ role: "user", content: value });
    input.value = "";
    send.disabled = true;
    send.textContent = "…";
    const pending = document.createElement("div");
    pending.className = "sweksha-ai-msg bot";
    pending.textContent = language === "en" ? "Thinking…" : "जवाब तैयार कर रहा हूँ…";
    messagesEl.appendChild(pending);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": PUBLIC_KEY },
        body: JSON.stringify({ messages: history.slice(-14), language, page: location.pathname })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Assistant temporarily unavailable.");
      const reply = String(payload.reply || "").trim();
      if (!reply) throw new Error("No response received.");
      pending.remove();
      addMessage("assistant", reply);
      history.push({ role: "assistant", content: reply });
    } catch (_error) {
      pending.remove();
      addMessage("assistant", language === "en"
        ? "Sorry, chat is temporarily unavailable. Please contact our team on WhatsApp: +91 78274 74249."
        : "क्षमा करें, चैट अभी उपलब्ध नहीं है। हमारी टीम से WhatsApp पर संपर्क करें: +91 78274 74249।");
      const link = document.createElement("a");
      link.href = "https://wa.me/" + PHONE; link.target = "_blank"; link.rel = "noopener";
      link.textContent = "WhatsApp SWEKSHA"; link.style.cssText = "align-self:flex-start;color:#087f73;font-weight:700;padding:2px 8px";
      messagesEl.appendChild(link);
    } finally { send.disabled = false; send.textContent = "Send"; input.focus(); }
  }
  panel.querySelector("#sweksha-ai-form").addEventListener("submit", event => {
    event.preventDefault();
    submitMessage(input.value.trim());
  });
})();
