(function () {
  'use strict';
  if (window.__swekshaMobileGrowthLoaded) return;
  window.__swekshaMobileGrowthLoaded = true;

  var canonical = document.querySelector('link[rel="canonical"]');
  var pageUrl = canonical && canonical.href ? canonical.href : window.location.href.split('#')[0];
  var pageTitle = document.title || 'SWEKSHA CVD Diamond Machine Service';
  var installPrompt = null;

  function track(name, params) {
    var detail = Object.assign({ page_path: window.location.pathname }, params || {});
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: 'sweksha_' + name }, detail));
    if (typeof window.gtag === 'function') {
      try { window.gtag('event', name, detail); } catch (_) {}
    }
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
    var payload = { title: pageTitle, text: 'SWEKSHA CVD/MPCVD machine service, repair and technical support across India.', url: pageUrl };
    if (navigator.share) {
      navigator.share(payload).then(function () {
        track('share', { method: 'native', content_type: 'webpage', item_id: window.location.pathname });
      }).catch(function (error) {
        if (error && error.name !== 'AbortError') copyLink();
      });
    } else {
      copyLink();
    }
  }
  function copyLink() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pageUrl).then(function () {
        track('share', { method: 'copy_link', content_type: 'webpage', item_id: window.location.pathname });
        toast('SWEKSHA page link copied. Share it with your factory or engineering contacts.');
      }).catch(function () { showCopyFallback(); });
    } else showCopyFallback();
  }
  function showCopyFallback() {
    var field = document.createElement('textarea');
    field.value = pageUrl;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed'; field.style.opacity = '0';
    document.body.appendChild(field); field.select();
    try { document.execCommand('copy'); toast('SWEKSHA page link copied.'); } catch (_) { toast('Copy this link: ' + pageUrl); }
    field.remove();
    track('share', { method: 'copy_link', content_type: 'webpage', item_id: window.location.pathname });
  }
  function addManifest() {
    if (!document.querySelector('link[rel="manifest"]')) {
      var link = document.createElement('link');
      link.rel = 'manifest'; link.href = '/manifest.webmanifest';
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
  function addActions() {
    if (!document.body || document.querySelector('.sx-mobile-actions')) return;
    var bar = document.createElement('nav');
    bar.className = 'sx-mobile-actions';
    bar.setAttribute('aria-label', 'SWEKSHA quick actions');
    bar.innerHTML =
      '<a class="sx-wa" href="https://wa.me/917827474249?text=Hello%20SWEKSHA%2C%20I%20need%20CVD%2FMPCVD%20machine%20service%20support." target="_blank" rel="noopener noreferrer" aria-label="Contact SWEKSHA on WhatsApp">WhatsApp</a>' +
      '<a href="tel:+917827474249" aria-label="Call SWEKSHA">Call</a>' +
      '<button type="button" class="sx-share" aria-label="Share this SWEKSHA page">Share</button>' +
      '<a href="/sweksha-service-card.html" aria-label="Open SWEKSHA QR service card">QR Card</a>' +
      '<button type="button" class="sx-install" hidden aria-label="Install SWEKSHA on this device">Install</button>';
    document.body.appendChild(bar);
    bar.querySelector('.sx-share').addEventListener('click', sharePage);
    bar.querySelector('.sx-install').addEventListener('click', function () {
      if (!installPrompt) {
        toast('On iPhone: tap Share, then “Add to Home Screen”. On Android: use your browser menu and choose Install app.');
        track('pwa_install_help', { platform: /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'ios' : 'other' });
        return;
      }
      installPrompt.prompt();
      installPrompt.userChoice.then(function (choice) {
        track('pwa_install_prompt', { outcome: choice && choice.outcome ? choice.outcome : 'unknown' });
        installPrompt = null;
        bar.querySelector('.sx-install').hidden = true;
      }).catch(function () {});
    });
    if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) bar.querySelector('.sx-install').hidden = false;
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    installPrompt = event;
    var button = document.querySelector('.sx-mobile-actions .sx-install');
    if (button) button.hidden = false;
  });
  window.addEventListener('appinstalled', function () {
    track('pwa_installed', { app_name: 'SWEKSHA' });
    toast('SWEKSHA has been added to your device.');
    var button = document.querySelector('.sx-mobile-actions .sx-install');
    if (button) button.hidden = true;
  });
  addManifest();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addActions, { once: true });
  else addActions();
})();
