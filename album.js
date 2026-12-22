(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var BASE_W = 680;
  var BASE_H = 700;
  var wrap = $('#bookWrap');
  var bookEl = $('#book');
  var pageEls = $$('.page', bookEl);
  var TOTAL = pageEls.length;
  var edgeL = $('#edgeL');
  var edgeR = $('#edgeR');
  var counter = $('#counter');
  var hint = $('#hint');
  var prevBtn = $('#prevBtn');
  var nextBtn = $('#nextBtn');
  var nextLabel = $('#nextLabel');
  var readBtn = $('#readBtn');
  var sidePrev = $('#sidePrev');
  var sideNext = $('#sideNext');

  var anchors = { contents: 2, stratix: 3, logipredict: 15, paper: 21, awarescore: 25, validator: 27, pitwall: 33, inprogress: 33, contact: 40 };
  var startKey = (location.hash || '').replace('#', '');

  var chapters = [
    { from: 0, to: 0, name: 'Front cover' },
    { from: 1, to: 2, name: 'Contents', key: 'contents' },
    { from: 3, to: 14, name: 'Chapter I · Stratix Intelligence', key: 'stratix' },
    { from: 15, to: 20, name: 'Chapter II · LogiPredict AI', key: 'logipredict' },
    { from: 21, to: 24, name: 'Chapter III · The paper', key: 'paper' },
    { from: 25, to: 26, name: 'Chapter IV · AwareScore', key: 'awarescore' },
    { from: 27, to: 32, name: 'Chapter V · Authenticity Validator', key: 'validator' },
    { from: 33, to: 39, name: 'Chapter VI · Pitwall', key: 'pitwall' },
    { from: 40, to: 40, name: 'Contact', key: 'contact' },
    { from: 41, to: 41, name: 'Back cover' }
  ];

  function chapterOf(i) {
    for (var c = 0; c < chapters.length; c++) if (i >= chapters[c].from && i <= chapters[c].to) return chapters[c];
    return chapters[0];
  }

  /* ------------------------------------------------------------------
     Fallback: if the page flip library did not load, show a plain stack
  ------------------------------------------------------------------ */
  if (!window.St || !window.St.PageFlip) {
    document.body.classList.add('no-flip');
    wrap.classList.remove('is-intro', 'is-front');
    $('.controls').hidden = true;
    return;
  }

  /* ------------------------------------------------------------------
     The book
  ------------------------------------------------------------------ */
  var flip = new window.St.PageFlip(bookEl, {
    width: BASE_W,
    height: BASE_H,
    size: 'stretch',
    minWidth: 300,
    maxWidth: 760,
    minHeight: 309,
    maxHeight: 782,
    showCover: true,
    usePortrait: true,
    autoSize: true,
    drawShadow: true,
    maxShadowOpacity: 0.5,
    flippingTime: reduceMotion ? 350 : 900,
    mobileScrollSupport: false,
    useMouseEvents: false,
    showPageCorners: false,
    disableFlipByClick: true,
    startZIndex: 2
  });

  flip.loadFromHTML(pageEls);

  var current = 0;

  /* A link such as album.html#stratix opens the album at that chapter */
  if (anchors[startKey] !== undefined) flip.turnToPage(anchors[startKey]);

  function isLandscape() { return flip.getOrientation() === 'landscape'; }

  /* Scale the fixed 680 by 700 page design to the rendered page size, and
     place the shadow, page edges and ribbon around the visible part. */
  function layout() {
    var r = flip.getBoundsRect();
    if (!r || !r.pageWidth) return;
    var k = r.pageWidth / BASE_W;
    bookEl.style.setProperty('--k', k.toFixed(4));

    var land = isLandscape();
    wrap.classList.toggle('is-portrait', !land);
    var atFront = land && current === 0;
    var atBack = land && current === TOTAL - 1;
    wrap.classList.toggle('is-front', atFront);
    wrap.classList.toggle('is-back', atBack);

    var shift = atFront ? -r.pageWidth / 2 : atBack ? r.pageWidth / 2 : 0;
    wrap.style.setProperty('--shift', shift.toFixed(1) + 'px');

    var left = r.left;
    var width = r.width;
    if (atFront) { left = r.left + r.pageWidth; width = r.pageWidth; }
    if (atBack) { width = r.pageWidth; }

    wrap.style.setProperty('--bl', left.toFixed(1) + 'px');
    wrap.style.setProperty('--bt', r.top.toFixed(1) + 'px');
    wrap.style.setProperty('--bw', width.toFixed(1) + 'px');
    wrap.style.setProperty('--bh', r.height.toFixed(1) + 'px');
    wrap.style.setProperty('--spine', (r.left + (land ? r.pageWidth : 0)).toFixed(1) + 'px');

    var max = Math.max(4, Math.min(12, r.pageWidth * 0.018));
    var doneShare = current / (TOTAL - 1);
    var lw = land && !atFront ? Math.max(2, max * doneShare) : 0;
    var rw = land && !atBack ? Math.max(2, max * (1 - doneShare)) : 0;
    if (!land) { lw = 0; rw = Math.max(2, max * (1 - doneShare)); }
    edgeL.style.setProperty('--ew', lw.toFixed(1) + 'px');
    edgeR.style.setProperty('--ew', rw.toFixed(1) + 'px');

    // Side arrows only where there is room beside the book
    var wr = wrap.getBoundingClientRect();
    var room = Math.min(wr.left + left, window.innerWidth - (wr.left + left + width));
    wrap.classList.toggle('no-side', room < 92);
  }

  function visiblePages() {
    if (!isLandscape()) return [current];
    if (current === 0 || current === TOTAL - 1) return [current];
    var left = current % 2 === 1 ? current : current - 1;
    return [left, left + 1];
  }

  function updateUI() {
    var pages = visiblePages();
    var ch = chapterOf(pages[0] === 1 ? 2 : pages[0]);
    var label;
    if (current === 0) label = 'Front cover';
    else if (current === TOTAL - 1) label = 'Back cover';
    else {
      var printed = pages.filter(function (p) { return p >= 2 && p <= TOTAL - 3; });
      label = ch.name + (printed.length ? '  ·  p. ' + printed.join(' and ') : '');
    }
    counter.textContent = label;

    prevBtn.disabled = current === 0;
    nextBtn.disabled = current >= TOTAL - 1;
    if (sidePrev) sidePrev.disabled = prevBtn.disabled;
    if (sideNext) sideNext.disabled = nextBtn.disabled;
    nextLabel.textContent = current === 0 ? 'Open the album' : current >= TOTAL - 2 ? 'Close' : 'Next';
    readBtn.disabled = current === 0 || current === TOTAL - 1;

    $$('.chapters button').forEach(function (b) {
      var target = parseInt(b.dataset.goto, 10);
      var on = chapterOf(target) === ch;
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });

    if (history.replaceState) {
      var hash = ch.key ? '#' + ch.key : ' ';
      history.replaceState(null, '', hash === ' ' ? location.pathname + location.search : hash);
    }
  }

  function onPage(i) {
    current = i;
    layout();
    updateUI();
  }

  flip.on('flip', function (e) { onPage(e.data); });
  flip.on('changeOrientation', function () { requestAnimationFrame(function () { onPage(flip.getCurrentPageIndex()); }); });
  /* One turn at a time: a press during a turn is remembered and played
     once the page has landed, instead of cutting the animation short. */
  var busy = false;
  var queued = null;
  flip.on('changeState', function (e) {
    busy = e.data !== 'read';
    if (busy) hint.style.opacity = '0';
    if (!busy && queued) {
      var run = queued;
      queued = null;
      requestAnimationFrame(run);
    }
  });

  function turn(dir) {
    var go = function () { if (dir > 0) flip.flipNext(); else flip.flipPrev(); };
    if (busy) { queued = go; return; }
    go();
  }

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { flip.update(); layout(); }, 60);
  });

  /* ------------------------------------------------------------------
     Navigation
  ------------------------------------------------------------------ */
  function goTo(target) {
    target = Math.max(0, Math.min(TOTAL - 1, target));
    if (visiblePages().indexOf(target) !== -1) return;
    if (reduceMotion) { flip.turnToPage(target); onPage(flip.getCurrentPageIndex()); return; }
    if (busy) { queued = function () { goTo(target); }; return; }
    flip.flip(target);
  }

  prevBtn.addEventListener('click', function () { turn(-1); });
  nextBtn.addEventListener('click', function () { turn(1); });
  if (sidePrev) sidePrev.addEventListener('click', function () { turn(-1); });
  if (sideNext) sideNext.addEventListener('click', function () { turn(1); });

  $$('[data-goto]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      goTo(parseInt(b.dataset.goto, 10));
    });
  });

  document.addEventListener('keydown', function (e) {
    if ($('dialog[open]')) return;
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); if (!e.repeat) turn(1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); if (!e.repeat) turn(-1); }
    if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    if (e.key === 'End') { e.preventDefault(); goTo(TOTAL - 1); }
  });

  /* ------------------------------------------------------------------
     Lightbox for mounted photos
  ------------------------------------------------------------------ */
  var lb = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCap = $('#lbCap');
  var lastFocus = null;

  function openDialog(d) {
    lastFocus = document.activeElement;
    if (typeof d.showModal === 'function') d.showModal();
    else d.setAttribute('open', '');
  }

  function closeDialog(d) {
    if (typeof d.close === 'function') d.close();
    else d.removeAttribute('open');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.photo-btn') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    var fig = btn.closest('.photo');
    var img = $('img', btn);
    lbImg.src = fig.dataset.full || img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = fig.dataset.cap || img.alt;
    openDialog(lb);
  });

  $('#lbClose').addEventListener('click', function () { closeDialog(lb); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeDialog(lb); });

  /* ------------------------------------------------------------------
     Reading view: the visible pages, unscaled, so small screens can read
  ------------------------------------------------------------------ */
  var reader = $('#reader');
  var readerBody = $('#readerBody');

  readBtn.addEventListener('click', function () {
    readerBody.textContent = '';
    visiblePages().forEach(function (i) {
      var src = pageEls[i] && $('.pg', pageEls[i]);
      if (!src) return;
      var clone = src.cloneNode(true);
      if (pageEls[i].classList.contains('endpaper')) clone.classList.add('endpaper-pg');
      $$('[id]', clone).forEach(function (n) { n.removeAttribute('id'); });
      readerBody.appendChild(clone);
    });
    $('#readerTitle').textContent = counter.textContent;
    openDialog(reader);
    reader.scrollTop = 0;
  });

  readerBody.addEventListener('click', function (e) {
    var goto = e.target.closest ? e.target.closest('[data-goto]') : null;
    if (goto) { closeDialog(reader); goTo(parseInt(goto.dataset.goto, 10)); }
  });

  $('#readerClose').addEventListener('click', function () { closeDialog(reader); });
  reader.addEventListener('click', function (e) { if (e.target === reader) closeDialog(reader); });

  /* ------------------------------------------------------------------
     Entrance: the closed album settles on the desk, then opens to the
     chapter in the address, if there is one
  ------------------------------------------------------------------ */
  onPage(flip.getCurrentPageIndex());
  requestAnimationFrame(function () {
    layout();
    setTimeout(function () { wrap.classList.remove('is-intro'); }, reduceMotion ? 0 : 120);
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

  /* Decode every photo ahead of time, a few at a time while the browser is
     idle, so no image is decoded in the middle of a page turn. */
  var pending = $$('img', bookEl);
  var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 120); };
  function decodeNext() {
    var batch = pending.splice(0, 3);
    if (!batch.length) return;
    Promise.all(batch.map(function (img) {
      img.loading = 'eager';
      return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    })).then(function () { idle(decodeNext); });
  }
  idle(decodeNext);
})();
