(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ------------------------------------------------------------------
     Navigation: mobile menu + current section indicator
  ------------------------------------------------------------------ */
  var toggle = $('#menuToggle');
  var menu = $('#mobileMenu');

  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 961px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ------------------------------------------------------------------
     Eased scrolling for every in page link (nav, menu, buttons, footer)
  ------------------------------------------------------------------ */
  var scrollRaf = 0;

  function stopScroll() {
    if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = 0; }
  }

  function smoothScrollTo(targetY) {
    stopScroll();
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var startY = window.scrollY;
    var endY = clamp(targetY, 0, Math.max(0, max));
    var dist = endY - startY;
    if (Math.abs(dist) < 2) return;
    var dur = clamp(Math.abs(dist) * 0.45, 600, 1400);
    var t0 = performance.now();
    (function step(now) {
      var p = clamp((now - t0) / dur, 0, 1);
      var eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, startY + dist * eased);
      scrollRaf = p < 1 ? requestAnimationFrame(step) : 0;
    })(t0);
  }

  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (type) {
    window.addEventListener(type, stopScroll, { passive: true });
  });

  $$('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var id = link.getAttribute('href').slice(1);
      var target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      if (menu && menu.classList.contains('is-open')) setMenu(false);
      var y = id === 'home' ? 0 : target.getBoundingClientRect().top + window.scrollY - 88;
      smoothScrollTo(y);
      if (history.replaceState) history.replaceState(null, '', '#' + id);
      if (id === 'main') { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
    });
  });

  var navLinks = $$('.nav-links a');
  if (hasIO && navLinks.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* ------------------------------------------------------------------
     Scroll reveals (once) + count up
  ------------------------------------------------------------------ */
  /* Split section headings into words that rise in sequence when revealed */
  $$('.split').forEach(function (el) {
    var wi = 0;
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.textContent = '';
    nodes.forEach(function (node) {
      if (node.nodeType === 1 && node.tagName === 'BR') { el.appendChild(document.createElement('br')); return; }
      var text = node.textContent || '';
      text.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span');
        w.className = 'w';
        var inner = document.createElement('span');
        inner.textContent = part;
        inner.style.setProperty('--wi', wi++);
        w.appendChild(inner);
        el.appendChild(w);
      });
    });
  });
  if (reduceMotion || !hasIO) document.documentElement.classList.add('no-split');

  function countUp(el) {
    var target = parseFloat(el.dataset.count);
    var decimals = parseInt(el.dataset.decimals || '0', 10);
    var group = 'group' in el.dataset;
    var start = decimals ? 0 : group ? Math.round(target * 0.7) : Math.max(0, target - 40);
    var t0 = performance.now();
    var dur = 1400;
    (function step(now) {
      var p = clamp((now - t0) / dur, 0, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      var v = start + (target - start) * eased;
      el.textContent = group ? Math.round(v).toLocaleString('en-US') : v.toFixed(decimals);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  var reveals = $$('.reveal');
  if (hasIO) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        if (!reduceMotion) $$('[data-count]', entry.target).forEach(countUp);
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ------------------------------------------------------------------
     Tagline: split into words
  ------------------------------------------------------------------ */
  var tagline = $('#tagline');
  var words = [];
  if (tagline) {
    var parts = tagline.textContent.trim().split(/\s+/);
    tagline.textContent = '';
    parts.forEach(function (w, i) {
      var span = document.createElement('span');
      span.className = 'word' + (reduceMotion ? ' on' : '');
      span.textContent = w;
      tagline.appendChild(span);
      if (i < parts.length - 1) tagline.appendChild(document.createTextNode(' '));
      words.push(span);
    });
  }

  /* ------------------------------------------------------------------
     One scroll handler, throttled through requestAnimationFrame
  ------------------------------------------------------------------ */
  var progress = $('#progress');
  var shots = $$('.project-visual').map(function (stage) {
    return { stage: stage, frame: $('.browser', stage) };
  }).filter(function (s) { return s.frame; });
  var timeline = $('#timeline');
  var ticking = false;

  var nav = $('#nav');

  function onFrame() {
    ticking = false;
    if (nav) nav.classList.toggle('is-stuck', window.scrollY > 24);
    var vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';

    if (!reduceMotion && words.length) {
      var box = tagline.getBoundingClientRect();
      if (box.top < vh && box.bottom > 0) {
        var trigger = vh * 0.72;
        words.forEach(function (w) { w.classList.toggle('on', w.getBoundingClientRect().top < trigger); });
      } else if (box.bottom <= 0) {
        words.forEach(function (w) { w.classList.add('on'); });
      }
    }

    if (!reduceMotion) {
      shots.forEach(function (s) {
        var r = s.stage.getBoundingClientRect();
        if (r.top >= vh || r.bottom <= 0) return;
        var t = clamp((r.top - vh * 0.3) / (vh * 0.7), 0, 1);
        s.frame.style.setProperty('--tilt', t.toFixed(3));
        s.frame.style.setProperty('--scrollshot', clamp((vh * 0.35 - r.top) / (vh * 0.9), 0, 1).toFixed(3));
      });
    }

    if (timeline) {
      var tr = timeline.getBoundingClientRect();
      var fill = reduceMotion ? 1 : clamp((vh * 0.65 - tr.top) / tr.height, 0, 1);
      timeline.style.setProperty('--fill', fill.toFixed(3));
    }
  }

  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(onFrame); }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);
  requestTick();

  /* ------------------------------------------------------------------
     Magnetic buttons: they lean a little toward the pointer
  ------------------------------------------------------------------ */
  if (!reduceMotion && finePointer) {
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - (r.left + r.width / 2);
        var y = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + (x * 0.22).toFixed(1) + 'px,' + (y * 0.3).toFixed(1) + 'px)';
        el.classList.add('is-pulled');
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
        el.classList.remove('is-pulled');
      });
    });
  }

  /* ------------------------------------------------------------------
     3D pointer tilt with glare
  ------------------------------------------------------------------ */
  if (!reduceMotion && finePointer) {
    $$('.tilt').forEach(function (el) {
      var max = parseFloat(el.dataset.tilt || '8');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-y * max).toFixed(2) + 'deg');
        el.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--px', (x * 2).toFixed(3));
        el.style.setProperty('--py', (y * 2).toFixed(3));
        el.classList.add('is-tilting');
      });
      el.addEventListener('pointerleave', function () {
        ['--rx', '--ry', '--px', '--py'].forEach(function (p) { el.style.removeProperty(p); });
        el.classList.remove('is-tilting');
      });
    });
  }

})();
