/* Lenio site script. The site works without it: the menu button then jumps to the footer links.
   With it: the phone menu opens in place and the copyright year stays current. */
(function () {
  var SELF = document.currentScript;  /* this file's address: Lenis sits next to it in vendor/ */
  /* Hero photos fade in once downloaded (CSS, only with .reveal-on) */
  document.querySelectorAll('.tile img, .page-hero-media img').forEach(function (img) {
    var shown = function () { img.classList.add('is-loaded'); };
    if (img.complete && img.naturalWidth) shown(); else { img.addEventListener('load', shown); img.addEventListener('error', shown); }
  });
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('site-nav');
  var wide = window.matchMedia('(min-width:64em)');
  function setMenu(open) {
    if (!btn || !nav) return;
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (btn && nav) {
    btn.setAttribute('role', 'button');
    btn.addEventListener('click', function (e) { e.preventDefault(); setMenu(!nav.classList.contains('is-open')); });
    btn.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); btn.click(); } });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); btn.focus(); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.site-header')) setMenu(false); });
    wide.addEventListener('change', function () { setMenu(false); });
  }
  /* Header hides while scrolling down the page and slides back in on any scroll up
     (and always at the top). It never hides while the menu is open or while a header link has keyboard focus. */
  var header = document.querySelector('.site-header'), topbar = document.querySelector('.topbar');
  if (header) {
    var lastY = window.scrollY, ticking = false, NUDGE = 8;
    var show = function () { header.classList.remove('is-hidden'); };
    var update = function () {
      ticking = false;
      var y = Math.max(0, window.scrollY), moved = y - lastY;
      header.classList.toggle('is-stuck', y > (topbar ? topbar.offsetHeight : 0));  /* line and shadow only while stuck to the top (Praveen, 6 Dec) */
      var past = y > (topbar ? topbar.offsetHeight : 0) + header.offsetHeight;
      if (!past) { show(); lastY = y; return; }
      if (Math.abs(moved) < NUDGE) return;
      var busy = (nav && nav.classList.contains('is-open')) || header.contains(document.activeElement);
      if (moved > 0 && !busy) header.classList.add('is-hidden'); else if (moved < 0) show();
      lastY = y;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    header.addEventListener('focusin', show);
    update();  /* a page opened part-way down starts with the right state */
  }

  /* Phone sliders (hero photos, recent projects; the reviews use the same timing): start moving as soon as they are on
     screen, glide to the next card, then loop. One timing for all (Praveen, 6 Dec: 1.5s / 4s felt very slow on phones):
     each move glides over 0.7s and a new card arrives every 3.5s. Dots under the projects and reviews rows (Praveen, 6 Dec).
     Rests after a touch or swipe; stops off screen or in a hidden tab; never runs when reduced motion is on.
     Tablet and up: no slideshow. */
  var SLIDE_GLIDE_MS = 700, SLIDE_STEP_MS = 3500, SLIDE_REST_MS = 6000;
  var slideStill = window.matchMedia('(prefers-reduced-motion: reduce)');
  /* Glide a row to a scroll position (ease-in-out). Snapping is off during the glide so it cannot jump ahead. */
  var glideTo = function (row, to, stopped, done) {
    var from = row.scrollLeft, start = null;
    row.style.scrollSnapType = 'none';
    row.isGliding = true;
    var frame = function (t) {
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / SLIDE_GLIDE_MS), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      row.scrollLeft = from + (to - from) * e;
      if (k < 1 && !stopped()) { window.requestAnimationFrame(frame); return; }
      row.style.scrollSnapType = ''; row.isGliding = false;
      if (done) done();
    };
    window.requestAnimationFrame(frame);
  };
  /* Endless loop (Praveen, 6 Dec): a hidden, inert copy of the row's cards goes after the last card. The row glides on
     into the copy and, once the copy of the first card is in place, jumps back to the real first card without a visible
     change. A swipe that ends in the copy is moved back the same way. CSS hides the copies where the row is not a slider. */
  var loopRow = function (row, items) {
    if (!row || items.length < 2) return;
    items.forEach(function (item) {
      var copy = item.cloneNode(true);
      copy.classList.add('loop-clone');
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      copy.removeAttribute('id');
      copy.querySelectorAll('img').forEach(function (im) {
        im.removeAttribute('fetchpriority'); im.setAttribute('loading', 'lazy');
        var shown = function () { im.classList.add('is-loaded'); };  /* hero photos fade in once downloaded, copies too */
        if (im.complete && im.naturalWidth) shown(); else { im.addEventListener('load', shown); im.addEventListener('error', shown); }
      });
      row.appendChild(copy);
    });
    var first = row.querySelector('.loop-clone');
    row.loopLength = function () { return first.offsetLeft - items[0].offsetLeft; };
    row.loopWrap = function () {
      var len = row.loopLength();
      if (len > 0 && row.scrollLeft >= len - 2) { row.style.scrollSnapType = 'none'; row.scrollLeft -= len; row.style.scrollSnapType = ''; }
    };
    var settle = function () { if (!row.isGliding) row.loopWrap(); };
    if ('onscrollend' in window) row.addEventListener('scrollend', settle);
    else { var wait; row.addEventListener('scroll', function () { clearTimeout(wait); wait = setTimeout(settle, 150); }, { passive: true }); }
  };
  /* Glide one card on: into the loop copy (then back to the start unseen), or, for a row without a loop, back to 0 at the end. */
  var stepOn = function (row, step, stopped) {
    if (row.loopLength) {
      var len = row.loopLength();
      glideTo(row, Math.min((Math.round(row.scrollLeft / step) + 1) * step, len), stopped, row.loopWrap);
      return;
    }
    var atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
    glideTo(row, atEnd ? 0 : Math.min(row.scrollLeft + step, row.scrollWidth - row.clientWidth), stopped);
  };
  var autoSlide = function (row, itemSel, when) {
    if (!row || !window.IntersectionObserver) return;
    var timer = null, first = null, inView = false, restUntil = 0;
    var active = function () { return when.matches && !slideStill.matches; };
    var resting = function () { return Date.now() < restUntil; };
    var next = function () {
      if (!inView || document.hidden || resting()) return;
      var item = row.querySelector(itemSel); if (!item) return;
      var step = item.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap || 0);
      stepOn(row, step, resting);
    };
    var setup = function () {
      clearInterval(timer); clearTimeout(first); timer = null;
      if (!active()) return;
      first = setTimeout(next, SLIDE_GLIDE_MS);
      timer = setInterval(next, SLIDE_STEP_MS);
    };
    ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach(function (ev) { row.addEventListener(ev, function () { restUntil = Date.now() + SLIDE_REST_MS; }, { passive: true }); });
    new IntersectionObserver(function (e) { inView = e[0].isIntersecting; }, { threshold: 0.5 }).observe(row);
    when.addEventListener('change', setup); slideStill.addEventListener('change', setup);
    setup();
  };
  /* Dots under a swipe row: the current card shows as a longer dash. Tappable when every dot can have a 24px target
     (projects); position only when there are too many for that (18 reviews), where swiping does the moving. */
  var addDots = function (row, items, cls, label, tappable) {
    if (!row || items.length < 2) return;
    var nav = document.createElement('div');
    nav.className = 'dots ' + cls;
    if (tappable) { nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', label); } else nav.setAttribute('aria-hidden', 'true');
    var at = function (i) { return Math.min(items[i].offsetLeft - items[0].offsetLeft, row.scrollWidth - row.clientWidth); };
    var dots = items.map(function (item, i) {
      var d = document.createElement(tappable ? 'button' : 'span');
      d.className = 'dot';
      if (tappable) {
        d.type = 'button';
        d.setAttribute('aria-label', 'Show ' + (i + 1) + ' of ' + items.length);
        d.addEventListener('click', function () {
          row.dispatchEvent(new Event('pointerdown'));  /* the row rests, as after a swipe */
          glideTo(row, at(i), function () { return false; });
        });
      }
      nav.appendChild(d);
      return d;
    });
    row.parentNode.insertBefore(nav, row.nextSibling);
    var queued = false;
    var update = function () {
      queued = false;
      var step = items[1].offsetLeft - items[0].offsetLeft; if (!step) return;
      var i = row.loopLength ? Math.round(row.scrollLeft / step) % items.length
        : row.scrollLeft >= row.scrollWidth - row.clientWidth - 4 ? items.length - 1 : Math.round(row.scrollLeft / step);
      dots.forEach(function (d, k) {
        d.classList.toggle('is-on', k === i);
        if (tappable) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }
      });
    };
    row.addEventListener('scroll', function () { if (!queued) { queued = true; window.requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  };
  var phoneOnly = window.matchMedia('(max-width:47.99em)');
  var mosaic = document.querySelector('.mosaic');
  if (mosaic) loopRow(mosaic, Array.prototype.slice.call(mosaic.querySelectorAll('.tile-label')).sort(function (x, y) {
    return x.classList.contains('tile-end') - y.classList.contains('tile-end');  /* phone order: Loft Conversions last */
  }));
  if (document.querySelector('.grid-projects')) loopRow(document.querySelector('.grid-projects'), Array.prototype.slice.call(document.querySelectorAll('.grid-projects > .project')));
  autoSlide(mosaic, '.tile-label', phoneOnly);
  autoSlide(document.querySelector('.grid-projects'), '.project', phoneOnly);
  var projectRow = document.querySelector('.grid-projects');
  if (projectRow) addDots(projectRow, Array.prototype.slice.call(projectRow.querySelectorAll('.project:not(.loop-clone)')), 'dots-projects', 'Choose a project', true);

  /* Hero photo zoom: pause it while the photos are off screen, so it costs nothing once you scroll on. */
  if (mosaic && window.IntersectionObserver) {
    new IntersectionObserver(function (e) { mosaic.classList.toggle('is-paused', !e[0].isIntersecting); }).observe(mosaic);
  }

  /* Reviews wall. Laptops and up: each column gets a hidden copy of its cards so the CSS loop is seamless,
     then .is-moving starts the slow up/down scroll. Phones and tablets: the row glides to the next card every
     few seconds. Laptops: only the column under the mouse or with keyboard focus stops (CSS). Phones: the row stops on touch.
     Both stop off screen and in a hidden tab (no Pause button:
     Praveen), and never start when reduced motion is on: the reviews then sit still and can be read or swiped by hand. */
  var wall = document.querySelector('.rv-wall');
  if (wall && window.IntersectionObserver) {
    var big = window.matchMedia('(min-width:64em)'), quiet = window.matchMedia('(prefers-reduced-motion: reduce)');
    var seen = false, restTill = 0, tick = null;
    /* Read more: long reviews start cut short (the full text is in the HTML for anyone without JS). */
    var setOpen = function (card, open) {
      card.querySelector('.rv-quote').classList.toggle('is-short', !open);
      var t = card.querySelector('.rv-toggle');
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
      t.textContent = open ? 'Read less' : 'Read more';
    };
    wall.querySelectorAll('.rv-card').forEach(function (card, i) {
      card.setAttribute('data-rv', i);
      var t = card.querySelector('.rv-toggle');
      if (t) { t.hidden = false; setOpen(card, false); }
    });
    /* A card and its copy open and close together, so both halves of a column stay the same height and the loop never jumps. */
    wall.addEventListener('click', function (e) {
      var t = e.target.closest('.rv-toggle'); if (!t) return;
      var open = t.getAttribute('aria-expanded') !== 'true', id = t.closest('.rv-card').getAttribute('data-rv');
      wall.querySelectorAll('.rv-card[data-rv="' + id + '"]').forEach(function (card) { setOpen(card, open); });
    });
    wall.querySelectorAll('.rv-track').forEach(function (track) {
      Array.prototype.slice.call(track.children).forEach(function (card) {
        var copy = card.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('.rv-toggle').forEach(function (b) { b.tabIndex = -1; });
        copy.querySelectorAll('img').forEach(function (im) { im.removeAttribute('loading'); });
        track.appendChild(copy);
      });
    });
    var rvCards = Array.prototype.slice.call(wall.querySelectorAll('.rv-card:not([aria-hidden])'));
    loopRow(wall, rvCards);
    addDots(wall, rvCards, 'dots-reviews', '', false);
    var still = function () { return !seen || document.hidden; };
    var glideNext = function () {
      if (big.matches || still() || Date.now() < restTill) return;
      var card = wall.querySelector('.rv-card');
      var step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(wall).columnGap || 0);
      stepOn(wall, step, function () { return Date.now() < restTill; });
    };
    var sync = function () {
      var moving = !quiet.matches;
      wall.classList.toggle('is-moving', moving && big.matches);
      wall.classList.toggle('is-paused', still());
      clearInterval(tick); tick = null;
      if (moving && !big.matches) tick = setInterval(glideNext, SLIDE_STEP_MS);
    };
    ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach(function (ev) {
      wall.addEventListener(ev, function () { restTill = Date.now() + 8000; }, { passive: true });
    });
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; sync(); }, { threshold: 0.2 }).observe(wall);
    document.addEventListener('visibilitychange', sync);
    big.addEventListener('change', sync); quiet.addEventListener('change', sync);
    sync();
  }

  /* Process steps: as the page scrolls, a red line grows down the list and each number turns red when the line
     (75% down the screen, --process-read) reaches it; scrolling back up undoes it. Follows the scroll exactly, no timers.
     Never runs with reduced motion: then (and without JS) every number is red from the start. */
  var proc = document.querySelector('.process');
  if (proc) {
    var steps = Array.prototype.slice.call(proc.children);
    var pCalm = window.matchMedia('(prefers-reduced-motion: reduce)'), pQueued = false;
    var pPaint = function () {
      pQueued = false;
      var box = proc.getBoundingClientRect(), vh = window.innerHeight;
      if (box.bottom < -vh || box.top > vh * 2) return;
      var line = vh * (parseFloat(getComputedStyle(proc).getPropertyValue('--process-read')) || 0.75);
      var dot = parseFloat(getComputedStyle(steps[0], '::before').height) || 0;
      steps.forEach(function (li, i) {
        var top = li.getBoundingClientRect().top, next = steps[i + 1];
        li.classList.toggle('is-done', top + dot / 2 <= line);
        if (next) {
          var from = top + dot, to = next.getBoundingClientRect().top;
          li.style.setProperty('--seg-p', Math.min(1, Math.max(0, (line - from) / (to - from))).toFixed(3));
        }
      });
    };
    var pScroll = function () { if (!pQueued) { pQueued = true; window.requestAnimationFrame(pPaint); } };
    var pSet = function () {
      var on = !pCalm.matches;
      proc.classList.toggle('is-live', on);
      window.removeEventListener('scroll', pScroll); window.removeEventListener('resize', pScroll);
      if (on) {
        window.addEventListener('scroll', pScroll, { passive: true });
        window.addEventListener('resize', pScroll, { passive: true });
        pPaint();
      } else {
        steps.forEach(function (li) { li.classList.remove('is-done'); li.style.removeProperty('--seg-p'); });
      }
    };
    pCalm.addEventListener('change', pSet);
    pSet();
  }

  /* Area map: the Croydon office tooltip (address, phone, email). Opens while the mouse is over the pin, the tooltip
     or Croydon itself; a click or tap on the pin (or Croydon) keeps it open until the next tap, Escape or a click elsewhere.
     Without JS the tooltip simply stays open. */
  var frame = document.querySelector('.map-frame');
  if (frame) {
    var mapPin = frame.querySelector('.map-pin'), tip = document.getElementById('office-tip');
    var croydon = frame.querySelector('.map-office-area'), pinned = false, shutTimer = null;
    var setTip = function (open) {
      tip.classList.toggle('is-open', open);
      mapPin.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    frame.classList.add('is-js');
    setTip(false);
    var near = function (e) { if (e.pointerType === 'mouse') { clearTimeout(shutTimer); setTip(true); } };
    var away = function (e) {
      if (e.pointerType !== 'mouse' || pinned || tip.contains(document.activeElement)) return;
      clearTimeout(shutTimer);
      shutTimer = setTimeout(function () { setTip(false); }, 250);
    };
    var toggle = function () { pinned = !pinned; setTip(pinned); };
    [mapPin, tip, croydon].forEach(function (el) {
      if (!el) return;
      el.addEventListener('pointerenter', near);
      el.addEventListener('pointerleave', away);
    });
    mapPin.addEventListener('click', toggle);
    if (croydon) croydon.addEventListener('click', toggle);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !tip.classList.contains('is-open')) return;
      var inside = tip.contains(document.activeElement);
      pinned = false; setTip(false);
      if (inside) mapPin.focus();
    });
    document.addEventListener('click', function (e) {
      if (pinned && !e.target.closest('.map-pin, .map-tip, .map-office-area')) { pinned = false; setTip(false); }
    });
  }

  /* Action bar (phones and tablets): hidden while the hero button is on screen or still below it, and over the
     Request a Quote section; shown everywhere else. Without JS (or IntersectionObserver) it simply stays shown. */
  var bar = document.querySelector('.action-bar');
  if (bar && 'IntersectionObserver' in window) {
    /* Also hidden while the footer is on screen, so the bar never covers it and the page needs no extra space at the
       bottom for it (Praveen, 6 Dec: the old body padding left a blank strip under the footer). */
    var heroBtn = document.querySelector('.hero-actions .btn'), quoteSec = document.getElementById('quote'), footer = document.querySelector('.site-footer');
    var atHero = !!heroBtn, atQuote = false, atFooter = false;
    var setBar = function () { var hide = atHero || atQuote || atFooter; bar.classList.toggle('is-hidden', hide); bar.inert = hide; };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.target === heroBtn) atHero = e.isIntersecting || e.boundingClientRect.top > 0;
        else if (e.target === footer) atFooter = e.isIntersecting;
        else atQuote = e.isIntersecting;
      });
      setBar();
    });
    if (heroBtn) io.observe(heroBtn);
    if (quoteSec) io.observe(quoteSec);
    if (footer) io.observe(footer);
    setBar();
  }

  /* Entrance animations (Praveen, 5 Dec: subtle). Marks the parts of every section below the hero; each fades in and
     rises once as it comes on screen, 80ms apart within a group. Two-column sections: left half from the left, right
     half from the right (from 64em, set in CSS). The head script only adds .reveal-on when motion is allowed. */
  window.lenioReveal = true;
  var root = document.documentElement;
  if (root.classList.contains('reveal-on')) {
    var REVEAL_STEP = 80, REVEAL_MAX = 6;
    var mark = function (sel, how) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (el.closest('.hero-c') || el.closest('.loop-clone') || el.closest('[data-reveal]') || el.querySelector('[data-reveal]')) return;
        el.setAttribute('data-reveal', how);
      });
    };
    /* halves first, so their insides move with them. Phones: the projects swipe row comes in as one piece */
    [['.who-photo', 'left'], ['.who-photo + div', 'right'], ['.why-choose-intro', 'left'], ['.choose-list', 'right'],
     ['.process-intro', 'left'], ['.process', 'right'], ['.areas-copy > :not(.areas-bg)', 'left'], ['.areas-bg', 'right'],
     ['.faq-main', 'left'], ['.portfolio-card', 'right'], ['.team-intro', 'left'], ['.team-case', 'right'], ['.work-main', 'left'], ['.work-sectors', 'right'], ['.quote-panel', 'left'], ['.quote-form', 'right']
    ].forEach(function (pair) { mark(pair[0], pair[1]); });
    ['.section-head > *', '.points-list > li', '.points-note', '.why-grid > *', '.svc-stack > li', '.rv-wall', '.rv-stats',
     '.rv-faces', '.rv-link', '.guide > li', '.guide-note', '.rv-row > li', '.why-svc > li', '.clients > li', '.cta-panel', window.matchMedia('(min-width:48em)').matches ? '.grid-projects > *' : '.grid-projects', '.more'
    ].forEach(function (sel) { mark(sel, 'up'); });

    var done = function (el) {
      el.removeAttribute('data-reveal'); el.classList.remove('is-in'); el.style.removeProperty('--reveal-delay');
    };
    var revealWatch = new IntersectionObserver(function (entries) {
      var shown = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      shown.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
      shown.forEach(function (el, i) {
        var wait = Math.min(i, REVEAL_MAX) * REVEAL_STEP;
        revealWatch.unobserve(el);
        el.style.setProperty('--reveal-delay', wait + 'ms');
        el.classList.add('is-in');
        var finish = function (e) { if (!e || e.target === el) { el.removeEventListener('transitionend', finish); done(el); } };
        el.addEventListener('transitionend', finish);
        setTimeout(finish, wait + 1000);  /* in case the transition never runs (hidden tab) */
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { revealWatch.observe(el); });
  }

  /* Smooth wheel scrolling on desktop (Praveen, 5 Dec): Lenis, loaded only for a mouse or trackpad and never with
     reduced motion. Phones keep their own touch scrolling. In-page links glide too, stopping below the header. */
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (finePointer && !calm && SELF && SELF.src) {
    var lib = document.createElement('script');
    lib.src = SELF.src.replace(/site\.js(\?.*)?$/, 'vendor/lenis.min.js');
    lib.onload = function () {
      if (!window.Lenis) return;
      var lenis = window.lenioLenis = new window.Lenis({ autoRaf: true, lerp: 0.1 });
      document.addEventListener('click', function (e) {
        var a = e.target.closest('a[href^="#"]');
        if (!a || e.defaultPrevented || a.classList.contains('skip') || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        var id = a.getAttribute('href'), target = id.length > 1 && document.getElementById(id.slice(1));
        if (!target) return;
        e.preventDefault();
        var hdr = document.querySelector('.site-header');
        /* a part still waiting for its entrance sits a little lower (translateY); aim for where it will settle */
        var lift = window.DOMMatrixReadOnly ? new DOMMatrixReadOnly(getComputedStyle(target).transform).m42 : 0;
        /* a section lands flush with the top (the header hides on the way down; its own padding gives the space); anything else clears the header */
        var gap = target.tagName === 'SECTION' ? 0 : (hdr ? hdr.offsetHeight : 0) + 16;
        lenis.scrollTo(target, { offset: -gap - lift });
        if (history.pushState) history.pushState(null, '', id);
      });
    };
    document.head.appendChild(lib);
  }

  /* Back to top (Praveen, 5 Dec): appears once the page has scrolled about one screen, glides back to the top.
     Hidden and out of the tab order until then. Without scripts it stays hidden. */
  var toTop = document.querySelector('.to-top');
  if (toTop) {
    toTop.hidden = false;
    var topTick = false;
    var setTop = function () {
      topTick = false;
      var on = window.scrollY > window.innerHeight;
      toTop.classList.toggle('is-shown', on);
      toTop.inert = !on;
    };
    window.addEventListener('scroll', function () { if (!topTick) { topTick = true; window.requestAnimationFrame(setTop); } }, { passive: true });
    setTop();
    toTop.addEventListener('click', function () {
      if (window.lenioLenis) window.lenioLenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      var logo = document.querySelector('.site-header a');
      if (logo) logo.focus({ preventScroll: true });  /* keyboard users carry on from the top of the page */
    });
  }

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
