/* intro: "+0원" → zoom into the 0 → the room opens through it → 정산 메모. GSAP 3.12.5 + ScrollTrigger + Lenis 1.1.13.
   The page's CSS shows the last scene; html.intro-anim (set in <head> unless motion is reduced) holds the first.
   If the libraries never arrive, the class comes off and the last scene shows. */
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
  var paintNav = function () { if (nav) nav.classList.toggle('on-photo', photoOn && stageUnder); };

  var endState = function () {
    root.classList.remove('intro-anim');
    finalEl.textContent = FINAL.toLocaleString('ko-KR');
    photoOn = true;
    var navH = function () { return nav ? nav.offsetHeight : 0; };
    var check = function () { stageUnder = stage.getBoundingClientRect().bottom > navH(); paintNav(); };
    addEventListener('scroll', check, { passive: true }); addEventListener('resize', check); check();
  };

  if (!root.classList.contains('intro-anim') || !window.gsap || !window.ScrollTrigger) { endState(); return; }

  gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis) {
    var lenis = new Lenis({ lerp: 0.1, prevent: function (n) { return !!(n.closest && n.closest('[data-lenis-prevent], .u061, .nav.is-open')); } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.siteLenis = lenis;
  }

  /* zoom about the centre of the 0, not the centre of the screen */
  var origin = function () {
    var n = $('intro-num').getBoundingClientRect(), z = $('intro-zero').getBoundingClientRect();
    return (z.left - n.left + z.width / 2) + 'px ' + (z.top - n.top + z.height * 0.52) + 'px';
  };
  /* the photo opens from that same point */
  var startClip = function () {
    var st = stage.getBoundingClientRect(), z = $('intro-zero').getBoundingClientRect();
    var x = (z.left - st.left + z.width / 2) / st.width * 100, y = (z.top - st.top + z.height * 0.52) / st.height * 100;
    return 'inset(' + y + '% ' + (100 - x) + '% ' + (100 - y) + '% ' + x + '% round 999px)';
  };
  var shade = { o: 0 }, money = { v: 0 };
  var photo = $('intro-photo');
  var text = ['#intro-kicker', '#intro-lede', '#intro-hint'];

  finalEl.textContent = '0';
  gsap.set('#intro-story h2 b', { y: 0, yPercent: 110, autoAlpha: 0 });   // y: 0 drops the CSS hold so the offset is not counted twice
  gsap.set('#intro-bill', { yPercent: 40, autoAlpha: 0 });
  gsap.set('#intro-meta', { autoAlpha: 0 });
  gsap.set('#intro-cta', { y: 12, opacity: 0, pointerEvents: 'none' });

  /* entrance */
  gsap.from('#intro-num', { yPercent: 18, autoAlpha: 0, duration: 1.4, ease: 'expo.out', delay: .15 });
  var enter = gsap.from(text, { y: 20, autoAlpha: 0, duration: 1, stagger: .1, ease: 'expo.out', delay: .5 });
  // the scroll fade of the same text; scrolling during the entrance hands the text over to it (see onUpdate)
  var fadeOut = gsap.fromTo(text, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -20, duration: .12, ease: 'none', immediateRender: false, paused: true });

  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: stage, start: 'top top', end: '+=320%', pin: true, scrub: 0.8, invalidateOnRefresh: true,
      onUpdate: function (self) {
        if (enter && self.progress > 0) { enter.progress(1).kill(); enter = null; fadeOut.render(fadeOut.totalTime(), true, true); }
        var on = self.progress > 0.42; if (on !== photoOn) { photoOn = on; paintNav(); }
      }
    }
  });
  tl.add(fadeOut.paused(false), 0)
    .to('#intro-num', { scale: 38, transformOrigin: origin, force3D: false, ease: 'power2.in', duration: .5 }, 0)   // 2D: the number redraws sharp as it grows
    .fromTo(photo, { clipPath: startClip }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.in', duration: .42 }, .03)
    .to('#intro-photo img', { scale: 1, ease: 'power2.out', duration: .6 }, .05)
    .to('#intro-big', { autoAlpha: 0, duration: .05 }, .45)
    .to(shade, { o: 1, duration: .15, onUpdate: function () { photo.style.setProperty('--shade', shade.o); } }, .5)
    .to('#intro-story h2 b', { yPercent: 0, autoAlpha: 1, ease: 'power3.out', stagger: .05, duration: .15 }, .55)   // hidden while it waits: on phones its text-shadow would leak out of the mask
    .to('#intro-meta', { autoAlpha: 1, duration: .1 }, .65)
    .to('#intro-bill', { yPercent: 0, autoAlpha: 1, ease: 'power3.out', duration: .15 }, .62)
    .to(money, { v: FINAL, ease: 'power1.out', duration: .22, onUpdate: function () { finalEl.textContent = Math.round(money.v).toLocaleString('ko-KR'); } }, .72)
    .set('#intro-cta', { pointerEvents: 'auto' }, .9)
    .to('#intro-cta', { y: 0, opacity: 1, ease: 'power2.out', duration: .08 }, .9)   // after the count lands at 0원
    .to({}, { duration: .06 });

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
  if (window.siteFonts) window.siteFonts.then(settle);
  if (document.readyState === 'complete') settle(); else addEventListener('load', settle);
})();
