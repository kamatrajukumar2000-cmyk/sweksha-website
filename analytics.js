/* SWEKSHA unified GA4 loader.
 * Uses the existing SWEKSHA Website GA4 stream. It avoids configuring the same
 * Measurement ID twice when a page already has the direct gtag snippet.
 * Contact events record only the action type and page path, never contact details.
 */
(function (window, document) {
  'use strict';

  var measurementId = 'G-BS07RECY42';
  var layer = window.dataLayer = window.dataLayer || [];
  var existingConfig = layer.some(function (entry) {
    return entry && entry[0] === 'config' && entry[1] === measurementId;
  });

  window.gtag = window.gtag || function () {
    layer.push(arguments);
  };

  if (!existingConfig) {
    window.gtag('js', new Date());
    window.gtag('config', measurementId);
  }

  var tagSelector = 'script[src*="gtag/js?id=' + measurementId + '"]';
  if (!document.querySelector(tagSelector)) {
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(tag);
  }

  if (window.__SWEKSHA_CONTACT_TRACKING_BOUND__) return;
  window.__SWEKSHA_CONTACT_TRACKING_BOUND__ = true;

  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest
      ? event.target.closest('a[href]')
      : null;
    if (!link || typeof window.gtag !== 'function') return;

    var href = (link.getAttribute('href') || '').trim().toLowerCase();
    var contactType = '';
    if (href.indexOf('wa.me/') !== -1 || href.indexOf('api.whatsapp.com/') !== -1 ||
        href.indexOf('whatsapp://') === 0) {
      contactType = 'whatsapp';
    } else if (href.indexOf('tel:') === 0) {
      contactType = 'phone';
    } else if (href.indexOf('mailto:') === 0) {
      contactType = 'email';
    }

    if (!contactType) return;
    window.gtag('event', 'contact_link_click', {
      contact_type: contactType,
      page_path: window.location.pathname
    });
  });
})(window, document);
