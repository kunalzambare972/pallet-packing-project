(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Hero title: words rise in one by one ---------- */
  var h1 = $('.hero h1');
  if (h1 && !reduce) {
    var words = h1.textContent.trim().split(/\s+/);
    h1.setAttribute('aria-label', h1.textContent.trim());
    h1.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true" style="--i:' + i + '"><span>' + w + '</span></span>';
    }).join(' ');
    h1.classList.remove('enter');
    h1.classList.add('words');
  }

  /* ---------- Scroll progress and sticky nav ---------- */
  var bar = $('.progress i');
  var nav = $('.stickynav');
  var hero = $('#top');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
      if (nav && hero) nav.classList.toggle('show', scrollY > hero.offsetHeight * 0.7);
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* active link in the sticky nav */
  var navLinks = $$('.stickynav .links a');
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section').forEach(function (s) { secObs.observe(s); });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealSel = '.head, .split > .col, .trio article, .cards .card, .people .card, .tiles .tile, .shot, .results > .col, .quad article, .supporters, .path li, .video-frame, .steps li';
  var revealEls = $$(revealSel);
  if ('IntersectionObserver' in window && !reduce) {
    revealEls.forEach(function (el) {
      el.classList.add('reveal');
      var sibs = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.setProperty('--i', Math.min(sibs, 6));
    });
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revObs.observe(el); });
  }

  /* ---------- Count-up numbers ---------- */
  function fmt(n, dec) {
    return n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  function countUp(el) {
    var to = parseFloat(el.dataset.count);
    var dec = parseInt(el.dataset.dec || '0', 10);
    var pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = pre + fmt(to, dec) + suf; return; }
    var t0 = performance.now(), dur = 1400;
    (function step(t) {
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + fmt(to * e, dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  if ('IntersectionObserver' in window) {
    var cObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { countUp(e.target); cObs.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    $$('[data-count]').forEach(function (el) { cObs.observe(el); });
  }

  /* ---------- Bubbles: grow in when seen ---------- */
  /* ---------- Pointer parallax on the soft colour blobs ---------- */
  if (!reduce) {
    $$('.section').forEach(function (s) {
      s.addEventListener('pointermove', function (ev) {
        var r = s.getBoundingClientRect();
        s.style.setProperty('--px', ((ev.clientX - r.left) / r.width - 0.5).toFixed(3));
        s.style.setProperty('--py', ((ev.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
    });
  }

  /* ---------- Cards: light follows the pointer ---------- */
  $$('.card').forEach(function (c) {
    c.addEventListener('pointermove', function (ev) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
      c.style.setProperty('--my', (ev.clientY - r.top) + 'px');
    });
  });

  /* ---------- A row of pills that cycles while in view and answers clicks ---------- */
  function cycler(list, interval, marks, onSet) {
    if (!list) return;
    var items = $$('li', list);
    var pills = items.map(function (li) { return $('.pill', li); });
    var idx = 0, timer = null, pausedUntil = 0;
    function set(i) {
      idx = i;
      pills.forEach(function (p, k) { p.classList.toggle('on', k === i); });
      if (marks) items.forEach(function (li, k) { li.classList.toggle('done', k < i); });
      if (onSet) onSet(i);
    }
    function tick() {
      if (Date.now() < pausedUntil) return;
      set((idx + 1) % pills.length);
    }
    function start() { if (!timer && !reduce) timer = setInterval(tick, interval); }
    function stop() { clearInterval(timer); timer = null; }
    pills.forEach(function (p, k) {
      p.addEventListener('click', function () { set(k); pausedUntil = Date.now() + 9000; });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { start(); } else { stop(); } });
      }, { threshold: 0.4 }).observe(list);
    }
    set(0);
  }

  /* ---------- Visualiser steps: a carousel with time to read each one ---------- */
  (function () {
    var list = $('.steps'), stage = $('.step-stage'), toggle = $('#steps-toggle');
    if (!list || !stage) return;
    var DWELL = 7500; // each scene animates for about 4.5 s, then holds so the text can be read
    var items = $$('li', list), pills = items.map(function (li) { return $('.pill', li); });
    var scenes = $$('.scene', stage);
    var idx = 0, timer = null, left = DWELL, since = 0, started = false;
    var stopped = reduce, inView = [];
    list.style.setProperty('--dwell', DWELL + 'ms');
    function update() {
      var run = !stopped && inView.length > 0;
      list.classList.toggle('paused', !run);
      if (run && !timer) {
        since = Date.now();
        timer = setTimeout(function () { show(idx + 1); }, left);
      } else if (!run && timer) {
        clearTimeout(timer); timer = null;
        left = Math.max(0, left - (Date.now() - since));
      }
      if (toggle) toggle.textContent = stopped ? 'Play' : 'Pause';
    }
    function show(i) {
      idx = (i + pills.length) % pills.length;
      pills.forEach(function (p, k) { p.classList.remove('on'); scenes[k].classList.remove('on'); });
      void list.offsetWidth; // restart the progress bar and the scene
      pills[idx].classList.add('on'); scenes[idx].classList.add('on');
      items.forEach(function (li, k) { li.classList.toggle('done', k < idx); });
      clearTimeout(timer); timer = null; left = DWELL;
      update();
    }
    pills.forEach(function (p, k) { p.addEventListener('click', function () { show(k); }); });
    if (toggle) toggle.addEventListener('click', function () { stopped = !stopped; update(); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var at = inView.indexOf(e.target);
          if (e.isIntersecting && at < 0) inView.push(e.target);
          if (!e.isIntersecting && at >= 0) inView.splice(at, 1);
        });
        if (!started && inView.length) { started = true; show(0); } else { update(); }
      }, { threshold: 0.25 });
      io.observe(list); io.observe(stage);
    }
    show(0);
  })();

  /* ---------- What comes next: hovering a column lifts its pill ---------- */
  var pathLis = $$('.path li');
  $$('.quad article').forEach(function (a, i) {
    function on() { if (pathLis[i]) pathLis[i].classList.add('hot'); }
    function off() { if (pathLis[i]) pathLis[i].classList.remove('hot'); }
    a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off);
    a.setAttribute('tabindex', '0');
    a.addEventListener('focus', on); a.addEventListener('blur', off);
  });


  /* ---------- Looping 2D animations, running only while on screen ---------- */
  function whenVisible(el, enter, leave) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) enter(); else leave(); });
    }, { threshold: 0.25 }).observe(el);
  }
  function replay(el, period) {
    if (reduce) return;
    var timer = null;
    function run() { el.classList.remove('go', 'out'); void el.offsetWidth; el.classList.add('go'); }
    whenVisible(el, function () {
      if (timer) return;
      run();
      timer = setInterval(function () { el.classList.add('out'); setTimeout(run, 450); }, period);
    }, function () { clearInterval(timer); timer = null; });
  }
  var trio = $('.trio');
  if (trio && !reduce) {
    whenVisible(trio, function () { trio.classList.add('live'); }, function () { trio.classList.remove('live'); });
  }
  $$('.cards .card').forEach(function (c) { replay(c, 5000); });
  var introArt = $('.intro-art');
  if (introArt) replay(introArt, 9500);
  var pack = $('.pack');
  if (pack) replay(pack, 13000);
  /* ---------- Demo video: big play button, and a plain note until the file exists ---------- */
  var video = $('#demo-video'), note = $('#video-note'), play = $('#play');
  if (video) {
    var source = $('source', video);
    var missing = function () { if (note) note.hidden = false; if (play) play.hidden = true; };
    var present = function () { if (note) note.hidden = true; if (play) play.hidden = false; };
    if (source) source.addEventListener('error', missing);
    video.addEventListener('error', missing);
    video.addEventListener('loadedmetadata', present);
    video.addEventListener('play', function () { if (play) play.classList.add('gone'); video.controls = true; });
    video.addEventListener('pause', function () { if (play && !video.ended) play.classList.remove('gone'); });
    video.addEventListener('ended', function () { if (play) play.classList.remove('gone'); });
    if (play) play.addEventListener('click', function () { video.play(); });
    video.controls = false;
    /* the source may have failed before this script ran */
    var check = function () { if (video.networkState === 3 || video.error) missing(); };
    check();
    addEventListener('load', function () { check(); setTimeout(check, 400); });
  }

  /* ---------- Gallery lightbox ---------- */
  var shots = $$('.shot');
  if (shots.length && typeof HTMLDialogElement === 'function') {
    var dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('aria-label', 'Larger view');
    dlg.innerHTML = '<button class="lb-close" type="button" aria-label="Close">&times;</button>' +
      '<button class="lb-nav prev" type="button" aria-label="Previous">&#8249;</button>' +
      '<img alt=""><button class="lb-nav next" type="button" aria-label="Next">&#8250;</button>';
    document.body.appendChild(dlg);
    var big = $('img', dlg), cur = 0;
    var show = function (i) {
      cur = (i + shots.length) % shots.length;
      var src = $('img', shots[cur]);
      big.src = src.currentSrc || src.src; big.alt = src.alt;
    };
    var open = function (i) { show(i); if (!dlg.open) dlg.showModal(); };
    shots.forEach(function (s, i) {
      s.addEventListener('click', function () { open(i); });
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
    });
    $('.lb-close', dlg).addEventListener('click', function () { dlg.close(); });
    $('.prev', dlg).addEventListener('click', function () { show(cur - 1); });
    $('.next', dlg).addEventListener('click', function () { show(cur + 1); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
  }
})();
