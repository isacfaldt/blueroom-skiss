(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header: transparent over hero, paper after 80 px */
  var header = document.querySelector('.header');
  var hero = document.querySelector('.hero');
  var floatCta = document.querySelector('.float-cta');
  function onScroll() {
    var y = window.scrollY;
    if (header && !header.classList.contains('is-static')) header.classList.toggle('is-solid', y > 80);
    if (floatCta) {
      var past = hero ? y > hero.offsetHeight - 80 : y > 200;
      var end = document.querySelector('.cardwrap--cta') || document.querySelector('.footer');
      var atEnd = end ? end.getBoundingClientRect().top < window.innerHeight - 40 : false;
      floatCta.classList.toggle('is-visible', past && !atEnd);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Menu */
  var burger = document.querySelector('.burger');
  var menu = document.querySelector('.menu');
  function setMenu(open) {
    if (!menu || !burger) return;
    menu.classList.toggle('is-open', open);
    burger.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Stäng menyn' : 'Öppna menyn');
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* Soon dialog */
  var soon = document.getElementById('soon');
  document.querySelectorAll('[data-soon]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      setMenu(false);
      if (soon && typeof soon.showModal === 'function') soon.showModal();
    });
  });
  if (soon) {
    soon.querySelector('[data-close]').addEventListener('click', function () { soon.close(); });
    soon.addEventListener('click', function (e) { if (e.target === soon) soon.close(); });
  }

  /* Fade-ins */
  var reveals = document.querySelectorAll('.reveal, .imgr');
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* Accordion: one open at a time, deep link index.html#behandlingar?open=anhoriga */
  var acc = document.querySelectorAll('.acc details');
  acc.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) acc.forEach(function (o) { if (o !== d && o.open) o.open = false; });
    });
  });
  function openFromHash() {
    var hash = window.location.hash;
    if (hash.indexOf('open=') === -1) return;
    var target = document.getElementById('acc-' + hash.split('open=')[1]);
    if (target) { target.open = true; }
    var sec = document.getElementById('behandlingar');
    if (sec) setTimeout(function () { sec.scrollIntoView(); }, 50);
  }
  openFromHash();
  window.addEventListener('hashchange', openFromHash);

  /* Timeline: the line draws when it comes into view, dots come on one by one.
     The most recently drawn dot is gold, the earlier ones turn navy. */
  var timelines = document.querySelectorAll('.timeline');
  function orientTimelines() {
    timelines.forEach(function (tl) {
      var svg = tl.querySelector('.timeline__line');
      var line = svg ? svg.querySelector('line') : null;
      var dots = tl.querySelectorAll('.timeline__dot');
      if (!line || !dots.length) return;
      var horizontal = tl.classList.contains('timeline--h') && window.innerWidth > 860;
      line.setAttribute('x1', horizontal ? '0' : '50%');
      line.setAttribute('y1', horizontal ? '50%' : '0');
      line.setAttribute('x2', horizontal ? '100%' : '50%');
      line.setAttribute('y2', horizontal ? '50%' : '100%');
      /* The line runs from the first dot to the last (to the edge when horizontal) */
      var box = tl.getBoundingClientRect();
      var a = dots[0].getBoundingClientRect();
      var b = dots[dots.length - 1].getBoundingClientRect();
      var ax = a.left - box.left + a.width / 2;
      var ay = a.top - box.top + a.height / 2;
      if (horizontal) {
        svg.style.left = ax + 'px';
        svg.style.top = (ay - 1) + 'px';
        svg.style.width = Math.max(0, box.width - ax) + 'px';
        svg.style.height = '2px';
      } else {
        svg.style.left = (ax - 1) + 'px';
        svg.style.top = ay + 'px';
        svg.style.width = '2px';
        svg.style.height = Math.max(0, b.top - a.top) + 'px';
      }
    });
  }
  orientTimelines();
  window.addEventListener('resize', orientTimelines);
  window.addEventListener('load', orientTimelines);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(orientTimelines);
  function drawTimeline(tl) {
    var stops = tl.querySelectorAll('.timeline__stop');
    tl.classList.add('is-drawn');
    if (reduced) {
      stops.forEach(function (s, i) { s.classList.add('is-on'); s.classList.toggle('is-latest', i === stops.length - 1); });
      return;
    }
    var gap = 1200 / stops.length;
    stops.forEach(function (s, i) {
      setTimeout(function () {
        stops.forEach(function (o) { o.classList.remove('is-latest'); });
        s.classList.add('is-on', 'is-latest');
      }, i * gap);
    });
  }
  if (reduced || !('IntersectionObserver' in window)) {
    timelines.forEach(drawTimeline);
  } else {
    var tio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { drawTimeline(en.target); tio.unobserve(en.target); }
      });
    }, { threshold: 0.25 });
    timelines.forEach(function (tl) { tio.observe(tl); });
  }

  /* Carousel: arrows scroll one card, drag with mouse */
  document.querySelectorAll('[data-carousel]').forEach(function (wrapEl) {
    var track = wrapEl.querySelector('[data-track]');
    if (!track) return;
    var prev = wrapEl.querySelector('[data-prev]');
    var next = wrapEl.querySelector('[data-next]');
    function step() {
      var card = track.firstElementChild;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : 300;
    }
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    var down = false, startX = 0, startL = 0, moved = false;
    track.addEventListener('mousedown', function (e) { down = true; moved = false; startX = e.pageX; startL = track.scrollLeft; track.classList.add('is-drag'); });
    window.addEventListener('mouseup', function () { down = false; track.classList.remove('is-drag'); });
    track.addEventListener('mousemove', function (e) {
      if (!down) return;
      var dx = e.pageX - startX;
      if (Math.abs(dx) > 4) moved = true;
      track.scrollLeft = startL - dx;
    });
    track.addEventListener('click', function (e) { if (moved) e.preventDefault(); }, true);
  });

  /* Map: a small draggable tile map (OpenStreetMap tiles, no library, no cookies).
     Tiles are only requested once the map is close to the viewport. */
  document.querySelectorAll('[data-map]').forEach(function (map) {
    var layer = map.querySelector('.map__tiles');
    var pin = map.querySelector('.map__pin');
    var label = map.querySelector('.map__label');
    var lat = parseFloat(map.dataset.lat), lon = parseFloat(map.dataset.lon);
    var zoom = parseInt(map.dataset.zoom, 10) || 15;
    var MIN = 12, MAX = 18, T = 256;
    var tiles = {};
    var cx = 0, cy = 0, started = false;

    function project(la, lo, z) {
      var n = T * Math.pow(2, z);
      var s = Math.sin(la * Math.PI / 180);
      return { x: (lo + 180) / 360 * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
    }
    function setCenterToPlace() { var p = project(lat, lon, zoom); cx = p.x; cy = p.y; }

    function render() {
      var w = map.clientWidth, h = map.clientHeight;
      var left = cx - w / 2, top = cy - h / 2;
      var max = Math.pow(2, zoom);
      var x0 = Math.floor(left / T), x1 = Math.floor((left + w) / T);
      var y0 = Math.max(0, Math.floor(top / T)), y1 = Math.min(max - 1, Math.floor((top + h) / T));
      var keep = {};
      for (var x = x0; x <= x1; x++) {
        for (var y = y0; y <= y1; y++) {
          var key = zoom + '/' + x + '/' + y;
          keep[key] = true;
          var img = tiles[key];
          if (!img) {
            img = document.createElement('img');
            img.alt = '';
            img.draggable = false;
            img.decoding = 'async';
            var wx = ((x % max) + max) % max;
            img.src = 'https://tile.openstreetmap.org/' + zoom + '/' + wx + '/' + y + '.png';
            layer.appendChild(img);
            tiles[key] = img;
          }
          img.style.transform = 'translate(' + Math.round(x * T - left) + 'px,' + Math.round(y * T - top) + 'px)';
        }
      }
      Object.keys(tiles).forEach(function (k) { if (!keep[k]) { layer.removeChild(tiles[k]); delete tiles[k]; } });
      var p = project(lat, lon, zoom);
      var px = Math.round(p.x - left), py = Math.round(p.y - top);
      pin.style.transform = 'translate(' + px + 'px,' + py + 'px)';
      if (label) label.style.transform = 'translate(' + px + 'px,' + py + 'px)';
    }

    function start() {
      if (started) return;
      started = true;
      setCenterToPlace();
      render();
      map.classList.add('is-ready');
    }

    var dragging = false, sx = 0, sy = 0, scx = 0, scy = 0;
    map.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button, a')) return;
      dragging = true; sx = e.clientX; sy = e.clientY; scx = cx; scy = cy;
      map.classList.add('is-drag');
      map.setPointerCapture(e.pointerId);
    });
    map.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      cx = scx - (e.clientX - sx); cy = scy - (e.clientY - sy);
      render();
    });
    function end() { dragging = false; map.classList.remove('is-drag'); }
    map.addEventListener('pointerup', end);
    map.addEventListener('pointercancel', end);

    function setZoom(z) {
      z = Math.max(MIN, Math.min(MAX, z));
      if (z === zoom || !started) return;
      var f = Math.pow(2, z - zoom);
      cx *= f; cy *= f; zoom = z;
      Object.keys(tiles).forEach(function (k) { layer.removeChild(tiles[k]); delete tiles[k]; });
      render();
    }
    var zin = map.querySelector('[data-zoom-in]'), zout = map.querySelector('[data-zoom-out]');
    if (zin) zin.addEventListener('click', function () { setZoom(zoom + 1); });
    if (zout) zout.addEventListener('click', function () { setZoom(zoom - 1); });
    /* Arrow keys move the map when it has focus */
    map.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key];
      if (!d || !started) return;
      e.preventDefault(); cx += d[0]; cy += d[1]; render();
    });
    window.addEventListener('resize', function () { if (started) render(); });

    if ('IntersectionObserver' in window) {
      var mio = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { start(); mio.disconnect(); }
      }, { rootMargin: '300px 0px' });
      mio.observe(map);
    } else { start(); }
  });

  /* Form: client validation, ajax to FormSubmit */
  document.querySelectorAll('form.contact').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (f) {
        var bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value));
        f.closest('.field').classList.toggle('is-bad', bad);
        if (bad) ok = false;
      });
      if (!ok) return;
      var btn = form.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      fetch(form.action, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) })
        .then(function () { form.innerHTML = '<p class="form-thanks serif">Tack. Vi hör av oss så snart vi kan.</p>'; })
        .catch(function () { if (btn) btn.disabled = false; });
    });
  });
})();
