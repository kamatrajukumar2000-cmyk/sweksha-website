/* SWEKSHA public CVD-site analytics coverage.
 * Uses the primary custom-domain GA4 Measurement ID verified in the connected GA4 property.
 * This file is included on public pages that use the shared primary-site analytics implementation.
 * Existing tagged pages are intentionally not modified here to avoid duplicate page_view events.
 */
(function () {
  'use strict';
  var measurementId = 'G-BS07RECY42';
  if (window.__swekshaGa4Initialized) return;
  window.__swekshaGa4Initialized = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    send_page_view: true,
    anonymize_ip: true
  });

  // Load the Google Ads base tag on pages using this shared analytics file.
  // Do not send Ads conversions until the exact conversion action/label is verified.
  window.gtag('config', 'AW-18556971008');

  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
  var first = document.getElementsByTagName('script')[0];
  if (first && first.parentNode) first.parentNode.insertBefore(script, first);
  else document.head.appendChild(script);

  function trackContact(link) {
    var href = (link.getAttribute('href') || '').trim().toLowerCase();
    var eventName = '';
    if (/wa\.me\/|api\.whatsapp\.com\//.test(href)) eventName = 'whatsapp_click';
    else if (href.indexOf('tel:') === 0) eventName = 'phone_click';
    else if (href.indexOf('mailto:') === 0) eventName = 'email_click';
    if (!eventName) return;

    window.gtag('event', eventName, {
      link_url: link.href || href,
      link_text: (link.textContent || link.getAttribute('aria-label') || '').trim().slice(0, 120),
      page_path: window.location.pathname
    });
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    var link = target.closest('a[href]');
    if (link) trackContact(link);
  }, true);
})();
