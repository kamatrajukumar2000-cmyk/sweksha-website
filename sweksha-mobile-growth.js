(function () {
  'use strict';
  if (window.__swekshaMobileGrowthLoaded) return;
  window.__swekshaMobileGrowthLoaded = true;

  var canonical = document.querySelector('link[rel="canonical"]');
  var pageUrl = canonical && canonical.href ? canonical.href : window.location.href.split('#')[0];
  var pageTitle = document.title || 'SWEKSHA CVD Diamond Machine Service';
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
    var payload = { title: pageTitle, text: 'SWEKSHA CVD/MPCVD machine service, repair and technical support across India.', url: pageUrl };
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
  window.swekshaShareQrCard = async function () {
    track('share_click', { method: 'qr_image', source: 'qr_service_card' });
    var qrImage = document.querySelector('.qr img');
    var cardUrl = 'https://swekshacvd.com/sweksha-service-card.html';
    var qrUrl = qrImage && qrImage.src ? qrImage.src : 'https://api.qrserver.com/v1/create-qr-code/?size=640x640&data=' + encodeURIComponent('https://swekshacvd.com/qr/?source=shared-qr');
    var caption = 'SWEKSHA CVD / MPCVD Diamond Machine Service & Consulting\\nMachine servicing • Troubleshooting • Plant setup • Technical support across India\\nScan this QR code to open the SWEKSHA website';
    // Share the actual QR image as a PNG file. Do not pass the card URL as the
    // Web Share URL: that causes WhatsApp Status to display a link preview.
    if (navigator.share && navigator.canShare && window.File) {
      try {
        var response = await fetch(qrUrl, { mode: 'cors', cache: 'force-cache' });
        if (!response.ok) throw new Error('QR image could not be loaded');
        var blob = await response.blob();
        if (!blob.type || blob.type.indexOf('image/') !== 0) throw new Error('QR response was not an image');
        var pngFile = new File([blob], 'SWEKSHA-Website-QR.png', { type: blob.type === 'image/png' ? blob.type : 'image/png' });
        var shareData = { files: [pngFile], title: 'SWEKSHA Website QR Code', text: caption };
        if (navigator.canShare({ files: [pngFile] })) {
          await navigator.share(shareData);
          track('qr_card_share', { method: 'native_image_file', outcome: 'shared' });
          return;
        }
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        // Continue to a reliable save/share fallback if image-file sharing is unavailable.
      }
    }
    // On browsers without image-file sharing, open the QR card itself. The
    // user can save the visible QR image and attach it to WhatsApp Status.
    track('qr_card_share', { method: 'open_qr_card_fallback', destination: cardUrl });
    toast('Your QR image is ready. Save the QR picture, then attach it to WhatsApp Status.');
    window.location.href = cardUrl + '#qr';
  };
  window.swekshaDownloadQrImage = async function () {
    var qrImage = document.querySelector('.qr img');
    if (!qrImage) return;
    try {
      var response = await fetch(qrImage.src, { mode: 'cors' });
      if (!response.ok) throw new Error('Download unavailable');
      var blob = await response.blob();
      var objectUrl = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = objectUrl;
      link.download = 'SWEKSHA-Website-QR.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 1500);
      toast('SWEKSHA QR image saved. You can add this picture to WhatsApp Status.');
    } catch (_) {
      window.open(qrImage.src, '_blank', 'noopener');
      toast('Open the QR image, then save it to your phone.');
    }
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
