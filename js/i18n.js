// Site language. The HTML is Russian; Kazakh and English live next to it in
// data-kk / data-en (text) and data-kk-<attr> / data-en-<attr> (attributes,
// e.g. data-en-aria-label).
// Choice order: the RU/KZ/EN switch (?lang=), the saved choice, device language.
// Loaded synchronously in <head> so the page never flashes the wrong language.
(function () {
  var html = document.documentElement;
  var LANGS = ['ru', 'kk', 'en'];
  var lang = new URLSearchParams(location.search).get('lang');

  if (LANGS.indexOf(lang) !== -1) {
    try { localStorage.setItem('lang', lang); } catch (e) {}
  } else {
    try { lang = localStorage.getItem('lang'); } catch (e) {}
  }
  if (LANGS.indexOf(lang) === -1) {
    // Kazakh devices get Kazakh, other Russian-speaking regions Russian;
    // search bots render in en-US but should keep indexing the Russian page.
    var device = navigator.language || '';
    if (/bot|crawl|spider/i.test(navigator.userAgent)) lang = 'ru';
    else if (/^kk\b/i.test(device)) lang = 'kk';
    else if (/^(ru|be|ky|uz|tg)\b/i.test(device)) lang = 'ru';
    else lang = 'en';
  }

  html.lang = lang;
  if (lang !== 'ru') html.style.visibility = 'hidden';

  // 'interactive' fires when parsing ends, before deferred scripts run —
  // so script.js works with the already translated text.
  document.addEventListener('readystatechange', function () {
    try {
      if (lang !== 'ru') {
        var attr = 'data-' + lang;
        var prefix = attr + '-';
        document.querySelectorAll('*').forEach(function (el) {
          Array.from(el.attributes).forEach(function (a) {
            if (a.name === attr) el.textContent = a.value;
            else if (a.name.indexOf(prefix) === 0) el.setAttribute(a.name.slice(prefix.length), a.value);
          });
        });
      }
      document.querySelectorAll('.lang-switch [hreflang="' + lang + '"]').forEach(function (a) {
        a.setAttribute('aria-current', 'true');
      });
    } finally {
      html.style.visibility = '';
    }
  }, { once: true });
})();
