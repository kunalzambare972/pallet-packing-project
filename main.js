(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Dark / Light theme toggle ---------- */
  (function () {
    var root = document.documentElement;
    var meta = $('meta[name="theme-color"]');
    var btns = $$('[data-theme-toggle]');
    var themeLogos = $$('img[data-light][data-dark]');
    function apply(theme) {
      root.setAttribute('data-theme', theme);
      if (meta) meta.setAttribute('content', theme === 'dark' ? '#2c3138' : '#d0d8de');
      themeLogos.forEach(function (img) {
        var nextSrc = img.getAttribute('data-' + theme);
        if (nextSrc && img.getAttribute('src') !== nextSrc) img.setAttribute('src', nextSrc);
      });
      var next = theme === 'dark' ? 'Light' : 'Dark';
      btns.forEach(function (b) {
        var lbl = $('.t-lbl', b);
        if (lbl) lbl.textContent = next;
        b.setAttribute('aria-label', 'Switch to ' + next.toLowerCase() + ' theme');
        b.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      });
    }
    var initial = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    apply(initial);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var cur = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        var next = cur === 'dark' ? 'light' : 'dark';
        apply(next);
        try { localStorage.setItem('theme', next); } catch (e) {}
      });
    });
  })();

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
  var backTop = $('#back-top');
  var hero = $('#top');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - innerHeight;
      var showFloat = hero ? scrollY > hero.offsetHeight * 0.7 : scrollY > 300;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
      if (nav) nav.classList.toggle('show', showFloat);
      if (backTop) backTop.classList.toggle('show', showFloat);
      ticking = false;
    });
  }
  if (backTop) {
    backTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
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

  /* ---------- Pointer parallax + always-moving slow random gradient background ---------- */
  (function () {
    var sections = $$('.section');
    sections.forEach(function (s) {
      if (!$('.bg-orb', s)) {
        var orb = document.createElement('span');
        orb.className = 'bg-orb';
        orb.setAttribute('aria-hidden', 'true');
        s.insertBefore(orb, s.firstChild);
      }
      if (!reduce) {
        s.addEventListener('pointermove', function (ev) {
          var r = s.getBoundingClientRect();
          s.style.setProperty('--px', ((ev.clientX - r.left) / r.width - 0.5).toFixed(3));
          s.style.setProperty('--py', ((ev.clientY - r.top) / r.height - 0.5).toFixed(3));
        });
      }
    });
    if (reduce || !sections.length) return;

    function rand(min, max) { return min + Math.random() * (max - min); }
    function makeOrb(rx, ry) {
      return {
        x: rand(-rx, rx), y: rand(-ry, ry), s: rand(0.94, 1.12),
        vx: 0, vy: 0, vs: 0,
        tx: rand(-rx, rx), ty: rand(-ry, ry), ts: rand(0.92, 1.16),
        ttl: rand(4, 10), rx: rx, ry: ry
      };
    }
    var state = sections.map(function (s) {
      return {
        el: s,
        visible: true,
        orbs: [makeOrb(15, 13), makeOrb(15, 13), makeOrb(18, 15)]
      };
    });

    if ('IntersectionObserver' in window) {
      var bgObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          for (var i = 0; i < state.length; i++) {
            if (state[i].el === e.target) { state[i].visible = e.isIntersecting; break; }
          }
        });
      }, { rootMargin: '120px 0px' });
      sections.forEach(function (s) { bgObs.observe(s); });
    }

    var last = performance.now();
    function tick(now) {
      var dt = Math.min(0.06, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!document.hidden) {
        for (var i = 0; i < state.length; i++) {
          var st = state[i];
          if (!st.visible) continue;
          for (var k = 0; k < 3; k++) {
            var o = st.orbs[k];
            o.ttl -= dt;
            var dx = o.tx - o.x, dy = o.ty - o.y;
            if (o.ttl <= 0 || (dx * dx + dy * dy) < 4) {
              o.tx = rand(-o.rx, o.rx);
              o.ty = rand(-o.ry, o.ry);
              o.ts = rand(0.92, 1.16);
              o.ttl = rand(6, 13);
            }
            var dvx = (o.tx - o.x) * 0.22;
            var dvy = (o.ty - o.y) * 0.22;
            var dvs = (o.ts - o.s) * 0.25;
            o.vx += (dvx - o.vx) * Math.min(1, dt * 0.9);
            o.vy += (dvy - o.vy) * Math.min(1, dt * 0.9);
            o.vs += (dvs - o.vs) * Math.min(1, dt * 0.9);
            o.x += o.vx * dt;
            o.y += o.vy * dt;
            o.s += o.vs * dt;
            var idx = k + 1;
            st.el.style.setProperty('--g' + idx + 'x', o.x.toFixed(2) + 'vw');
            st.el.style.setProperty('--g' + idx + 'y', o.y.toFixed(2) + 'vh');
            st.el.style.setProperty('--g' + idx + 's', o.s.toFixed(3));
          }
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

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
  /* ---------- Demo video: custom themed media player, protected from right-click / download ---------- */
  var video = $('#demo-video'), note = $('#video-note'), play = $('#play');
  var videoBox = $('#video-box'), videoFrame = $('.video-frame'), playerBar = $('#player-bar');
  var vpPlay = $('#vp-play'), vpSeek = $('#vp-seek'), vpTime = $('#vp-time'), vpMute = $('#vp-mute'), vpVol = $('#vp-vol'), vpFs = $('#vp-fs');
  if (video) {
    video.controls = false;
    video.setAttribute('controlsList', 'nodownload noplaybackrate');
    video.disablePictureInPicture = true;
    video.disableRemotePlayback = true;
    [video, videoFrame, videoBox].forEach(function (el) {
      if (!el) return;
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    });

    function fmtTime(sec) {
      if (!isFinite(sec) || sec < 0) return '0:00';
      var s = Math.floor(sec), m = Math.floor(s / 60), r = s % 60;
      return m + ':' + (r < 10 ? '0' : '') + r;
    }
    var seeking = false, idleTimer = null;
    function bumpIdle() {
      if (!videoBox) return;
      videoBox.classList.remove('is-idle');
      clearTimeout(idleTimer);
      if (!video.paused && !video.ended) {
        idleTimer = setTimeout(function () { videoBox.classList.add('is-idle'); }, 2400);
      }
    }
    function syncTime() {
      var dur = video.duration || 0, cur = video.currentTime || 0;
      if (vpTime) vpTime.textContent = fmtTime(cur) + ' / ' + fmtTime(dur);
      if (vpSeek && !seeking) {
        var pct = dur > 0 ? (cur / dur) * 100 : 0;
        vpSeek.value = Math.round(pct * 10);
        vpSeek.style.setProperty('--val', pct.toFixed(2) + '%');
      }
    }
    function syncPlayState() {
      var playing = !video.paused && !video.ended;
      if (videoBox) videoBox.classList.toggle('is-playing', playing);
      if (play) play.classList.toggle('gone', playing);
      if (vpPlay) vpPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      bumpIdle();
    }
    function syncVol() {
      var muted = video.muted || video.volume === 0;
      if (videoBox) videoBox.classList.toggle('is-muted', muted);
      if (vpMute) vpMute.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
      var pct = muted ? 0 : Math.round(video.volume * 100);
      if (vpVol) { vpVol.value = pct; vpVol.style.setProperty('--val', pct + '%'); }
    }
    function togglePlay() {
      if (video.paused || video.ended) video.play(); else video.pause();
    }

    var source = $('source', video);
    var missing = function () { if (note) note.hidden = false; if (play) play.hidden = true; if (playerBar) playerBar.hidden = true; };
    var present = function () { if (note) note.hidden = true; if (play) play.hidden = false; if (playerBar) playerBar.hidden = false; syncTime(); syncVol(); };
    if (source) source.addEventListener('error', missing);
    video.addEventListener('error', missing);
    video.addEventListener('loadedmetadata', present);
    video.addEventListener('timeupdate', syncTime);
    video.addEventListener('play', syncPlayState);
    video.addEventListener('pause', syncPlayState);
    video.addEventListener('ended', syncPlayState);
    video.addEventListener('volumechange', syncVol);
    video.addEventListener('click', togglePlay);
    if (play) play.addEventListener('click', function () { video.play(); });
    if (vpPlay) vpPlay.addEventListener('click', togglePlay);
    if (vpMute) vpMute.addEventListener('click', function () {
      video.muted = !video.muted;
      if (!video.muted && video.volume === 0) video.volume = 0.75;
    });
    if (vpVol) vpVol.addEventListener('input', function () {
      var v = parseInt(vpVol.value, 10) / 100;
      video.volume = v;
      video.muted = v === 0;
    });
    if (vpSeek) {
      vpSeek.addEventListener('input', function () {
        seeking = true;
        var pct = parseInt(vpSeek.value, 10) / 10;
        vpSeek.style.setProperty('--val', pct.toFixed(2) + '%');
        if (video.duration) {
          var target = (pct / 100) * video.duration;
          video.currentTime = target;
          if (vpTime) vpTime.textContent = fmtTime(target) + ' / ' + fmtTime(video.duration);
        }
      });
      vpSeek.addEventListener('change', function () { seeking = false; });
    }
    if (vpFs && videoBox) {
      vpFs.addEventListener('click', function () {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (videoBox.requestFullscreen) videoBox.requestFullscreen();
      });
    }
    if (videoBox) {
      videoBox.addEventListener('pointermove', bumpIdle);
      videoBox.addEventListener('keydown', bumpIdle);
    }
    syncTime();
    syncVol();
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
