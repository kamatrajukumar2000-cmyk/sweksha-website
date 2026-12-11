(function () {
  'use strict';
  if (window.__swekshaMobileGrowthLoaded) return;
  window.__swekshaMobileGrowthLoaded = true;

  var canonical = document.querySelector('link[rel="canonical"]');
  var pageUrl = canonical && canonical.href ? canonical.href : window.location.href.split('#')[0];
  var pageTitle = document.title || 'SWEKSHA CVD / MPCVD Machine Parts & Diamond Trade';
  var installPrompt = null;

  var activitySupabaseUrl = 'https://xotqafgkubodqpirfpfb.supabase.co';
  var activityPublishableKey = 'sb_publishable_BDsby1luWPSrviDTYNT83g_Y6eMqLpf';
  function activitySessionId() {
    try {
      var existing = sessionStorage.getItem('sweksha_activity_session');
      if (existing) return existing;
      var created = window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
      sessionStorage.setItem('sweksha_activity_session', created);
      return created;
    } catch (_) { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
  }
  function deviceDetails() {
    var ua = navigator.userAgent || '';
    var device = /ipad|tablet/i.test(ua) ? 'tablet' : (/mobi|iphone|ipod|android/i.test(ua) ? 'mobile' : 'desktop');
    var browser = /edg\//i.test(ua) ? 'Edge' : (/opr\//i.test(ua) ? 'Opera' : (/firefox\//i.test(ua) ? 'Firefox' : (/crios|chrome\//i.test(ua) ? 'Chrome' : (/safari\//i.test(ua) ? 'Safari' : 'Other'))));
    var os = /android/i.test(ua) ? 'Android' : (/iphone|ipad|ipod/i.test(ua) ? 'iOS' : (/windows/i.test(ua) ? 'Windows' : (/mac os/i.test(ua) ? 'macOS' : (/linux/i.test(ua) ? 'Linux' : 'Other'))));
    return { device_type: device, browser_name: browser, os_name: os };
  }
  function saveActivity(eventType, params) {
    try {
      var p = params || {}, details = deviceDetails(), current = new URL(window.location.href);
      var refHost = '';
      try { refHost = document.referrer ? new URL(document.referrer).hostname : ''; } catch (_) {}
      var row = {
        event_type: eventType,
        session_id: activitySessionId(),
        page_path: String(window.location.pathname || '/').slice(0, 300),
        source: String(p.source || p.app_name || '').slice(0, 100) || null,
        method: String(p.method || '').slice(0, 40) || null,
        outcome: String(p.outcome || '').slice(0, 40) || null,
        device_type: details.device_type,
        browser_name: details.browser_name,
        os_name: details.os_name,
        referrer_host: refHost.slice(0, 120) || null,
        campaign_source: (current.searchParams.get('utm_source') || '').slice(0, 100) || null,
        campaign_medium: (current.searchParams.get('utm_medium') || '').slice(0, 100) || null,
        campaign_name: (current.searchParams.get('utm_campaign') || '').slice(0, 120) || null
      };
      fetch(activitySupabaseUrl + '/rest/v1/site_activity_events', {
        method: 'POST',
        headers: {
          apikey: activityPublishableKey,
          Authorization: 'Bearer ' + activityPublishableKey,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(row),
        keepalive: true
      }).catch(function () {});
    } catch (_) {}
  }
  var eventTypeMap = {
    page_view: 'page_view', app_view: 'app_view',
    install_cta_click: 'app_install_cta', install_prompt_result: 'app_install_prompt',
    pwa_installed: 'app_installed', qr_scan: 'qr_scan',
    qr_card_open: 'qr_card_view', share_click: 'share_click',
    share: 'share_complete', qr_card_share: 'qr_card_share'
  };
  function track(name, params) {
    var detail = Object.assign({ page_path: window.location.pathname }, params || {});
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: 'sweksha_' + name }, detail));
    if (typeof window.gtag === 'function') {
      try { window.gtag('event', name, detail); } catch (_) {}
    }
    if (eventTypeMap[name]) saveActivity(eventTypeMap[name], detail);
  }
  function toast(message) {
    var old = document.querySelector('.sx-mobile-toast');
    if (old) old.remove();
    var node = document.createElement('div');
    node.className = 'sx-mobile-toast';
    node.setAttribute('role', 'status');
    node.textContent = message;
    document.body.appendChild(node);
    window.setTimeout(function () { node.remove(); }, 4200);
  }
  function sharePage() {
    track('share_click', { method: 'native_or_copy', source: 'website' });
    var payload = { title: pageTitle, text: 'SWEKSHA CVD/MPCVD machine parts and components, machine deals, and natural and lab-grown diamond trade enquiries.', url: pageUrl };
    if (navigator.share) {
      navigator.share(payload).then(function () {
        track('share', { method: 'native', content_type: 'webpage', item_id: window.location.pathname });
      }).catch(function (error) {
        if (error && error.name !== 'AbortError') copyLink();
      });
    } else copyLink();
  }
  function copyLink() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pageUrl).then(function () {
        track('share', { method: 'copy_link', content_type: 'webpage', item_id: window.location.pathname });
        toast('SWEKSHA page link copied. Share it with your factory or engineering contacts.');
      }).catch(showCopyFallback);
    } else showCopyFallback();
  }
  function showCopyFallback() {
    var field = document.createElement('textarea');
    field.value = pageUrl;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed'; field.style.opacity = '0';
    document.body.appendChild(field); field.select();
    try { document.execCommand('copy'); toast('SWEKSHA page link copied.'); }
    catch (_) { toast('Copy this link: ' + pageUrl); }
    field.remove();
    track('share', { method: 'copy_link', content_type: 'webpage', item_id: window.location.pathname });
  }
  async function buildSwekshaQrCardFile() {
    var qrImage = document.querySelector('.qr img');
    if (!qrImage) throw new Error('QR image is missing');
    if (!qrImage.complete || !qrImage.naturalWidth) {
      await new Promise(function(resolve,reject){ qrImage.onload=resolve; qrImage.onerror=reject; });
    }
    var canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1125;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    var bg = ctx.createLinearGradient(0, 0, 900, 1125);
    bg.addColorStop(0, '#07182b');
    bg.addColorStop(1, '#123d59');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 900, 1125);
    ctx.strokeStyle = '#35cdbb';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 852, 1077);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8be7dc';
    ctx.font = 'bold 30px Arial';
    ctx.fillText('SWEKSHA', 450, 88);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 39px Arial';
    ctx.fillText('CVD / MPCVD MACHINE PARTS', 450, 150);
    ctx.fillText('SUPPLY & DIAMOND TRADE', 450, 200);
    ctx.fillStyle = '#c5d7e8';
    ctx.font = '25px Arial';
    ctx.fillText('Parts sourcing • Machine deals • Diamond trade', 450, 255);
    ctx.fillText('India-wide B2B enquiries', 450, 292);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(250, 325, 400, 400);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrImage, 270, 345, 360, 360);
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#8be7dc';
    ctx.font = 'bold 30px Arial';
    ctx.fillText('SCAN TO VISIT SWEKSHA', 450, 780);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 31px Arial';
    ctx.fillText('Call / WhatsApp: +91 78274 74249', 450, 850);
    ctx.fillStyle = '#8be7dc';
    ctx.font = 'bold 21px Arial';
    ctx.fillText('WEBSITE LINK', 450, 890);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 29px Arial';
    ctx.fillText('https://swekshacvd.com', 450, 930);
    ctx.font = '21px Arial';
    ctx.fillText('CVD / MPCVD Components | Natural & Lab-Grown Diamonds', 450, 985);
    ctx.fillText('Surat, Gujarat • India-wide enquiries', 450, 1025);
    var cardBlob = await new Promise(function(resolve,reject){
      canvas.toBlob(function(blob){ if(blob) resolve(blob); else reject(new Error('Image export failed')); }, 'image/jpeg', 0.84);
    });
    return new File([cardBlob], 'SWEKSHA-CVD-Service-QR-Card.jpg', {type:'image/jpeg'});
  }
  window.swekshaToggleShareOptions = function () {
    var menu = document.getElementById('sweksha-share-options');
    var trigger = document.querySelector('.share-main');
    if (!menu || !trigger) return;
    var opening = menu.hidden;
    menu.hidden = !opening;
    trigger.setAttribute('aria-expanded', String(opening));
  };
  window.swekshaCopyWebsiteLink = function () {
    var websiteUrl = 'https://swekshacvd.com/';
    function copied() {
      track('share', {method:'copy_website_url',content_type:'website',item_id:'/'});
      toast('Website link copied: ' + websiteUrl);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(websiteUrl).then(copied).catch(function(){ toast('Copy this link: ' + websiteUrl); });
    } else {
      var field=document.createElement('textarea');
      field.value=websiteUrl; field.setAttribute('readonly','');
      field.style.position='fixed'; field.style.opacity='0';
      document.body.appendChild(field); field.select();
      try { document.execCommand('copy'); copied(); } catch (_) { toast('Copy this link: ' + websiteUrl); }
      field.remove();
    }
  };
  function copyWebsiteUrlForSharing() {
    var url = 'https://swekshacvd.com/';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(url).catch(function(){ return false; });
    }
    try {
      var field=document.createElement('textarea'); field.value=url;
      field.setAttribute('readonly',''); field.style.position='fixed'; field.style.opacity='0';
      document.body.appendChild(field); field.select(); var ok=document.execCommand('copy'); field.remove();
      return Promise.resolve(ok);
    } catch (_) { return Promise.resolve(false); }
  }
  window.swekshaShareForWhatsAppChat = async function () {
    try {
      var file = await buildSwekshaQrCardFile();
      var text = 'SWEKSHA CVD / MPCVD Machine Parts & Diamond Trade\\nWebsite: https://swekshacvd.com/';
      if (navigator.share && (!navigator.canShare || navigator.canShare({files:[file]}))) {
        await navigator.share({files:[file], title:'SWEKSHA Parts & Trade', text:text});
        track('qr_card_share', {method:'whatsapp_chat_native_share',outcome:'shared'});
        return;
      }
      var objectUrl=URL.createObjectURL(file);
      var link=document.createElement('a'); link.href=objectUrl; link.download=file.name;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(function(){URL.revokeObjectURL(objectUrl);},5000);
      window.open('https://wa.me/?text='+encodeURIComponent(text), '_blank', 'noopener');
      toast('QR इमेज सेव हो गई है। WhatsApp चैट में इमेज अटैच करें; वेबसाइट लिंक मैसेज में क्लिकेबल रहेगा।');
      track('qr_card_share', {method:'whatsapp_chat_fallback',outcome:'downloaded'});
    } catch (error) {
      if (error && error.name==='AbortError') return;
      toast('WhatsApp शेयर नहीं हो पाया। दोबारा कोशिश करें।');
    }
  };
  window.swekshaPrepareWhatsAppStatus = async function () {
    try {
      var file=await buildSwekshaQrCardFile();
      var objectUrl=URL.createObjectURL(file);
      var link=document.createElement('a'); link.href=objectUrl; link.download=file.name;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(function(){URL.revokeObjectURL(objectUrl);},5000);
      var copied=await copyWebsiteUrlForSharing();
      toast(copied === false ? 'QR इमेज सेव है। Status में Link sticker जोड़कर https://swekshacvd.com पेस्ट करें।' : 'QR इमेज सेव और वेबसाइट लिंक कॉपी। Status में Link sticker चुनें और लिंक पेस्ट करें।');
      track('qr_card_share', {method:'whatsapp_status_link_sticker',outcome:'image_downloaded'});
    } catch (_) {
      toast('Status QR इमेज तैयार नहीं हुई। पेज रिफ्रेश करके कोशिश करें।');
    }
  };
  window.swekshaShareQrCard = async function () {
    track('share_click', {method:'branded_qr_image',source:'qr_service_card'});
    try {
      var cardFile = await buildSwekshaQrCardFile();
      var shareData = {files:[cardFile],title:'SWEKSHA CVD / MPCVD Service',text:'SWEKSHA CVD / MPCVD Diamond Machine Service & Consulting - https://swekshacvd.com/'};
      if (navigator.share && (!navigator.canShare || navigator.canShare({files:[cardFile]}))) {
        await navigator.share(shareData);
        track('qr_card_share', {method:'branded_jpeg_file',outcome:'shared'});
        return;
      }
      var downloadUrl=URL.createObjectURL(cardFile);
      var link=document.createElement('a');
      link.href=downloadUrl; link.download=cardFile.name;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(function(){URL.revokeObjectURL(downloadUrl);},5000);
      track('qr_card_share', {method:'branded_jpeg_download',outcome:'downloaded'});
      toast('हल्की QR इमेज सेव हो गई। अब इसे WhatsApp Status में लगाएँ।');
    } catch (error) {
      if (error && error.name==='AbortError') return;
      track('qr_card_share', {method:'branded_qr_image_error',outcome:'fallback'});
      toast('फोन में शेयर सुविधा उपलब्ध नहीं हुई। नीचे Visit Website खोलें या QR पेज को रिफ्रेश करें।');
    }
  };
  window.swekshaDownloadQrImage = async function () {
    try {
      var cardFile=await buildSwekshaQrCardFile();
      var objectUrl=URL.createObjectURL(cardFile);
      var link=document.createElement('a');
      link.href=objectUrl; link.download=cardFile.name;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(function(){URL.revokeObjectURL(objectUrl);},5000);
      toast('हल्की SWEKSHA QR इमेज सेव हो गई।');
    } catch (_) { toast('QR इमेज तैयार नहीं हो सकी। पेज रिफ्रेश करके दोबारा कोशिश करें।'); }
  };
  function addManifest() {
    if (!document.querySelector('link[rel="manifest"]')) {
      var link = document.createElement('link'); link.rel = 'manifest'; link.href = '/manifest.webmanifest';
      document.head.appendChild(link);
    }
    if (!document.querySelector('meta[name="theme-color"]')) {
      var theme = document.createElement('meta'); theme.name = 'theme-color'; theme.content = '#07111f';
      document.head.appendChild(theme);
    }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/service-worker.js').then(function () {
          track('pwa_service_worker_registered', { app_name: 'SWEKSHA' });
        }).catch(function () {});
      }, { once: true });
    }
  }
  function makeButton(tag, id, label, title, symbol, href) {
    var el = document.createElement(tag);
    el.id = id;
    el.className = 'sweksha-quick-action sx-growth-quick-action';
    el.setAttribute('aria-label', label);
    el.setAttribute('title', title);
    if (tag === 'a') el.href = href;
    else el.type = 'button';
    el.textContent = symbol;
    return el;
  }
  function addActions() {
    var homePath = (window.location.pathname || '/').replace(/\\/+$/, '') || '/';
    if (homePath === '/' || homePath.toLowerCase() === '/index.html') return;
    if (!document.body || document.getElementById('sweksha-share-link')) return;
    var install = makeButton('button', 'sweksha-install-quick-link', 'Install SWEKSHA App', 'Install SWEKSHA App', 'S');
    install.classList.add('sx-install-quick-action');
    install.addEventListener('click', function () { window.swekshaInstallApp(); });
    var share = makeButton('button', 'sweksha-share-link', 'Share this SWEKSHA page', 'Share', '↗');
    share.addEventListener('click', sharePage);
    var qr = makeButton('a', 'sweksha-qr-link', 'Open SWEKSHA QR service card', 'QR Service Card', '▦', '/sweksha-service-card.html');
    qr.addEventListener('click', function () {
      track('qr_card_open', { destination: '/sweksha-service-card.html' });
    });

    var videoCall = document.getElementById('sweksha-video-call-link');
    if (videoCall) {
      // Keep the existing WhatsApp, voice-call, Instagram and video-call controls untouched.
      // The new Share and QR circles sit directly above the existing video-call circle.
      document.body.appendChild(install);
      document.body.appendChild(share);
      document.body.appendChild(qr);
      install.classList.add('sx-home-quick-action');
      share.classList.add('sx-home-quick-action');
      qr.classList.add('sx-home-quick-action');
    } else {
      var stack = document.createElement('nav');
      stack.className = 'sx-page-quick-actions';
      stack.setAttribute('aria-label', 'SWEKSHA share tools');
      stack.appendChild(install);
      stack.appendChild(share);
      stack.appendChild(qr);
      document.body.appendChild(stack);
    }
  }

  window.swekshaInstallApp = async function () {
    track('install_cta_click', { app_name: 'SWEKSHA' });
    var note = document.getElementById('sweksha-install-note');
    if (installPrompt) {
      installPrompt.prompt();
      var choice = await installPrompt.userChoice;
      track('install_prompt_result', { app_name: 'SWEKSHA', outcome: choice && choice.outcome ? choice.outcome : 'unknown' });
      installPrompt = null;
      if (note) note.textContent = choice && choice.outcome === 'accepted' ? 'SWEKSHA app installation accepted. Find it on your home screen.' : 'Installation was not completed. You can try again from your browser menu.';
      return;
    }
    var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (note) note.textContent = isIOS ? 'On iPhone/iPad: open this page in Safari, tap the Share icon, then choose “Add to Home Screen”.' : 'If Install is not offered, open swekshacvd.com in Chrome or your browser menu and choose “Install app” or “Add to Home Screen”.';
    toast(isIOS ? 'Safari: Share → Add to Home Screen.' : 'Open the browser menu and choose Install app / Add to Home Screen.');
  };
  document.addEventListener('click', function (event) {
    var target = event.target && event.target.closest ? event.target.closest('a,button,[role="button"]') : null;
    if (!target) return;
    var href = (target.getAttribute('href') || '').toLowerCase();
    var label = [target.id, target.className, target.getAttribute('aria-label'), target.getAttribute('title'), target.textContent].join(' ').toLowerCase();
    var category = '';
    var explicitCategory = target.getAttribute('data-sweksha-contact') || '';
    if (/^(whatsapp|call|instagram|video|contact)$/.test(explicitCategory)) category = explicitCategory;
    else if (/whatsapp|wa\\.me/.test(href + ' ' + label)) category = 'whatsapp';
    else if (/^tel:/.test(href) || /(^|[\s_-])call([\s_-]|$)/.test(label)) category = 'call';
    else if (/instagram\.com/.test(href) || /instagram/.test(label)) category = 'instagram';
    else if (/video-call|video call|videocall|zoom\.us|meet\.google/.test(href + ' ' + label)) category = 'video';
    else if (/contact/.test(label) || /^#(contact|request)$/.test(href) || /mailto:/.test(href)) category = 'contact';
    if (category) track('share_click', { method: 'contact_button_' + category, source: 'website_quick_action' });
  }, true);
  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('#sweksha-install-app') : null;
    if (button) window.swekshaInstallApp();
  });
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault(); installPrompt = event;
  });
  window.addEventListener('appinstalled', function () {
    track('pwa_installed', { app_name: 'SWEKSHA' });
    toast('SWEKSHA has been added to your device.');
  });
  addManifest();
  track('page_view', { source: 'website' });
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) {
    track('app_view', { source: 'installed_app' });
  }
  if (window.location.pathname === '/sweksha-service-card.html') {
    track('qr_card_open', { source: 'service-card-page' });
  }
  if (window.location.pathname === '/qr/' || window.location.pathname === '/qr/index.html') {
    var qrParams = new URLSearchParams(window.location.search);
    track('qr_scan', { source: qrParams.get('source') || 'unknown' });
    window.setTimeout(function () { window.location.replace('/'); }, 350);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addActions, { once: true });
  else addActions();
})();
