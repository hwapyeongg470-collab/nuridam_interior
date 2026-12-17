/* intro: "+0원" with the room already visible inside the 0 → the 0 grows until the room fills the screen → 정산 메모.
   GSAP 3.12.5 + ScrollTrigger + Lenis 1.1.13. Without motion (html.intro-anim not set, or the libraries never arrive)
   the CSS shows the opening and the finished room one under the other. */
(function () {
  var root = document.documentElement;
  var stage = document.getElementById('intro-stage');
  if (!stage) return;
  var $ = function (id) { return document.getElementById(id); };
  var nav = document.querySelector('.nav');
  var finalEl = $('intro-final');
  var FINAL = 6460;

  /* the nav goes light only while the photo is under it */
  var photoOn = false, stageUnder = true;
  var paintNav = function () {
    if (!nav) return;
    nav.classList.toggle('on-photo', photoOn && stageUnder);
    nav.classList.toggle('over-intro', stageUnder);
  };

  var photo = $('intro-photo'), img = photo.querySelector('img'), num = $('intro-num'), zero = $('intro-zero');

  /* Where the hole of the 0 is: draw the digit in its own font and look for the empty middle. Returned in em, from
     the pen position on the baseline, so a fallback font is measured just as well as the web font. */
  var holeInEm = function () {
    var S = 200, c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    c.canvas.width = 240; c.canvas.height = 240;
    c.font = '600 ' + S + 'px ' + getComputedStyle(num).fontFamily; c.fillText('0', 20, 200);
    var d = c.getImageData(0, 0, 240, 240).data, ink = function (x, y) { return d[(y * 240 + x) * 4 + 3] > 128; };
    var x0 = 240, x1 = 0, y0 = 240, y1 = 0;
    for (var y = 0; y < 240; y++) for (var x = 0; x < 240; x++) if (ink(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    var cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2), l = cx, r = cx, t = cy, b = cy;
    while (l > x0 && !ink(l, cy)) l--; while (r < x1 && !ink(r, cy)) r++;
    while (t > y0 && !ink(cx, t)) t--; while (b < y1 && !ink(cx, b)) b++;
    return { x: ((l + r) / 2 - 20) / S, y: ((t + b) / 2 - 200) / S, rx: (r - l) / 2 / S, ry: (b - t) / 2 / S };
  };
  var base = document.createElement('i');   // an empty inline block stands on the baseline
  base.style.cssText = 'display:inline-block;width:0;height:0'; zero.appendChild(base);

  /* calls back once the number's font (Gambetta) is in, or after 1.5s */
  var numFont = function (cb) {
    var t0 = performance.now(), end = function () { var f = cb; cb = null; if (f) f(); };
    setTimeout(end, 1500);
    if (!document.fonts || !document.fonts.load) return end();
    (function wait() {
      document.fonts.load('600 1em Gambetta', '0').then(function (got) {
        if (got.length) end(); else if (cb && performance.now() - t0 < 1500) setTimeout(wait, 50);
      }, end);
    })();
  };

  /* the still version: lay the small picture (.intro__peek) into the hole */
  var placePeek = function () {
    var p = zero.querySelector('.intro__peek'), e = holeInEm(), fs = parseFloat(getComputedStyle(num).fontSize);
    var z = zero.getBoundingClientRect(), bl = base.getBoundingClientRect().bottom, rx = e.rx * 1.3 * fs, ry = e.ry * 1.08 * fs;
    p.style.cssText = 'left:' + (e.x * fs - rx) + 'px;top:' + (bl - z.top + e.y * fs - ry) + 'px;width:' + 2 * rx + 'px;height:' + 2 * ry + 'px';
  };

  var endState = function () {
    root.classList.remove('intro-anim');
    finalEl.textContent = FINAL.toLocaleString('ko-KR');
    var check = function () {
      var r = $('intro-photo').getBoundingClientRect(), h = nav ? nav.offsetHeight : 0;
      photoOn = r.top <= h / 2; stageUnder = r.bottom > h; paintNav();
    };
    addEventListener('scroll', check, { passive: true }); addEventListener('resize', function () { placePeek(); check(); }); placePeek(); check();
    if (window.siteFonts) window.siteFonts.then(placePeek);
    if (document.fonts) document.fonts.addEventListener('loadingdone', placePeek);
  };

  if (!root.classList.contains('intro-anim') || !window.gsap || !window.ScrollTrigger) { endState(); return; }

  gsap.registerPlugin(ScrollTrigger);
  /* a refresh jumps to the top to measure; with scroll-behavior: smooth that jump has not landed yet when it measures,
     and the pin gets a wrong start. Switch smooth off for just that moment */
  ScrollTrigger.addEventListener('refreshInit', function () { root.style.setProperty('scroll-behavior', 'auto', 'important'); void getComputedStyle(root).scrollBehavior; });   // the read applies it now, not at the next frame
  ScrollTrigger.addEventListener('refresh', function () { root.style.removeProperty('scroll-behavior'); });
  if (window.Lenis) {
    var lenis = new Lenis({ lerp: 0.1, prevent: function (n) { return !!(n.closest && n.closest('[data-lenis-prevent], .u061, .nav.is-open')); } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.siteLenis = lenis;
  }

  var g = null, view = { z: 0, open: 1 };   // z: 0 = the opening, 1 = the photo fills the stage; open: the entrance
  var measure = function () {
    var keep = num.style.transform; num.style.transform = 'none';
    var e = holeInEm(), fs = parseFloat(getComputedStyle(num).fontSize);
    var st = stage.getBoundingClientRect(), n = num.getBoundingClientRect(), z = zero.getBoundingClientRect(), bl = base.getBoundingClientRect().bottom;
    num.style.transform = keep;
    var W = st.width, H = st.height, x = z.left - st.left + e.x * fs, y = bl - st.top + e.y * fs, rx = e.rx * fs, ry = e.ry * fs;
    num.style.transformOrigin = (x - (n.left - st.left)) + 'px ' + (y - (n.top - st.top)) + 'px';
    var dx = Math.max(x, W - x), dy = Math.max(y, H - y);
    g = { x: x, y: y, rx: rx, ry: ry, W: W, H: H,
      end: Math.hypot(dx / rx, dy / ry) * 1.04,                       // the 0 has left the screen on every side
      meet: Math.min(x / rx, (W - x) / rx, y / ry, (H - y) / ry),     // the hole first touches an edge: photo at full size by then
      small: Math.min(1, Math.max(2 * rx / W, 2 * ry / H) * 1.12) };  // the photo, shrunk until the hole shows most of it
    var fx = W > H ? .42 : .5, fy = .52;                              // sofa and window stand in the middle of the hole
    g.left = Math.min(x - rx, Math.max(x + rx - W * g.small, x - fx * W * g.small));
    g.top = Math.min(y - ry, Math.max(y + ry - H * g.small, y - fy * H * g.small));
  };
  var draw = function () {
    if (!g) return;
    var s = Math.pow(g.end, view.z);   // the same zoom rate all the way, like walking forward
    num.style.transform = s > 1 ? 'scale(' + s + ')' : 'none';
    /* a little wider than the hole; the 0 itself covers the edge */
    photo.style.clipPath = view.z >= 1 ? 'none' : 'ellipse(' + g.rx * 1.35 * s * view.open + 'px ' + g.ry * 1.1 * s * view.open + 'px at ' + g.x + 'px ' + g.y + 'px)';
    var p = Math.min(1, (s - 1) / (g.meet - 1)), k = g.small + (1 - g.small) * p;
    img.style.transform = p >= 1 ? 'none' : 'translate(' + g.left * (1 - p) + 'px,' + g.top * (1 - p) + 'px) scale(' + k + ')';
  };
  measure(); draw();
  var shade = { o: 0 }, money = { v: 0 };
  var text = ['#intro-kicker', '#intro-lede', '#intro-hint'];

  finalEl.textContent = '0';
  gsap.set('#intro-story h2 b', { y: 0, yPercent: 110, autoAlpha: 0 });   // y: 0 drops the CSS hold so the offset is not counted twice
  gsap.set('#intro-bill', { yPercent: 40, autoAlpha: 0 });
  gsap.set('#intro-meta', { autoAlpha: 0 });
  gsap.set('#intro-cta', { y: 12, opacity: 0, pointerEvents: 'none' });

  /* entrance */
  /* the number waits (1.5s at most) for its own font: a 0 that changes shape would leave the photo beside its hole */
  view.open = 0; draw(); gsap.set(num, { opacity: 0 }); root.classList.add('intro-on');
  numFont(function () {
    measure();
    gsap.to(num, { opacity: 1, duration: .7, ease: 'power2.out' });
    gsap.to(view, { open: 1, duration: 1.1, ease: 'expo.out', delay: .2, onUpdate: draw });
  });
  if (document.fonts) document.fonts.addEventListener('loadingdone', function () { measure(); draw(); });
  var enter = gsap.from(text, { y: 20, autoAlpha: 0, duration: 1, stagger: .1, ease: 'expo.out', delay: .5 });
  // the scroll fade of the same text; scrolling during the entrance hands the text over to it (see onUpdate)
  var fadeOut = gsap.fromTo(text, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -20, duration: .1, ease: 'none', immediateRender: false, paused: true });

  /* write every value the timeline keeps in plain objects to the page */
  var sync = function () {
    draw();
    photo.style.setProperty('--shade', shade.o);
    finalEl.textContent = Math.round(money.v).toLocaleString('ko-KR');
  };

  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: stage, start: 'top top', end: '+=180%', pin: true, scrub: 0.8,
      onRefresh: function () { measure(); sync(); },   // a refresh rewinds and replays without calling onUpdate
      onUpdate: function (self) {
        if (enter && self.progress > 0) { enter.progress(1).kill(); enter = null; fadeOut.render(fadeOut.totalTime(), true, true); }
        var on = self.progress > 0.36; if (on !== photoOn) { photoOn = on; paintNav(); }
      }
    }
  });
  tl.add(fadeOut.paused(false), 0)
    .to(view, { z: 1, ease: 'power1.in', duration: .42, onUpdate: sync }, 0)
    .set('#intro-big', { autoAlpha: 0 }, .42)
    .to(shade, { o: 1, duration: .12, onUpdate: sync }, .38)
    .to('#intro-story h2 b', { yPercent: 0, autoAlpha: 1, ease: 'power3.out', stagger: .04, duration: .1 }, .45)   // hidden while it waits: on phones its text-shadow would leak out of the mask
    .to('#intro-meta', { autoAlpha: 1, duration: .07 }, .52)
    .to('#intro-bill', { yPercent: 0, autoAlpha: 1, ease: 'power3.out', duration: .12 }, .48)
    .to(money, { v: FINAL, ease: 'power1.out', duration: .22, onUpdate: sync }, .56)
    .set('#intro-cta', { pointerEvents: 'auto' }, .74)
    .to('#intro-cta', { y: 0, opacity: 1, ease: 'power2.out', duration: .06 }, .74)   // as the count lands
    .to({}, { duration: .2 });   // the finished scene holds still long enough to read

  /* Tab reaches the button before the scene has played, and the browser's own focus scroll can pull the page
     back into the pin, which would hide it again. Settle on the finished scene once focus has landed. */
  var cta = document.getElementById('intro-cta');
  cta.addEventListener('focus', function () {
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      var st = tl.scrollTrigger;
      if (document.activeElement === cta && Math.abs(window.scrollY - st.end) > 2) { lenis.scrollTo(st.end, { immediate: true, force: true }); tl.progress(1); }
    }); });
  });

  /* the light nav ends when the stage's bottom passes under the nav */
  ScrollTrigger.create({
    trigger: stage.parentNode, start: 'top top',
    end: function () { return 'bottom top+=' + (nav ? nav.offsetHeight : 0); },
    /* progress, not isActive: a jump clean over the stage never makes it active, so onToggle would stay silent */
    onUpdate: function (self) { stageUnder = self.progress < 1; paintNav(); },
    onRefresh: function (self) { stageUnder = self.progress < 1; paintNav(); }
  });

  /* the web fonts change the width of the number; measure again once they are in */
  /* a link straight to a section (#consult from the privacy page): the pin and the refreshes cut the browser's
     own jump short, so land there again after each refresh, until the visitor scrolls or presses a key */
  var target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) { addEventListener(t, function () { target = null; }, { passive: true, once: true }); });
  var land = function () { if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' }); };
  var settle = function () { ScrollTrigger.refresh(); land(); };
  /* text reflow and the recent list arrive late and push the section down; follow it for the first three seconds */
  if (target) { var until = performance.now() + 3000; (function follow() { if (!target || performance.now() > until) return; land(); setTimeout(follow, 150); })(); }
  /* the same for a link pressed while the page is still settling: once the smooth scroll rests, correct where it landed */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'), to = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1));
    if (!to) return;
    var live = true, last = -1, t0 = performance.now(), stop = function () { live = false; };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) { addEventListener(t, stop, { passive: true, once: true }); });
    (function watch() {
      if (!live || performance.now() - t0 > 6000) return;
      var y = Math.round(scrollY);
      if (y === last && performance.now() - t0 > 400) to.scrollIntoView({ behavior: 'instant', block: 'start' });   // no move when it is already there
      last = y; setTimeout(watch, 150);
    })();
  });
  if (window.siteFonts) window.siteFonts.then(settle);
  if (document.readyState === 'complete') settle(); else addEventListener('load', settle);
})();
