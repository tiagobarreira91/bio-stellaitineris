/* Stella Itineris — bio.js — motor compartilhado
   Requer window.SITE_CONFIG definido antes deste script. */
(function () {
  'use strict';

  var C = window.SITE_CONFIG;
  if (!C) { console.error('[Stella Itineris bio] SITE_CONFIG ausente'); return; }

  /* ── ANO ──────────────────────────────────────────────── */
  var yr = document.getElementById('js-year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ── CACHE localStorage (genérico por chave) ──────────── */
  function cacheGet(key) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (Date.now() - obj.ts > C.cacheTTL) return null;
      return obj.data;
    } catch (e) { return null; }
  }

  function cacheSet(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify({ data: data, ts: Date.now() }));
    } catch (e) {}
  }

  /* ── HELPERS ──────────────────────────────────────────── */
  function stripHtml(html) {
    var d = document.createElement('div');
    d.innerHTML = html || '';
    return d.textContent || d.innerText || '';
  }

  function formatDate(iso) {
    try {
      var locale = C.lang === 'es' ? 'es-ES' : 'pt-PT';
      return new Date(iso).toLocaleDateString(locale, {
        day: 'numeric', month: 'long', year: 'numeric'
      });
    } catch (e) { return ''; }
  }

  function getFeaturedImg(post) {
    try {
      var media = post._embedded && post._embedded['wp:featuredmedia'];
      if (!media || !media[0]) return null;
      var sizes = media[0].media_details && media[0].media_details.sizes;
      if (sizes) {
        return (sizes.medium_large && sizes.medium_large.source_url)
            || (sizes.large        && sizes.large.source_url)
            || (sizes.medium       && sizes.medium.source_url)
            || media[0].source_url || null;
      }
      return media[0].source_url || null;
    } catch (e) { return null; }
  }

  var SKIP_CATS = ['sem categoria', 'sin categoría', 'uncategorized'];

  function getCategory(post) {
    try {
      var terms = post._embedded && post._embedded['wp:term'];
      if (!terms) return '';
      var cats = [].concat.apply([], terms).filter(function (t) {
        return t.taxonomy === 'category'
            && SKIP_CATS.indexOf(t.name.toLowerCase()) === -1;
      });
      return cats[0] ? cats[0].name : '';
    } catch (e) { return ''; }
  }

  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escAttr(s) {
    return String(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ── FETCH COM TIMEOUT ────────────────────────────────── */
  function fetchTimeout(url, ms) {
    return new Promise(function (resolve, reject) {
      var done  = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; reject(new Error('timeout')); }
      }, ms);

      fetch(url)
        .then(function (res) {
          clearTimeout(timer);
          if (done) return;
          done = true;
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(resolve)
        .catch(function (err) {
          clearTimeout(timer);
          if (!done) { done = true; reject(err); }
        });
    });
  }

  /* ── RENDER EDIÇÃO ────────────────────────────────────── */
  function renderEdition(post) {
    var el = document.getElementById('js-edition');
    if (!el) return;

    var imgUrl = getFeaturedImg(post);
    var title  = stripHtml(post.title && post.title.rendered);
    var link   = post.link || 'https://stellaitineris.com';
    var S      = C.strings;

    var coverHtml = imgUrl
      ? '<img src="' + imgUrl + '" alt="' + escAttr(title) + '" loading="lazy" decoding="async">'
      : '<div class="edition-cover-placeholder"><span>Stella Itineris</span></div>';

    el.innerHTML =
      '<a href="' + link + '" class="edition-card" target="_blank" rel="noopener"'
        + ' aria-label="' + escAttr(S.editionCta + ': ' + title) + '"'
        + ' data-bio-cta="edition_click" data-bio-title="' + escAttr(title) + '">'
        + '<div class="edition-cover">' + coverHtml + '</div>'
        + '<div class="edition-body">'
          + '<span class="edition-label">' + escHtml(S.editionLabel) + '</span>'
          + '<h2 class="edition-title">' + escHtml(title) + '</h2>'
          + '<span class="edition-cta">' + escHtml(S.editionCta)
            + ' <span class="edition-cta-arrow" aria-hidden="true">&rarr;</span></span>'
        + '</div>'
      + '</a>';
  }

  function renderEditionError() {
    var el = document.getElementById('js-edition');
    if (el) el.innerHTML = '';
  }

  /* ── RENDER FEED ──────────────────────────────────────── */
  function renderFeed(posts) {
    var el = document.getElementById('js-feed');
    if (!posts || !posts.length) { el.innerHTML = ''; return; }
    var S = C.strings;

    el.innerHTML = posts.map(function (post) {
      var imgUrl = getFeaturedImg(post);
      var cat    = getCategory(post);
      var title  = stripHtml(post.title && post.title.rendered);
      var date   = formatDate(post.date);
      var link   = post.link || 'https://stellaitineris.com';

      var thumbHtml = imgUrl
        ? '<img src="' + imgUrl + '" alt="" loading="lazy" decoding="async">'
        : '<div class="thumb-placeholder" aria-hidden="true"></div>';

      return '<li class="feed-item">'
        + '<a href="' + link + '" class="feed-link" target="_blank" rel="noopener"'
          + ' aria-label="' + escAttr(S.readCta + ': ' + title) + '"'
          + ' data-bio-cta="article_click" data-bio-title="' + escAttr(title) + '" data-bio-category="' + escAttr(cat) + '">'
          + '<div class="feed-thumb">' + thumbHtml + '</div>'
          + '<div class="feed-text">'
            + (cat  ? '<span class="feed-cat">' + escHtml(cat) + '</span>' : '')
            + '<h3 class="feed-title">' + escHtml(title) + '</h3>'
            + (date ? '<time class="feed-date" datetime="' + post.date + '">'
                + escHtml(date) + '</time>' : '')
          + '</div>'
        + '</a>'
      + '</li>';
    }).join('');
  }

  function renderFeedError() {
    var S = C.strings;
    var el = document.getElementById('js-feed');
    if (el) el.innerHTML =
      '<li><div class="error-box">'
        + escHtml(S.errorMsg) + '<br>'
        + '<a href="https://stellaitineris.com" target="_blank" rel="noopener">'
          + escHtml(S.errorLink) + ' &rarr;'
        + '</a>'
      + '</div></li>';
  }

  /* ── LOAD EDIÇÃO (post type ediciones) ────────────────── */
  function loadEdition() {
    var cached = cacheGet(C.editionCacheKey);
    if (cached) { renderEdition(cached); return; }

    var url = C.editionsApi
      + '?per_page=1&_embed=1&orderby=date&order=desc'
      + (C.langParam ? '&lang=' + encodeURIComponent(C.langParam) : '');

    fetchTimeout(url, C.timeout)
      .then(function (items) {
        if (!Array.isArray(items) || !items.length) { renderEditionError(); return; }
        cacheSet(C.editionCacheKey, items[0]);
        renderEdition(items[0]);
      })
      .catch(function (err) {
        console.warn('[Stella Itineris bio] Erro na API de edições:', err.message);
        renderEditionError();
      });
  }

  /* ── LOAD POSTS (feed) ────────────────────────────────── */
  function loadPosts() {
    var cached = cacheGet(C.cacheKey);
    if (cached) { renderFeed(cached); return; }

    var url = C.api
      + '?per_page=' + C.feedLimit
      + '&_embed=1&orderby=date&order=desc'
      + (C.langParam ? '&lang=' + encodeURIComponent(C.langParam) : '');

    fetchTimeout(url, C.timeout)
      .then(function (posts) {
        if (!Array.isArray(posts) || !posts.length) { renderFeedError(); return; }
        cacheSet(C.cacheKey, posts);
        renderFeed(posts);
      })
      .catch(function (err) {
        console.warn('[Stella Itineris bio] Erro na API de posts:', err.message);
        renderFeedError();
      });
  }

  /* ── INIT ─────────────────────────────────────────────── */
  loadEdition();
  loadPosts();

}());
