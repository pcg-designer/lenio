(function () {
  var SELF = document.currentScript;

  document.querySelectorAll('.tile img, .page-hero-media img').forEach(function (img) {
    var shown = function () { img.classList.add('is-loaded'); };
    if (img.complete && img.naturalWidth) shown(); else { img.addEventListener('load', shown); img.addEventListener('error', shown); }
  });
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('site-nav');
  var wide = window.matchMedia('(min-width:64em)');
  var backdrop = document.querySelector('.nav-backdrop'), closeBtn = nav && nav.querySelector('.nav-close'), fadeT;

  function setMenu(open) {
    if (!btn || !nav) return;
    var was = nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.documentElement.classList.toggle('nav-locked', open && !wide.matches);
    if (backdrop) {
      clearTimeout(fadeT);
      if (open) { backdrop.hidden = false; requestAnimationFrame(function () { backdrop.classList.add('is-on'); }); }
      else { backdrop.classList.remove('is-on'); fadeT = setTimeout(function () { backdrop.hidden = true; }, 260); }
    }
    if (open && !was && closeBtn) closeBtn.focus({ preventScroll: true });
    if (!open && was && nav.contains(document.activeElement)) btn.focus({ preventScroll: true });
  }
  if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false); });
  if (backdrop) backdrop.addEventListener('click', function () { setMenu(false); });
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

  var megas = Array.prototype.slice.call(document.querySelectorAll('.has-mega'));
  function setMega(li, open) {
    li.classList.toggle('is-open', open);
    li.querySelector('.mega-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function shutMegas(keep) { megas.forEach(function (li) { if (li !== keep && li.classList.contains('is-open')) setMega(li, false); }); }
  megas.forEach(function (li) {
    li.querySelector('.mega-btn').addEventListener('click', function () {
      var open = !li.classList.contains('is-open');
      shutMegas(li); setMega(li, open);
    });
    li.addEventListener('focusout', function (e) { if (wide.matches && e.relatedTarget && !li.contains(e.relatedTarget)) setMega(li, false); });
  });
  if (megas.length) {
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      megas.forEach(function (li) {
        if (!li.classList.contains('is-open')) return;
        setMega(li, false);
        if (li.contains(document.activeElement)) li.querySelector('.mega-btn').focus();
      });
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.has-mega')) shutMegas(null); });
    wide.addEventListener('change', function () { shutMegas(null); });
  }

  var header = document.querySelector('.site-header'), topbar = document.querySelector('.topbar');
  if (header) {
    var lastY = window.scrollY, ticking = false, NUDGE = 8, keepHeader = document.body.classList.contains('page-post');
    var show = function () { header.classList.remove('is-hidden'); };
    var update = function () {
      ticking = false;
      var y = Math.max(0, window.scrollY), moved = y - lastY;
      header.classList.toggle('is-stuck', y > (topbar ? topbar.offsetHeight : 0));
      if (window.lenioHold > Date.now()) { show(); lastY = y; return; }
      if (keepHeader) { lastY = y; return; }
      var past = y > (topbar ? topbar.offsetHeight : 0) + header.offsetHeight;
      if (!past) { show(); lastY = y; return; }
      if (Math.abs(moved) < NUDGE) return;
      var busy = (nav && nav.classList.contains('is-open')) || header.contains(document.activeElement) || !!header.querySelector('.has-mega.is-open');
      if (moved > 0 && !busy) header.classList.add('is-hidden'); else if (moved < 0) show();
      lastY = y;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    header.addEventListener('focusin', show);
    update();
  }

  var SLIDE_GLIDE_MS = 700, SLIDE_STEP_MS = 3500, SLIDE_REST_MS = 6000;
  var slideStill = window.matchMedia('(prefers-reduced-motion: reduce)');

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
        var shown = function () { im.classList.add('is-loaded'); };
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
          row.dispatchEvent(new Event('pointerdown'));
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
    return x.classList.contains('tile-end') - y.classList.contains('tile-end');
  }));
  if (document.querySelector('.grid-projects')) loopRow(document.querySelector('.grid-projects'), Array.prototype.slice.call(document.querySelectorAll('.grid-projects > .project')));
  autoSlide(mosaic, '.tile-label', phoneOnly);
  autoSlide(document.querySelector('.grid-projects'), '.project', window.matchMedia('(max-width:63.99em)'));
  var projectRow = document.querySelector('.grid-projects');
  if (projectRow) addDots(projectRow, Array.prototype.slice.call(projectRow.querySelectorAll('.project:not(.loop-clone)')), 'dots-projects', 'Choose a project', true);

  if (mosaic && window.IntersectionObserver) {
    new IntersectionObserver(function (e) { mosaic.classList.toggle('is-paused', !e[0].isIntersecting); }).observe(mosaic);
  }

  var rvOpen = function (card, open) {
    card.querySelector('.rv-quote').classList.toggle('is-short', !open);
    var t = card.querySelector('.rv-toggle');
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
    t.textContent = open ? 'Read less' : 'Read more';
  };
  document.querySelectorAll('.rv-card .rv-toggle').forEach(function (t) { t.hidden = false; rvOpen(t.closest('.rv-card'), false); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('.rv-toggle'); if (!t) return;
    var card = t.closest('.rv-card'), open = t.getAttribute('aria-expanded') !== 'true';
    var id = card.getAttribute('data-rv'), wallOf = card.closest('.rv-wall');
    (id && wallOf ? wallOf.querySelectorAll('.rv-card[data-rv="' + id + '"]') : [card]).forEach(function (c) { rvOpen(c, open); });
  });

  var wall = document.querySelector('.rv-wall');
  if (wall && window.IntersectionObserver) {
    var big = window.matchMedia('(min-width:64em)'), quiet = window.matchMedia('(prefers-reduced-motion: reduce)');
    var seen = false, restTill = 0, tick = null;
    wall.querySelectorAll('.rv-card').forEach(function (card, i) { card.setAttribute('data-rv', i); });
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

  var jy = document.querySelector('.journey');
  if (jy) {
    var jList = jy.querySelector('.journey-steps'), jItems = Array.prototype.slice.call(jList.children);
    var jNodes = jItems.map(function (li) { return li.querySelector('.journey-node'); });
    var NS = 'http://www.w3.org/2000/svg';
    var jSvg = document.createElementNS(NS, 'svg'), jPath = document.createElementNS(NS, 'path');
    jSvg.setAttribute('class', 'journey-path'); jSvg.setAttribute('aria-hidden', 'true'); jSvg.setAttribute('focusable', 'false');
    jSvg.appendChild(jPath);
    var jBall = document.createElement('span'); jBall.className = 'journey-ball'; jBall.setAttribute('aria-hidden', 'true');
    jy.insertBefore(jBall, jList); jy.insertBefore(jSvg, jBall);
    var jAt = [];
    var jDraw = function () {
      var box = jy.getBoundingClientRect(), lb = jList.getBoundingClientRect();
      var ox = box.left + jy.clientLeft, oy = box.top + jy.clientTop, L = lb.left - ox, R = lb.right - ox;
      var pts = jNodes.map(function (n) { var r = n.getBoundingClientRect(); return { x: r.left + r.width / 2 - ox, y: r.top + r.height / 2 - oy }; });
      var snake = pts.length > 1 && Math.abs(pts[0].y - pts[1].y) < 2;
      var f = function (v) { return Math.round(v * 10) / 10; };
      var d = 'M' + f(pts[0].x) + ' ' + f(pts[0].y);
      for (var i = 1; i < pts.length; i++) {
        var q = pts[i - 1], p = pts[i];
        if (!snake || Math.abs(p.y - q.y) < 2) { d += ' L' + f(p.x) + ' ' + f(p.y); continue; }
        var right = q.x > (L + R) / 2, X = right ? R : L, s = right ? 1 : -1, r = Math.min((p.y - q.y) / 2, Math.abs(X - q.x));
        d += ' L' + f(X - s * r) + ' ' + f(q.y) + ' Q' + f(X) + ' ' + f(q.y) + ' ' + f(X) + ' ' + f(q.y + r) +
             ' L' + f(X) + ' ' + f(p.y - r) + ' Q' + f(X) + ' ' + f(p.y) + ' ' + f(X - s * r) + ' ' + f(p.y) + ' L' + f(p.x) + ' ' + f(p.y);
      }
      jPath.setAttribute('d', d);
      jBall.style.offsetPath = 'path("' + d + '")';
      var len = jPath.getTotalLength(), N = 240, samples = [];
      for (var k = 0; k <= N; k++) samples.push(jPath.getPointAtLength(len * k / N));
      jAt = pts.map(function (pt) {
        var best = 0, bd = Infinity;
        samples.forEach(function (s, k) { var dd = (s.x - pt.x) * (s.x - pt.x) + (s.y - pt.y) * (s.y - pt.y); if (dd < bd) { bd = dd; best = k; } });
        return best / N;
      });
    };
    jDraw();
    if (window.ResizeObserver) new ResizeObserver(jDraw).observe(jy);
    var jCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!jCalm && window.IntersectionObserver && jBall.animate && 'offsetPath' in jBall.style) {
      jList.classList.add('is-armed');
      var jRun = function () {
        var ms = parseFloat(getComputedStyle(jy).getPropertyValue('--dur-journey-run')) * 1000 || 4200;
        var run = jBall.animate([{ offsetDistance: '0%' }, { offsetDistance: '100%' }], { duration: ms, easing: 'linear', fill: 'forwards' });
        jBall.classList.add('is-moving');
        var tick = function () {
          var t = Math.min(1, (run.currentTime || 0) / ms);
          jItems.forEach(function (li, i) { if (jAt[i] <= t + 0.005) li.classList.add('is-lit'); });
          if (run.playState === 'running') window.requestAnimationFrame(tick);
        };
        window.requestAnimationFrame(tick);
        run.onfinish = function () {
          jItems.forEach(function (li) { li.classList.add('is-lit'); });
          jBall.classList.remove('is-moving');
          window.setTimeout(function () { jList.classList.add('is-done'); }, 600);
        };
      };
      var jSeen = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { jSeen.disconnect(); jRun(); }
      }, { threshold: 0.25, rootMargin: '0px 0px -15% 0px' });
      jSeen.observe(jList);
    }
  }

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

  var bar = document.querySelector('.action-bar');
  if (bar && 'IntersectionObserver' in window) {

    var heroBtn = document.querySelector('.hero-c .hero-actions .btn'),
         quoteSec = document.getElementById('quote'), footer = document.querySelector('.site-footer');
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

    [['.who-photo', 'left'], ['.who-photo + div', 'right'], ['.why-choose-intro', 'left'], ['.choose-list', 'right'],
     ['.process-intro', 'left'], ['.process', 'right'], ['.areas-copy > :not(.areas-bg)', 'left'], ['.areas-bg', 'right'],
     ['.faq-main', 'left'], ['.portfolio-card', 'right'], ['.team-intro', 'left'], ['.team-case', 'right'], ['.work-main', 'left'], ['.work-sectors', 'right'], ['.quote-panel', 'left'], ['.quote-form', 'right'], ['.project-brief > .what-copy', 'left'], ['.project-card', 'right']
    ].forEach(function (pair) { mark(pair[0], pair[1]); });
    ['.section-head > *', '.points-list > li', '.points-note', '.why-grid > *', '.svc-stack > li', '.rv-wall', '.rv-stats',
     '.rv-faces', '.rv-link', '.guide > li', '.guide-note', '.rv-row > li', '.why-svc > li', '.clients > li', '.cta-panel', '.sheets > li', '.site-photos > li', window.matchMedia('(min-width:48em)').matches ? '.grid-projects > *' : '.grid-projects', '.more'
    ].forEach(function (sel) { mark(sel, 'up'); });

    var STILL = '.page-hero, .hero-c, .project-hero, .crumbs, .post-head, .post-feature, .answer-box, .post-side, .loop-clone, .journey';
    var place = function (el, how) {
      if (el.matches(STILL) || el.closest(STILL) || el.closest('[data-reveal]') || el.querySelector('[data-reveal]') ||
          el.matches('hr, script, template') || !el.offsetHeight) return;
      if (el.matches('ul, ol')) {
        var cards = [].filter.call(el.children, function (li) { return li.tagName === 'LI' && li.offsetHeight > 80; });
        if (cards.length > 1 && cards.length === el.children.length) { cards.forEach(function (li) { place(li, 'up'); }); return; }
      }
      el.setAttribute('data-reveal', how);
    };
    document.querySelectorAll('main .post-body > *').forEach(function (el) { place(el, 'up'); });
    document.querySelectorAll('main ul, main ol').forEach(function (list) {
      var cards = [].filter.call(list.children, function (li) { return li.offsetHeight > 80; });
      if (cards.length > 1 && cards.length === list.children.length) place(list, 'up');
    });
    document.querySelectorAll('main .split').forEach(function (split) {
      if (split.closest(STILL) || split.closest('[data-reveal]')) return;
      var halves = [].filter.call(split.children, function (c) { return c.offsetHeight; });
      if (halves.length === 2) { place(halves[0], 'left'); place(halves[1], 'right'); }
    });
    document.querySelectorAll('main .container > *').forEach(function (el) {
      if (el.matches('.split') && el.querySelector('[data-reveal]')) return;
      place(el, 'up');
    });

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
        setTimeout(finish, wait + 1000);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { revealWatch.observe(el); });
  }

  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (finePointer && !calm && SELF && SELF.src) {
    var lib = document.createElement('script');
    lib.src = SELF.src.replace(/site\.js(\?.*)?$/, 'vendor/lenis.min.js');
    lib.onload = function () {
      if (!window.Lenis) return;
      var lenis = window.lenioLenis = new window.Lenis({ autoRaf: true, lerp: 0.1 });
    };
    document.head.appendChild(lib);
  }

  var anchorProbe = document.createElement('div');
  anchorProbe.style.cssText = 'position:absolute;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:var(--anchor-top)';
  document.body.appendChild(anchorProbe);
  var landOf = function (t) {
    var el = t;
    while ((el.tagName === 'SECTION' || el.classList.contains('container')) && el.children.length) {
      var kid = Array.prototype.filter.call(el.children, function (c) { return c.tagName !== 'HR' && !c.classList.contains('visually-hidden') && c.getClientRects().length; })[0];
      if (!kid) break;
      el = kid;
    }
    return el;
  };
  var anchorY = function (t) {
    var land = landOf(t), lift = 0;

    if (window.DOMMatrixReadOnly) for (var n = land; n && n !== document.body; n = n.parentElement) lift += new DOMMatrixReadOnly(getComputedStyle(n).transform).m42;
    return Math.max(0, land.getBoundingClientRect().top + window.scrollY - lift - anchorProbe.offsetHeight);
  };
  var endArrival = function () {};
  var goTo = function (t, glide, settling) {
    if (!settling) endArrival();
    window.lenioHold = Date.now() + 1600;
    if (header) header.classList.remove('is-hidden');
    var y = anchorY(t);
    if (window.lenioLenis) window.lenioLenis.scrollTo(y, { immediate: !glide });
    else window.scrollTo({ top: y, behavior: glide && !calm ? 'smooth' : 'instant' });
  };
  var targetOf = function (hash) {
    if (!hash || hash.length < 2) return null;
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); } catch (err) { return null; }
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || a.classList.contains('skip') || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    if (a.pathname !== location.pathname || a.search !== location.search || a.host !== location.host) return;
    var t = targetOf(a.hash);
    if (!t) return;
    e.preventDefault();
    goTo(t, true);
    if (history.pushState && location.hash !== a.hash) history.pushState(null, '', a.hash);
  });
  window.addEventListener('popstate', function () { var t = targetOf(location.hash); if (t) goTo(t, true); });
  window.addEventListener('hashchange', function () { var t = targetOf(location.hash); if (t) goTo(t, false); });
  var arrival = targetOf(location.hash);
  if (arrival) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    var settled = false;
    var arrive = function () { if (!settled) goTo(arrival, false, true); };
    if (document.readyState === 'complete') arrive(); else window.addEventListener('load', arrive);

    var stopArrive = endArrival = function () {
      settled = true;
      if (pageSize) pageSize.disconnect();
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.removeEventListener(ev, stopArrive, true); });
    };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, stopArrive, { capture: true, passive: true }); });
    var pageSize = window.ResizeObserver ? new ResizeObserver(function () { arrive(); }) : null;
    if (pageSize) pageSize.observe(document.body);
    setTimeout(arrive, 600);
    setTimeout(function () { arrive(); stopArrive(); }, 3000);
  }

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
      if (logo) logo.focus({ preventScroll: true });
    });
  }

  if (window.HTMLDialogElement && SELF && SELF.src) {
    var root = SELF.src.replace(/assets\/js\/site\.js(\?.*)?$/, '');
    var FORM_ID = 'lenio-quote';
    var CHECKS = {
      first_name: function (v) { return v ? '' : 'Enter your first name.'; },
      last_name: function (v) { return v ? '' : 'Enter your last name.'; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter an email address, such as name@example.com.'; },
      phone: function (v) { return v.replace(/\D/g, '').length >= 10 ? '' : 'Enter a phone number with at least 10 digits, such as 020 4558 8272.'; },
      service: function (v) { return v ? '' : 'Choose how we can help.'; },
      message: function (v) { return v.length >= 10 ? '' : 'Tell us a little about your project (at least 10 characters).'; }
    };
    var SERVICES = ['Structural Design', 'Structural Survey', 'Party Wall Survey', 'Rebar Detailing', 'Not sure yet'];
    var req = ' <span class="req" aria-hidden="true">*</span>';

    var formHTML = function (p, cls, title) {
      return '<form class="' + cls + '" name="' + FORM_ID + '" data-form="' + FORM_ID + '" novalidate>' +
        (title ? '<p class="quote-form-title full">' + title + '</p>' : '') +
        '<div class="field"><label for="' + p + '-first">First Name' + req + '</label><input class="input" id="' + p + '-first" name="first_name" autocomplete="given-name" maxlength="60" required></div>' +
        '<div class="field"><label for="' + p + '-last">Last Name' + req + '</label><input class="input" id="' + p + '-last" name="last_name" autocomplete="family-name" maxlength="60" required></div>' +
        '<div class="field"><label for="' + p + '-email">Email Address' + req + '</label><input class="input" id="' + p + '-email" name="email" type="email" autocomplete="email" spellcheck="false" maxlength="150" required></div>' +
        '<div class="field"><label for="' + p + '-phone">Phone Number' + req + '</label><input class="input" id="' + p + '-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="30" required></div>' +
        '<div class="field full"><label for="' + p + '-service">How Can We Help You?' + req + '</label><select class="input" id="' + p + '-service" name="service" required><option value="">Choose a service</option>' +
          SERVICES.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></div>' +
        '<div class="field full"><label for="' + p + '-message">Share Project Details' + req + '</label><textarea class="input" id="' + p + '-message" name="message" maxlength="3000" required></textarea></div>' +
        '<div class="visually-hidden" aria-hidden="true"><label for="' + p + '-website">Leave this empty</label><input id="' + p + '-website" name="website" tabindex="-1" autocomplete="off"></div>' +
        '<p class="form-error full" role="alert" hidden></p>' +
        '<div class="full quote-submit"><button class="btn btn-primary form-send" type="submit">Request a Quote</button>' +
          '<p class="note">Fields marked <span class="req">*</span> are required. We use your details only to reply to this request. <a href="' + root + 'privacy-policy/">Privacy policy</a></p></div>' +
      '</form>';
    };
    var doneHTML = '<div class="form-done" role="status" tabindex="-1" hidden>' +
        '<span class="form-done-icon"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>' +
        '<p class="form-done-title">Your form has been submitted successfully.</p>' +
        '<p class="form-done-text">Our expert team will get back to you shortly.</p>' +
      '</div>';
    var showError = function (input, text) {
      var id = input.id + '-error', el = document.getElementById(id);
      if (!text) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); if (el) el.remove(); return; }
      if (!el) { el = document.createElement('p'); el.className = 'field-error'; el.id = id; input.parentNode.appendChild(el); }
      el.textContent = text;
      input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', id);
    };

    var mountForm = function (form, placement, onSent) {
      var err = form.querySelector('.form-error'), send = form.querySelector('.form-send');
      var check = function (input) { var t = CHECKS[input.name](input.value.trim()); showError(input, t); return !t; };
      Object.keys(CHECKS).forEach(function (n) {
        var input = form.elements[n];
        input.addEventListener('blur', function () { if (input.value.trim()) check(input); });
        input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', function () { if (input.getAttribute('aria-invalid')) check(input); });
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        err.hidden = true;
        var bad = Object.keys(CHECKS).map(function (n) { return form.elements[n]; }).filter(function (input) { return !check(input); });
        if (bad.length) { bad[0].focus(); return; }
        send.disabled = true; send.textContent = 'Sending…';
        var data = new FormData(form);
        data.append('form_id', FORM_ID); data.append('placement', placement); data.append('page', location.pathname);
        fetch(root + 'api/quote.php', { method: 'POST', body: data, headers: { Accept: 'application/json' } })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw j; }); })
          .then(function () { onSent(); })
          .catch(function (j) {
            send.disabled = false; send.textContent = 'Request a Quote';
            err.textContent = (j && j.error) || 'Your request could not be sent. Please try again, or call us on ';
            if (!(j && j.error)) { var tel = document.createElement('a'); tel.href = 'tel:+442045588272'; tel.textContent = '+44 20 4558 8272'; err.appendChild(tel); err.appendChild(document.createTextNode('.')); }
            err.hidden = false;
          });
      });
      return {
        reset: function () {
          form.reset(); err.hidden = true; send.disabled = false; send.textContent = 'Request a Quote';
          Object.keys(CHECKS).forEach(function (n) { showError(form.elements[n], ''); });
        }
      };
    };

    document.querySelectorAll('[data-quote-form]').forEach(function (slot, i) {
      slot.innerHTML = formHTML('qf' + (i || ''), 'form quote-form', slot.getAttribute('data-title')) + doneHTML;
      var form = slot.querySelector('form'), done = slot.querySelector('.form-done');
      slot.classList.add('is-live');
      mountForm(form, 'page', function () { form.hidden = true; done.hidden = false; done.focus(); });
    });

    var ICON_X = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    var modal = document.createElement('dialog');
    modal.className = 'quote-modal';
    modal.setAttribute('aria-labelledby', 'qm-title');
    modal.innerHTML =
      '<div class="qm-in">' +
        '<div class="qm-media">' +
          '<figure class="qm-ba">' +
            '<img src="' + root + 'assets/img/quote/stanley-park-road-before-square.webp" width="768" height="768" alt="Before: the back of a bungalow at Stanley Park Road, SM5, with an old timber pergola over the patio" loading="lazy" decoding="async">' +
            '<span class="qm-tag">Before</span>' +
            '<div class="qm-ba-after">' +
              '<img src="' + root + 'assets/img/quote/stanley-park-road-after-square.webp" width="768" height="768" alt="After: the new extension at Stanley Park Road, SM5, its blockwork walls and roof joists built to the Lenio structural design" loading="lazy" decoding="async">' +
              '<span class="qm-tag">After</span>' +
            '</div>' +
            '<span class="qm-ba-line" aria-hidden="true"></span>' +
            '<span class="qm-ba-handle" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></span>' +
            '<input class="qm-ba-range" type="range" min="0" max="100" value="50" aria-label="Compare the before and after photos: move left to see more of the after photo">' +
          '</figure>' +
        '</div>' +
        '<div class="qm-body">' +
          '<button class="qm-close" type="button" aria-label="Close">' + ICON_X + '</button>' +
          '<div class="qm-step">' +
            '<h2 class="qm-title" id="qm-title">Request a Quote</h2>' +
            '<p class="qm-lead">Get a fixed, no‑obligation quote for your project.</p>' +
            formHTML('qm', 'quote-form qm-form', '') +
          '</div>' +
          doneHTML +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    var qStep = modal.querySelector('.qm-step'), qDone = modal.querySelector('.form-done'), qTimer = null;
    var qForm = modal.querySelector('form');
    var qApi = mountForm(qForm, 'popup', function () {
      qStep.hidden = true; qDone.hidden = false; qDone.focus();
      qTimer = setTimeout(function () { modal.close(); }, 6000);
    });
    var reset = function () { clearTimeout(qTimer); qApi.reset(); qStep.hidden = false; qDone.hidden = true; };

    var ba = modal.querySelector('.qm-ba'), baRange = modal.querySelector('.qm-ba-range'), baRaf = 0;
    var baSet = function (v) { ba.style.setProperty('--pos', v + '%'); };
    var baStop = function () { cancelAnimationFrame(baRaf); baRaf = 0; };
    var baEase = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var baIntro = function () {
      baStop(); baRange.value = 50;
      if (slideStill.matches || !window.matchMedia('(min-width:64em)').matches) { baSet(50); return; }
      baSet(100);

      var legs = [[500, 100, 100], [1400, 100, 0], [400, 0, 0], [900, 0, 50]], leg = 0, t0 = 0;
      var img = modal.querySelector('.qm-ba-after img');
      var go = function () {
        var step = function (now) {
          if (!t0) t0 = now;
          var L = legs[leg], k = Math.min(1, (now - t0) / L[0]);
          baSet(L[1] + (L[2] - L[1]) * baEase(k));
          if (k < 1) { baRaf = requestAnimationFrame(step); return; }
          leg++; t0 = now;
          if (leg < legs.length) baRaf = requestAnimationFrame(step); else baRaf = 0;
        };
        baRaf = requestAnimationFrame(step);
      };
      (img.decode ? img.decode() : Promise.resolve()).then(go, go);
    };
    baRange.addEventListener('input', function () { baStop(); baSet(baRange.value); });
    baRange.addEventListener('pointerdown', baStop);

    var openQuote = function () {
      if (modal.open) return;
      reset();

      modal.querySelectorAll('.qm-ba img').forEach(function (img) { img.loading = 'eager'; });
      modal.showModal();
      baIntro();
      document.documentElement.classList.add('qm-open');
      if (window.lenioLenis) window.lenioLenis.stop();
      qForm.elements.first_name.focus();
    };
    modal.addEventListener('close', function () {
      clearTimeout(qTimer); baStop();
      document.documentElement.classList.remove('qm-open');
      if (window.lenioLenis) window.lenioLenis.start();
    });
    modal.querySelector('.qm-close').addEventListener('click', function () { modal.close(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });

    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a');
      if (!a || modal.contains(a) || a.textContent.trim() !== 'Request a Quote' || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); e.stopPropagation();
      if (btn && btn.getAttribute('aria-expanded') === 'true') setMenu(false);
      openQuote();
    }, true);
  }

  var sheetLists = document.querySelectorAll('[data-sheets]');
  if (sheetLists.length && window.HTMLDialogElement) {
    var SV_ICON = function (d) { return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    var sv = document.createElement('dialog');
    sv.className = 'sheet-viewer';
    sv.setAttribute('aria-labelledby', 'sv-title');
    sv.innerHTML =
      '<div class="sv-bar">' +
        '<p class="sv-title" id="sv-title"></p>' +
        '<span class="sv-count" aria-live="polite"></span>' +
        '<a class="sv-btn sv-open" href="#" target="_blank" rel="noopener" aria-label="Open the full-size drawing (opens in a new tab)">' + SV_ICON('M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5') + '</a>' +
        '<button class="sv-btn sv-close" type="button" aria-label="Close">' + SV_ICON('M6 6l12 12M18 6L6 18') + '</button>' +
      '</div>' +
      '<div class="sv-stage">' +
        '<img alt="" decoding="async">' +
      '</div>' +
        '<button class="sv-btn sv-nav sv-prev" type="button" aria-label="Previous drawing">' + SV_ICON('M15 6l-6 6 6 6') + '</button>' +
        '<button class="sv-btn sv-nav sv-next" type="button" aria-label="Next drawing">' + SV_ICON('M9 6l6 6-6 6') + '</button>';
    document.body.appendChild(sv);
    var svImg = sv.querySelector('.sv-stage img'), svTitle = sv.querySelector('.sv-title'), svCount = sv.querySelector('.sv-count'),
        svOpen = sv.querySelector('.sv-open'), svPrev = sv.querySelector('.sv-prev'), svNext = sv.querySelector('.sv-next');
    var svItems = [], svAt = 0;
    var svShow = function (i) {
      svAt = (i + svItems.length) % svItems.length;
      var a = svItems[svAt], thumb = a.querySelector('img');
      if (thumb && thumb.getAttribute('width')) { svImg.width = thumb.getAttribute('width'); svImg.height = thumb.getAttribute('height'); svImg.style.setProperty('--sv-ratio', svImg.width / svImg.height); }
      svImg.src = a.href; svImg.alt = thumb ? thumb.alt : '';
      svTitle.textContent = svImg.alt;
      svCount.textContent = (svAt + 1) + ' of ' + svItems.length;
      svOpen.href = a.href;
      [svAt + 1, svAt - 1].forEach(function (k) { new Image().src = svItems[(k + svItems.length) % svItems.length].href; });
    };
    var svOne = function () { svPrev.hidden = svNext.hidden = svItems.length < 2; };
    sheetLists.forEach(function (list) {
      var links = [].slice.call(list.querySelectorAll('a.sheet'));
      links.forEach(function (a, i) {
        a.addEventListener('click', function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
          e.preventDefault();
          svItems = links; svOne(); svShow(i);
          sv.showModal();
          sv.querySelector('.sv-close').focus();
          document.documentElement.classList.add('qm-open');
          if (window.lenioLenis) window.lenioLenis.stop();
        });
      });
    });
    svPrev.addEventListener('click', function () { svShow(svAt - 1); });
    svNext.addEventListener('click', function () { svShow(svAt + 1); });
    sv.querySelector('.sv-close').addEventListener('click', function () { sv.close(); });
    sv.addEventListener('click', function (e) { if (e.target === sv) sv.close(); });
    sv.addEventListener('keydown', function (e) {
      if (svItems.length < 2) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); svShow(svAt - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); svShow(svAt + 1); }
    });
    var svX = null;
    sv.querySelector('.sv-stage').addEventListener('pointerdown', function (e) { svX = e.pointerType === 'mouse' ? null : e.clientX; });
    sv.querySelector('.sv-stage').addEventListener('pointerup', function (e) {
      if (svX === null || svItems.length < 2) return;
      var dx = e.clientX - svX; svX = null;
      if (Math.abs(dx) >= 48) svShow(svAt + (dx < 0 ? 1 : -1));
    });
    sv.addEventListener('close', function () {
      document.documentElement.classList.remove('qm-open');
      if (window.lenioLenis) window.lenioLenis.start();
      if (svItems[svAt]) svItems[svAt].focus();
    });
  }

  var filter = document.querySelector('[data-filter]');
  if (filter) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.project-list > [data-type]'));
    var filterStatus = document.querySelector('[data-filter-status]');
    filter.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-show]');
      if (!btn) return;
      var show = btn.getAttribute('data-show'), n = 0;
      filter.querySelectorAll('button[data-show]').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      items.forEach(function (li) {
        var on = show === 'all' || li.getAttribute('data-type').split(' ').indexOf(show) > -1;
        li.hidden = !on;
        if (on) n++;
      });
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (filterStatus) filterStatus.textContent = 'Showing ' + n + (n === 1 ? ' project' : ' projects');
    });

    var want = /^[a-z]+$/.test(new URLSearchParams(location.search).get('type') || '') && new URLSearchParams(location.search).get('type');
    var wantBtn = want && filter.querySelector('button[data-show="' + want + '"]');
    if (wantBtn) wantBtn.click();
  }

  document.querySelectorAll('[data-crack-monitor]').forEach(function (fig) {
    if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    fig.classList.add('cm-ready');
    var btn = fig.querySelector('.cm-toggle');
    if (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () {
        var stop = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', stop ? 'true' : 'false');
        btn.setAttribute('aria-label', stop ? 'Play the animation' : 'Pause the animation');
        fig.classList.toggle('is-stopped', stop);
      });
    }
    new IntersectionObserver(function (es) { fig.classList.toggle('is-on', es[0].isIntersecting); }).observe(fig);
  });

  document.querySelectorAll('[data-copy-link]').forEach(function (btn) {
    var status = btn.parentNode.querySelector('[data-copy-status]');
    btn.addEventListener('click', function () {
      var url = location.href.split('#')[0];
      var done = function () {
        btn.classList.add('is-copied');
        if (status) status.textContent = 'Link copied';
        setTimeout(function () { btn.classList.remove('is-copied'); if (status) status.textContent = ''; }, 2000);
      };
      var fail = function () { if (status) status.textContent = 'Copy failed: copy the address from the browser bar'; };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, fail); else fail();
    });
  });

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
