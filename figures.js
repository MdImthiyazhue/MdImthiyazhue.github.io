/* ==========================================================================
   Drawn figures. Each is real 3D geometry projected onto a 2D canvas:
     [data-figure="rings"]  AwareScore: three planes of assessment, one core
     [data-figure="bloch"]  quantum computing: a state on the Bloch sphere
     #tagSphere             toolkit: labels on a dotted globe
   Everything pauses off screen and holds a still frame for reduced motion.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var TAU = Math.PI * 2;

  function rotX(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; }
  function rotY(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; }
  function rotZ(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; }

  /* Sizes the canvas to its box, then runs draw(ctx, w, h, t) while visible */
  function stage(canvas, draw) {
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, t = 0, last = 0, raf = 0, visible = false;
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    }
    function paint() { if (w) { ctx.clearRect(0, 0, w, h); draw(ctx, w, h, t); } }
    function loop(now) {
      raf = 0;
      if (!visible || document.hidden) { last = 0; return; }
      t += last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      paint();
      raf = requestAnimationFrame(loop);
    }
    function wake() { if (visible && !raf && !reduceMotion) raf = requestAnimationFrame(loop); }
    size();
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas);
    document.addEventListener('visibilitychange', wake);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wake(); }).observe(canvas);
    }
  }

  /* A closed 3D polyline, stroked in a few depth bands so the far side recedes */
  function strokeDepth(ctx, pts, rgb, near, far, width, close) {
    var n = pts.length, end = close ? n : n - 1, BANDS = 6, i, b;
    var paths = [];
    for (b = 0; b < BANDS; b++) paths.push([]);
    for (i = 0; i < end; i++) {
      var p = pts[i], q = pts[(i + 1) % n];
      var d = Math.min(BANDS - 1, Math.max(0, Math.floor(((p[2] + q[2]) / 2 + 1) / 2 * BANDS)));
      paths[d].push(p, q);
    }
    ctx.lineCap = 'round';
    for (b = 0; b < BANDS; b++) {
      if (!paths[b].length) continue;
      ctx.beginPath();
      for (i = 0; i < paths[b].length; i += 2) { ctx.moveTo(paths[b][i][0], paths[b][i][1]); ctx.lineTo(paths[b][i + 1][0], paths[b][i + 1][1]); }
      var k = b / (BANDS - 1);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (far + (near - far) * k).toFixed(3) + ')';
      ctx.lineWidth = width * (0.7 + 0.5 * k);
      ctx.stroke();
    }
  }

  function circle(r, map, n) {
    var out = [];
    for (var i = 0; i < n; i++) { var a = i / n * TAU; out.push(map([Math.cos(a) * r, Math.sin(a) * r, 0])); }
    return out;
  }

  /* ---------- AwareScore ---------- */
  function rings(ctx, w, h, t) {
    var R = Math.min(w * 0.36, h * 0.43), cx = w / 2, cy = h / 2;
    function put(pl) {
      return function (p) {
        p = rotX(p, 1.02 + Math.sin(t * 0.25 + pl * 2.1) * 0.07);
        p = rotZ(p, pl * TAU / 3 + t * 0.07 + 0.35);
        var s = 1 + p[2] * 0.12;
        return [cx + p[0] * R * s, cy + p[1] * R * s, p[2]];
      };
    }
    for (var pl = 0; pl < 3; pl++) {
      var map = put(pl);
      for (var k = 0; k < 13; k++) {
        var r = 0.34 + k * 0.055, outer = k === 12;
        strokeDepth(ctx, circle(r, map, 90), outer ? '223,196,130' : '226,234,222', outer ? 1 : 0.62, outer ? 0.4 : 0.1, outer ? 1.6 : 0.8, true);
      }
      var a = t * (0.55 - pl * 0.09) + pl * 2.1;
      for (var g = 14; g >= 0; g--) {
        var q = map([Math.cos(a - g * 0.035), Math.sin(a - g * 0.035), 0]);
        ctx.beginPath(); ctx.arc(q[0], q[1], (g ? 2.4 - g * 0.12 : 4.4) * (1 + q[2] * 0.2), 0, TAU);
        ctx.fillStyle = 'rgba(232,196,110,' + (g ? 0.5 - g * 0.033 : 1) + ')'; ctx.fill();
      }
    }
  }

  /* ---------- Bloch sphere ---------- */
  function bloch(ctx, w, h, t) {
    var R = Math.min(w, h) * 0.37, cx = w / 2, cy = h / 2, spin = t * 0.12 + 0.5, tip = 0.34;
    function put(p) { p = rotY(p, spin); p = rotX(p, tip); var s = 1 + p[2] * 0.08; return [cx + p[0] * R * s, cy + p[1] * R * s, p[2]]; }
    var ink = '23,63,46', gold = '168,118,30', i, k;

    var g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.1, cx, cy, R * 1.08);
    g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.65, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(23,63,46,.14)');
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.02, 0, TAU); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(' + ink + ',.55)'; ctx.lineWidth = 1.2; ctx.stroke();

    for (k = 0; k < 12; k++) {
      (function (a) { strokeDepth(ctx, circle(1, function (p) { return put(rotY(p, a)); }, 96), ink, 0.42, 0.07, 0.8, true); })(k * Math.PI / 12);
    }
    for (k = -5; k <= 5; k++) {
      (function (y) {
        var r = Math.sqrt(1 - y * y), eq = k === 0;
        strokeDepth(ctx, circle(r, function (p) { return put([p[0], y, p[1]]); }, 96), ink, eq ? 0.95 : 0.36, eq ? 0.25 : 0.06, eq ? 1.6 : 0.8, true);
      })(Math.sin(k * Math.PI / 12));
    }
    strokeDepth(ctx, [put([0, -1.22, 0]), put([0, 1.22, 0])], ink, 0.7, 0.7, 1.1, false);

    /* the state precesses and nutates; its recent path stays on the surface */
    function state(at) {
      var th = 0.95 + Math.sin(at * 0.43) * 0.5, ph = at * 0.9;
      return [Math.sin(th) * Math.cos(ph), -Math.cos(th), Math.sin(th) * Math.sin(ph)];
    }
    var prev = put(state(t + 8 - 3.2)), N = 90;
    for (i = 1; i <= N; i++) {
      var p = put(state(t + 8 - 3.2 * (1 - i / N)));
      ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]);
      ctx.strokeStyle = 'rgba(' + gold + ',' + (i / N * (p[2] > 0 ? 0.95 : 0.35)).toFixed(3) + ')'; ctx.lineWidth = 0.6 + i / N * 2; ctx.stroke();
      prev = p;
    }
    var o = put([0, 0, 0]);
    ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(prev[0], prev[1]); ctx.strokeStyle = 'rgba(' + gold + ',1)'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(o[0], o[1], 3, 0, TAU); ctx.fillStyle = 'rgba(' + ink + ',1)'; ctx.fill();
    ctx.beginPath(); ctx.arc(prev[0], prev[1], 6.5, 0, TAU); ctx.fillStyle = 'rgba(' + gold + ',1)'; ctx.fill();
    ctx.beginPath(); ctx.arc(prev[0] - 1.8, prev[1] - 2, 2, 0, TAU); ctx.fillStyle = 'rgba(255,244,214,.9)'; ctx.fill();
  }

  var FIGURES = { rings: rings, bloch: bloch };
  Array.prototype.forEach.call(document.querySelectorAll('canvas[data-figure]'), function (c) { stage(c, FIGURES[c.dataset.figure]); });

  /* ---------- Toolkit globe ---------- */
  (function globe() {
    var el = document.getElementById('tagSphere');
    if (!el) return;
    var canvas = el.querySelector('canvas');
    var tags = Array.prototype.slice.call(el.querySelectorAll('span'));
    var golden = Math.PI * (3 - Math.sqrt(5));
    function fib(n, i) { var y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * golden; return [Math.cos(a) * r, y, Math.sin(a) * r]; }
    var pts = tags.map(function (_, i) { return fib(tags.length, i); });
    var dots = [], DOTS = 900;
    for (var i = 0; i < DOTS; i++) dots.push(fib(DOTS, i));

    var ax = 0.0011, ay = 0.0022, vx = ax, vy = ay, tx = ax, ty = ay;
    if (finePointer && !reduceMotion) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        ty = ((e.clientX - r.left) / r.width - 0.5) * 0.03;
        tx = -((e.clientY - r.top) / r.height - 0.5) * 0.03;
      });
      el.addEventListener('pointerleave', function () { tx = ax; ty = ay; });
    }
    function turn(list) {
      for (var i = 0; i < list.length; i++) list[i] = rotY(rotX(list[i], vx), vy);
    }
    stage(canvas, function (ctx, w, h, t) {
      var R = w * 0.4, cx = w / 2, cy = h / 2, i, p, k;
      if (t) { vx += (tx - vx) * 0.05; vy += (ty - vy) * 0.05; turn(dots); turn(pts); }
      for (i = 0; i < DOTS; i++) {
        p = dots[i]; k = (p[2] + 1) / 2;
        ctx.beginPath(); ctx.arc(cx + p[0] * R, cy + p[1] * R, 0.5 + k * 0.9, 0, TAU);
        ctx.fillStyle = 'rgba(31,90,65,' + (0.06 + k * k * 0.5).toFixed(3) + ')'; ctx.fill();
      }
      for (i = 0; i < pts.length; i++) {
        p = pts[i]; k = (p[2] + 1) / 2;
        /* only the near side carries readable labels */
        var on = Math.min(1, Math.max(0, (p[2] + 0.02) / 0.42));
        var s = 0.72 + k * 0.42;
        tags[i].style.transform = 'translate(-50%,-50%) translate(' + (p[0] * R * 1.08).toFixed(1) + 'px,' + (p[1] * R * 1.08).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
        tags[i].style.opacity = on.toFixed(3);
        tags[i].style.zIndex = Math.round(k * 100);
      }
    });
  })();
})();
