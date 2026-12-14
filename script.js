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
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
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
    return { stage: stage, frame: $('.browser', stage), chips: $$('.float-chip', stage) };
  }).filter(function (s) { return s.frame; });
  var timeline = $('#timeline');
  var ticking = false;

  function onFrame() {
    ticking = false;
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
        var par = ((r.top + r.height / 2) - vh / 2) * -0.08;
        s.chips.forEach(function (c, i) { c.style.setProperty('--par', (par * (i ? -1 : 1)).toFixed(1)); });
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

  /* ------------------------------------------------------------------
     Toolkit: rotating 3D tag sphere
  ------------------------------------------------------------------ */
  (function initSphere() {
    var el = $('#tagSphere');
    if (!el) return;
    var tags = $$('span', el);
    var n = tags.length;
    var golden = Math.PI * (3 - Math.sqrt(5));
    var pts = tags.map(function (_, i) {
      var y = 1 - (2 * (i + 0.5)) / n;
      var rad = Math.sqrt(1 - y * y);
      var th = i * golden;
      return { x: Math.cos(th) * rad, y: y, z: Math.sin(th) * rad };
    });
    var baseVX = 0.0016, baseVY = 0.0030;
    var vx = baseVX, vy = baseVY, tx = baseVX, ty = baseVY;
    var radius = 0;
    var visible = false, raf = 0;

    function measure() { radius = el.clientWidth * 0.44; }

    function render() {
      for (var i = 0; i < n; i++) {
        var p = pts[i];
        var depth = (p.z + 1) / 2;
        var s = 0.7 + depth * 0.45;
        tags[i].style.transform = 'translate(-50%,-50%) translate3d(' + (p.x * radius).toFixed(1) + 'px,' + (p.y * radius).toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')';
        tags[i].style.opacity = (0.18 + depth * 0.82).toFixed(3);
        tags[i].style.zIndex = Math.round(depth * 100);
      }
    }

    function rotate() {
      vx += (tx - vx) * 0.06;
      vy += (ty - vy) * 0.06;
      var cx = Math.cos(vx), sx = Math.sin(vx), cy = Math.cos(vy), sy = Math.sin(vy);
      for (var i = 0; i < n; i++) {
        var p = pts[i];
        var y1 = p.y * cx - p.z * sx;
        var z1 = p.y * sx + p.z * cx;
        var x2 = p.x * cy + z1 * sy;
        var z2 = -p.x * sy + z1 * cy;
        p.x = x2; p.y = y1; p.z = z2;
      }
    }

    function loop() {
      if (!visible) { raf = 0; return; }
      rotate();
      render();
      raf = requestAnimationFrame(loop);
    }

    measure();
    render();
    window.addEventListener('resize', function () { measure(); render(); });
    if (reduceMotion) return;

    if (finePointer) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        ty = x * 0.05;
        tx = -y * 0.05;
      });
      el.addEventListener('pointerleave', function () { tx = baseVX; ty = baseVY; });
    }

    if (hasIO) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(loop);
      }).observe(el);
    } else {
      visible = true;
      loop();
    }
  })();

  /* ------------------------------------------------------------------
     Hero: WebGL neural network scene (Three.js)
  ------------------------------------------------------------------ */
  function initScene() {
    var canvas = $('#scene');
    var hero = $('#home');
    var anchor = $('#portraitStage');
    var THREE = window.THREE;
    if (!canvas || !hero || !anchor || !THREE) return;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (err) {
      canvas.style.display = 'none';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    var GREEN = 0x1F5A41, SAGE = 0x7FA58D, AMBER = 0xB8862F;
    var CAM_Z = 10, FOV = 40;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    camera.position.set(0, 0, CAM_Z);

    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    var key = new THREE.DirectionalLight(0xffffff, 0.7);
    key.position.set(3, 5, 6);
    scene.add(key);

    // Everything lives in "rig", which is positioned and scaled to sit behind the portrait.
    var rig = new THREE.Group();
    scene.add(rig);
    var net = new THREE.Group();
    rig.add(net);

    // Round sprite for points
    var dotCanvas = document.createElement('canvas');
    dotCanvas.width = dotCanvas.height = 64;
    var ctx = dotCanvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
    var dotTex = new THREE.CanvasTexture(dotCanvas);

    // Nodes on a jittered sphere
    var N = 130;
    var golden = Math.PI * (3 - Math.sqrt(5));
    var nodes = [];
    for (var i = 0; i < N; i++) {
      var y = 1 - (2 * (i + 0.5)) / N;
      var rad = Math.sqrt(1 - y * y);
      var th = i * golden;
      var rr = 0.84 + Math.random() * 0.32;
      nodes.push(new THREE.Vector3(Math.cos(th) * rad * rr, y * rr, Math.sin(th) * rad * rr));
    }

    // Edges: each node links to its three nearest neighbours
    var edges = [];
    var seen = {};
    nodes.forEach(function (a, ai) {
      var near = nodes
        .map(function (b, bi) { return { bi: bi, d: a.distanceToSquared(b) }; })
        .filter(function (o) { return o.bi !== ai; })
        .sort(function (p, q) { return p.d - q.d; })
        .slice(0, 3);
      near.forEach(function (o) {
        var k = Math.min(ai, o.bi) + '_' + Math.max(ai, o.bi);
        if (!seen[k]) { seen[k] = true; edges.push([ai, o.bi]); }
      });
    });

    var nodePos = new Float32Array(N * 3);
    nodes.forEach(function (v, k) { v.toArray(nodePos, k * 3); });
    var nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
    var nodeMat = new THREE.PointsMaterial({ color: GREEN, size: 0.1, map: dotTex, transparent: true, alphaTest: 0.5, sizeAttenuation: true });
    net.add(new THREE.Points(nodeGeo, nodeMat));

    var linePos = new Float32Array(edges.length * 6);
    edges.forEach(function (e, k) {
      nodes[e[0]].toArray(linePos, k * 6);
      nodes[e[1]].toArray(linePos, k * 6 + 3);
    });
    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    net.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3 })));

    // Signals travelling along edges
    var P = 18;
    var pulses = [];
    var pulsePos = new Float32Array(P * 3);
    for (var p = 0; p < P; p++) {
      pulses.push({ e: Math.floor(Math.random() * edges.length), t: Math.random(), s: 0.25 + Math.random() * 0.45 });
    }
    var pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
    var pulseMat = new THREE.PointsMaterial({ color: AMBER, size: 0.16, map: dotTex, transparent: true, alphaTest: 0.5, sizeAttenuation: true });
    net.add(new THREE.Points(pulseGeo, pulseMat));

    // Lit, faceted solids floating around the portrait
    var solids = [];
    function addSolid(geo, color, x, y, z, speed) {
      var mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: color, flatShading: true, roughness: 0.55, metalness: 0.05 }));
      mesh.position.set(x, y, z);
      mesh.userData = { y: y, speed: speed, phase: Math.random() * 6.28 };
      rig.add(mesh);
      solids.push(mesh);
    }
    addSolid(new THREE.IcosahedronGeometry(0.15, 0), GREEN, 0.98, 0.9, 0.5, 0.7);
    addSolid(new THREE.TorusGeometry(0.11, 0.042, 14, 40), SAGE, -0.86, -0.98, 0.4, 0.55);
    addSolid(new THREE.OctahedronGeometry(0.085, 0), AMBER, -0.8, 1.0, -0.2, 0.9);
    addSolid(new THREE.IcosahedronGeometry(0.08, 0), SAGE, 0.95, -1.0, -0.3, 0.8);

    // Fit the renderer to the hero and the rig to the portrait
    function layout() {
      var w = hero.clientWidth, h = hero.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      var visH = 2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z;
      var visW = visH * camera.aspect;
      var hr = hero.getBoundingClientRect();
      var ar = anchor.getBoundingClientRect();
      var cx = ar.left - hr.left + ar.width / 2;
      var cy = ar.top - hr.top + ar.height / 2;
      var radiusPx = Math.min(ar.height * 0.6, w * 0.47);
      var scale = (radiusPx / h) * visH;
      rig.position.set((cx / w - 0.5) * visW, -(cy / h - 0.5) * visH, 0);
      rig.scale.setScalar(scale);
      nodeMat.size = 0.045 * scale;
      pulseMat.size = 0.075 * scale;
    }

    var pointerX = 0, pointerY = 0, curX = 0, curY = 0;
    if (finePointer && !reduceMotion) {
      window.addEventListener('pointermove', function (e) {
        pointerX = e.clientX / window.innerWidth - 0.5;
        pointerY = e.clientY / window.innerHeight - 0.5;
      }, { passive: true });
    }

    var clock = new THREE.Clock();
    var tmpA = new THREE.Vector3();
    var running = false, raf = 0, heroVisible = true;

    function draw() {
      var dt = Math.min(clock.getDelta(), 0.05);
      var t = clock.elapsedTime;
      curX += (pointerX - curX) * 0.05;
      curY += (pointerY - curY) * 0.05;
      var scroll = window.scrollY;

      net.rotation.y = t * 0.09 + curX * 0.9 + scroll * 0.0012;
      net.rotation.x = 0.25 + curY * 0.5;
      rig.rotation.y = curX * 0.18;
      rig.rotation.x = curY * 0.12;

      for (var k = 0; k < P; k++) {
        var pu = pulses[k];
        pu.t += pu.s * dt;
        if (pu.t >= 1) { pu.t = 0; pu.e = Math.floor(Math.random() * edges.length); }
        var e = edges[pu.e];
        tmpA.copy(nodes[e[0]]).lerp(nodes[e[1]], pu.t).toArray(pulsePos, k * 3);
      }
      pulseGeo.attributes.position.needsUpdate = true;

      solids.forEach(function (m) {
        var u = m.userData;
        m.position.y = u.y + Math.sin(t * u.speed + u.phase) * 0.06;
        m.rotation.x += dt * u.speed * 0.6;
        m.rotation.y += dt * u.speed * 0.4;
      });

      renderer.render(scene, camera);
    }

    function loop() {
      if (!running) { raf = 0; return; }
      draw();
      raf = requestAnimationFrame(loop);
    }

    function updateRunning() {
      running = heroVisible && !document.hidden && !reduceMotion;
      if (running && !raf) { clock.getDelta(); raf = requestAnimationFrame(loop); }
    }

    layout();
    draw();
    canvas.classList.add('is-ready');

    if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); if (!running) draw(); }).observe(hero);
    window.addEventListener('resize', function () { layout(); if (!running) draw(); });
    window.addEventListener('load', function () { layout(); if (!running) draw(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); if (!running) draw(); });

    if (hasIO) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        updateRunning();
      }).observe(hero);
    }
    document.addEventListener('visibilitychange', updateRunning);
    updateRunning();
  }

  initScene();
})();
