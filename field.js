/* ==========================================================================
   The line field: one drawing that runs through the whole site.
   Strands enter as noise and settle into order.
     flow    hero     noise on the left, laminar flow that parts around the portrait
     order   tagline  the strands comb straight as the statement is read
     settle  contact  everything resolves into the single rule above the footer
   Raw WebGL, ribbons expanded and anti aliased in the shader.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var MODES = { flow: 0, order: 1, settle: 2 };

  var VERT = [
    'precision highp float;',
    'attribute float aU, aSide, aLane, aSeed, aGold;',
    'uniform vec2 uRes, uPtr, uOrd;',
    'uniform vec4 uObs, uMask;',
    'uniform float uT, uMode, uOrder, uDpr, uAlpha, uThick, uVert;',
    'varying float vEdge, vAlpha, vGold, vHalf;',

    /* Simplex noise, Ashima Arts and Stefan Gustavson (MIT) */
    'vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}',
    'vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}',
    'vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}',
    'float snoise(vec3 v){',
    ' const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);',
    ' vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);',
    ' vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g;',
    ' vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);',
    ' vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;',
    ' i=mod289(i);',
    ' vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));',
    ' float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;',
    ' vec4 j=p-49.*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);',
    ' vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);',
    ' vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);',
    ' vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));',
    ' vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;',
    ' vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);',
    ' vec4 norm=1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));',
    ' p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;',
    ' vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;',
    ' return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));',
    '}',
    'float ease(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*t*(t*(t*6.-15.)+10.);}',

    'vec2 path(float u){',
    ' float W=mix(uRes.x,uRes.y,uVert), H=mix(uRes.y,uRes.x,uVert), d=aLane, z=.45+.55*fract(aSeed*7.13);',
    ' vec4 ob=mix(uObs,uObs.yxwz,uVert);',
    ' float x, y;',
    ' if(uMode<.5){',
    '  x=mix(-.08,1.08,u)*W;',
    '  float xn=x/W, reach=max(H*.62,ob.w*1.5);',
    '  float T=1.-ease(uOrd.x,uOrd.y,xn);',
    '  float big=snoise(vec3(xn*1.7,d*1.1,uT*.045));',
    '  float mid=snoise(vec3(xn*3.9+3.,d*2.6+aSeed*.5,uT*.07));',
    '  float fine=snoise(vec3(xn*8.5,aSeed*11.,uT*.11));',
    '  float dy=d*reach+T*H*(big*.30+mid*.17+fine*.045);',
    '  x+=T*W*.07*snoise(vec3(xn*3.1+7.,d*2.,uT*.05));',
    '  float breathe=(1.-T)*sin(xn*7.+uT*.35+d*2.2)*H*.006; dy+=breathe;',
    '  float L=ob.x-ob.z, R=ob.x+ob.z, ramp=W*(.12+.13*abs(d));',
    '  float e=ease(L-ramp,L-6.,x)*(1.-ease(R+6.,R+ramp,x));',
    '  float s=d<0.?-1.:1.;',
    '  float away=s*(ob.w+abs(dy)*max(reach-ob.w,H*.18)/reach);',
    '  y=ob.y+mix(dy,away,e);',
    ' }else if(uMode<1.5){',
    '  x=mix(-.06,1.06,u)*W; float xn=x/W, T=1.-uOrder;',
    '  float big=snoise(vec3(xn*1.5,d*1.2,uT*.05));',
    '  float mid=snoise(vec3(xn*3.6+5.,d*3.+aSeed*.6,uT*.07));',
    '  float fine=snoise(vec3(xn*8.,aSeed*9.,uT*.1));',
    '  y=H*.5+d*H*.56+T*H*(big*.42+mid*.24+fine*.06)+(1.-T)*sin(xn*3.1+d*.9+uT*.2)*H*.012;',
    '  x+=T*W*.05*snoise(vec3(xn*3.,d*2.,uT*.05));',
    ' }else{',
    '  x=mix(1.08,-.08,u)*W; float xn=x/W, c=1.-ease(uOrd.x,uOrd.y,xn);',
    '  float big=snoise(vec3(xn*1.9,d*1.2,uT*.045));',
    '  float mid=snoise(vec3(xn*4.2+2.,d*2.8+aSeed*.5,uT*.07));',
    '  float fine=snoise(vec3(xn*9.,aSeed*11.,uT*.1));',
    '  float T=1.-c, free=H*.44+d*H*.5+T*H*(big*.26+mid*.16+fine*.04);',
    '  float k=1.-pow(1.-c,1.6+aSeed*1.2);',
    '  y=mix(free,H-1.,k);',
    '  x+=T*W*.05*snoise(vec3(xn*3.,d*2.,uT*.05));',
    ' }',
    ' vec2 q=mix(vec2(x,y),vec2(y,x),uVert), off=q-uPtr; float g=exp(-dot(off,off)/26000.);',
    ' q+=normalize(off+vec2(.01))*g*16.*z;',
    ' return q;',
    '}',

    'void main(){',
    ' vec2 p=path(aU), n=path(aU+.004)-p; n=normalize(vec2(-n.y,n.x)+1e-6);',
    ' float z=fract(aSeed*7.13);',
    ' float w=(mix(.55,1.25,z)+aGold*.75)*uThick;',
    ' float hw=max(w,1./uDpr)*.5;',
    ' vec2 q=p+n*aSide*(hw+1./uDpr);',
    ' vHalf=hw*uDpr; vEdge=aSide*(hw+1./uDpr)*uDpr; vGold=aGold;',
    ' float a=mix(.28,.95,z*z)*uAlpha;',
    ' float run=fract(aU*1.3-uT*(.035+.03*aSeed)-aSeed*5.);',
    ' a*=1.+1.5*exp(-pow((run-.5)*26.,2.));',
    ' a=mix(a,max(a,.95),aGold);',
    ' a*=smoothstep(0.,.05,aU)*smoothstep(0.,.05,1.-aU*step(uMode,1.5));',
    ' if(uMode<.5) a*=mix(.3,1.,smoothstep(50.,150.,q.y));',
    ' vec2 c=(uMask.xy+uMask.zw)*.5, h=(uMask.zw-uMask.xy)*.5, k=abs(p-c)-h;',
    ' float sd=length(max(k,0.))+min(max(k.x,k.y),0.);',
    ' a*=mix(mix(.13,.34,aGold),1.,smoothstep(-20.,110.,sd));',
    ' vAlpha=a*min(w*uDpr,1.);',
    ' gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.);',
    '}'
  ].join('\n');

  var FRAG = [
    'precision mediump float;',
    'uniform vec3 uInk, uGoldInk;',
    'varying float vEdge, vAlpha, vGold, vHalf;',
    'void main(){',
    ' float a=clamp(vHalf+.5-abs(vEdge),0.,1.)*clamp(vAlpha,0.,1.);',
    ' gl_FragColor=vec4(mix(uInk,uGoldInk,vGold)*a,a);',
    '}'
  ].join('\n');

  function rgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  function Field(canvas) {
    var mode = canvas.dataset.field;
    var host = canvas.parentElement;
    var gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return;

    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    var small = window.innerWidth < 760;
    var LANES = mode === 'flow' ? (small ? 56 : 104) : (small ? 40 : 72);
    var SEG = small ? 110 : 170;
    var GOLD = { flow: [0.46, 0.55], order: [0.5], settle: [0.36] }[mode].map(function (f) { return Math.round(f * LANES); });

    var data = [], index = [], v = 0, seed = 7;
    function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < LANES; i++) {
      var lane = (i + 0.5) / LANES * 2 - 1;
      var sd = rand(), gold = GOLD.indexOf(i) > -1 ? 1 : 0;
      for (var j = 0; j <= SEG; j++) {
        data.push(j / SEG, -1, lane, sd, gold, j / SEG, 1, lane, sd, gold);
        if (j < SEG) index.push(v, v + 1, v + 2, v + 2, v + 1, v + 3);
        v += 2;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    ['aU', 'aSide', 'aLane', 'aSeed', 'aGold'].forEach(function (name, k) {
      var loc = gl.getAttribLocation(prog, name);
      if (loc < 0) return;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 1, gl.FLOAT, false, 20, k * 4);
    });
    var U = {};
    ['uRes', 'uPtr', 'uOrd', 'uObs', 'uMask', 'uT', 'uMode', 'uOrder', 'uDpr', 'uAlpha', 'uThick', 'uVert', 'uInk', 'uGoldInk'].forEach(function (n) {
      U[n] = gl.getUniformLocation(prog, n);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(U.uMode, MODES[mode]);
    gl.uniform3fv(U.uInk, rgb(canvas.dataset.ink || '#1F5A41'));
    gl.uniform3fv(U.uGoldInk, rgb(canvas.dataset.gold || '#B8862F'));
    gl.uniform1f(U.uAlpha, parseFloat(canvas.dataset.alpha || '.6'));
    gl.uniform1f(U.uThick, small ? 0.9 : 1.1);

    var W = 0, H = 0;

    function rectIn(sel) {
      var el = sel && host.querySelector(sel);
      if (!el) return null;
      var a = host.getBoundingClientRect(), x = 0, y = 0, n = el;
      /* offsetLeft and offsetTop ignore the entrance and tilt transforms */
      while (n && n !== host) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      if (n !== host) { var b = el.getBoundingClientRect(); x = b.left - a.left; y = b.top - a.top; }
      return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
    }

    function layout() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = host.clientWidth; H = host.clientHeight;
      if (!W || !H) return;
      var pw = Math.round(W * dpr), ph = Math.round(H * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      gl.viewport(0, 0, pw, ph);
      gl.uniform2f(U.uRes, W, H);
      gl.uniform1f(U.uDpr, dpr);

      var o = rectIn(canvas.dataset.around);
      var pad = small ? 14 : 26;
      if (o) gl.uniform4f(U.uObs, o.x + o.w / 2, o.y + o.h / 2, o.w / 2 + pad, o.h / 2 + pad);
      else gl.uniform4f(U.uObs, W / 2, H / 2, 1, 1);

      var m = rectIn(canvas.dataset.clear);
      if (m) gl.uniform4f(U.uMask, m.x, m.y, m.x + m.w, m.y + m.h);
      else gl.uniform4f(U.uMask, -9999, -9999, -9998, -9998);

      if (mode === 'flow') {
        var vert = W < 961 && H > W;
        var edge = o ? (vert ? (o.y - pad) / H : (o.x - pad) / W) : 0.5;
        gl.uniform1f(U.uVert, vert ? 1 : 0);
        gl.uniform2f(U.uOrd, 0.04, Math.max(0.3, edge));
      } else {
        gl.uniform2f(U.uOrd, small ? 0.05 : 0.3, small ? 1.1 : 1.04);
      }
    }

    var ptr = [-9999, -9999], cur = [-9999, -9999];
    if (finePointer && !reduceMotion) {
      host.addEventListener('pointermove', function (e) {
        var b = host.getBoundingClientRect();
        ptr = [e.clientX - b.left, e.clientY - b.top];
        if (cur[0] < -999) cur = ptr.slice();
      }, { passive: true });
      host.addEventListener('pointerleave', function () { ptr = [-9999, -9999]; cur = ptr.slice(); });
    }

    var order = reduceMotion ? 1 : 0;
    function wantedOrder() {
      if (mode !== 'order' || reduceMotion) return 1;
      var b = host.getBoundingClientRect(), vh = window.innerHeight;
      return Math.min(1, Math.max(0, (vh * 0.92 - b.top) / (vh * 0.62 + b.height * 0.35)));
    }

    var clock = 20, last = 0, raf = 0, visible = false;
    function draw() {
      if (!W) return;
      order += (wantedOrder() - order) * 0.12;
      cur[0] += (ptr[0] - cur[0]) * 0.12; cur[1] += (ptr[1] - cur[1]) * 0.12;
      gl.uniform1f(U.uT, clock);
      gl.uniform1f(U.uOrder, order);
      gl.uniform2f(U.uPtr, cur[0], cur[1]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    }
    function loop(now) {
      raf = 0;
      if (!visible || document.hidden) { last = 0; return; }
      clock += last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      draw();
      raf = requestAnimationFrame(loop);
    }
    function wake() { if (!reduceMotion && visible && !raf) raf = requestAnimationFrame(loop); }
    function refresh() { layout(); draw(); }

    refresh();
    canvas.classList.add('is-ready');
    if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(host);
    window.addEventListener('load', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); visible = false; canvas.style.display = 'none'; });
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(host);
  }

  if ('IntersectionObserver' in window) {
    Array.prototype.forEach.call(document.querySelectorAll('canvas[data-field]'), Field);
  }
})();
