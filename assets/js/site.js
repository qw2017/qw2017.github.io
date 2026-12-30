/* Small enhancements for the site. Every page still works without this file. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  /* ---- Light / dark switch ------------------------------------------- */
  function currentTheme() {
    var set = root.getAttribute('data-theme');
    if (set === 'light' || set === 'dark') return set;
    return darkQuery.matches ? 'dark' : 'light';
  }

  var themeListeners = [];
  function themeChanged() {
    var text = document.querySelector('.theme-toggle__text');
    if (text) text.textContent = currentTheme() === 'dark' ? 'Light mode' : 'Dark mode';
    themeListeners.forEach(function (fn) { fn(); });
  }

  var themeToggle = document.querySelector('.theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      themeChanged();
    });
  }
  if (darkQuery.addEventListener) darkQuery.addEventListener('change', themeChanged);
  themeChanged();

  /* ---- Menu button on small screens ---------------------------------- */
  var sidebar = document.querySelector('.sidebar');
  var menuToggle = document.querySelector('.menu-toggle');
  if (sidebar && menuToggle) {
    var menuLabel = menuToggle.querySelector('.menu-toggle__label');
    var setMenu = function (open) {
      sidebar.classList.toggle('is-open', open);
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (menuLabel) menuLabel.textContent = open ? 'Close' : 'Menu';
    };
    menuToggle.addEventListener('click', function () {
      setMenu(!sidebar.classList.contains('is-open'));
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && sidebar.classList.contains('is-open')) {
        setMenu(false);
        menuToggle.focus();
      }
    });
  }

  /* ---- Fade things in as they scroll into view ----------------------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---- Home statement: wrap each word so it can slide in ------------- */
  var statement = document.querySelector('.hero__statement');
  if (statement) {
    if (!reduceMotion) {
      var wordIndex = 0;
      var textNodes = [];
      var walker = document.createTreeWalker(statement, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) textNodes.push(walker.currentNode);
      textNodes.forEach(function (node) {
        var fragment = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (part === '') return;
          if (/^\s+$/.test(part)) {
            fragment.appendChild(document.createTextNode(' '));
            return;
          }
          var outer = document.createElement('span');
          var inner = document.createElement('span');
          outer.className = 'w';
          inner.style.setProperty('--i', wordIndex++);
          inner.textContent = part;
          outer.appendChild(inner);
          fragment.appendChild(outer);
        });
        node.parentNode.replaceChild(fragment, node);
      });
    }
    statement.classList.add('is-split');
  }

  /* ---- Flowing contour lines behind the big headings ----------------- */
  function contours(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var width = 0;
    var height = 0;
    var lineColor = '';
    var accentColor = '';
    var pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
    var running = false;
    var visible = true;
    var frame = 0;

    function readColors() {
      var style = getComputedStyle(canvas);
      lineColor = style.color;
      accentColor = style.getPropertyValue('--accent-bright').trim() || '#f2622e';
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function draw(time) {
      var t = time / 1000;
      var rows = Math.round(height / 24) + 4;
      var step = 14;

      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;

      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < rows; i++) {
        var base = (i - 1.5) * (height / (rows - 4));
        var accent = i % 6 === 3;
        var dy = base - pointer.y;
        var side = dy >= 0 ? 1 : -1;

        ctx.beginPath();
        for (var x = -step; x <= width + step; x += step) {
          var nx = x / 900;
          var y = base +
            Math.sin(nx * 2.2 + t * 0.22 + i * 0.07) * 34 +
            Math.sin(nx * 5.1 - t * 0.31 + i * 0.33) * 12 +
            Math.sin(nx * 9.7 + t * 0.18 - i * 0.21) * 5;
          if (pointer.active) {
            var dx = x - pointer.x;
            y += side * Math.exp(-(dx * dx + dy * dy) / 26000) * 30;
          }
          if (x === -step) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = accent ? accentColor : lineColor;
        ctx.globalAlpha = accent ? 0.75 : 1;
        ctx.lineWidth = accent ? 1.5 : 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    function tick(time) {
      if (!running) return;
      draw(time);
      frame = requestAnimationFrame(tick);
    }

    function update() {
      var shouldRun = visible && !document.hidden && !reduceMotion;
      if (shouldRun && !running) {
        running = true;
        frame = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    }

    readColors();
    resize();
    draw(9000);

    themeListeners.push(function () {
      readColors();
      if (!running) draw(9000);
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        resize();
        if (!running) draw(9000);
      }).observe(canvas);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        update();
      }).observe(canvas);
    }
    document.addEventListener('visibilitychange', update);

    var host = canvas.parentElement;
    host.addEventListener('pointermove', function (event) {
      var rect = canvas.getBoundingClientRect();
      pointer.tx = event.clientX - rect.left;
      pointer.ty = event.clientY - rect.top;
      if (!pointer.active) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
        pointer.active = true;
      }
    });
    host.addEventListener('pointerleave', function () {
      pointer.active = false;
    });

    update();
  }

  Array.prototype.forEach.call(document.querySelectorAll('canvas[data-contours]'), contours);

  /* ---- Home: the project picture under the pointer opens wide -------- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-slats]"), function (row) {
    var slats = Array.prototype.slice.call(row.querySelectorAll(".slat"));
    function open(target) {
      slats.forEach(function (slat) { slat.classList.toggle("is-open", slat === target); });
    }
    slats.forEach(function (slat) {
      slat.addEventListener("pointerenter", function (event) {
        if (event.pointerType === "mouse") open(slat);
      });
      slat.addEventListener("focus", function () { open(slat); });
    });

    /* Left alone, the row opens the next picture every few seconds. */
    var wide = window.matchMedia("(min-width: 72.01rem) and (hover: hover)");
    var busy = false;      /* the pointer or the keyboard is on the row */
    var onScreen = true;
    function next() {
      if (busy || !onScreen || document.hidden || reduceMotion || !wide.matches) return;
      var current = 0;
      slats.forEach(function (slat, i) { if (slat.classList.contains("is-open")) current = i; });
      open(slats[(current + 1) % slats.length]);
    }
    row.addEventListener("pointerenter", function () { busy = true; });
    row.addEventListener("pointerleave", function () { busy = false; });
    row.addEventListener("focusin", function () { busy = true; });
    row.addEventListener("focusout", function () { busy = false; });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
      }, { threshold: 0.3 }).observe(row);
    }
    if (slats.length > 1) setInterval(next, 5500);
  });

  /* ---- Publications: show one type at a time ------------------------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip[data-filter]'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('.pub-group'));
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var filter = chip.getAttribute('data-filter');
      chips.forEach(function (other) {
        var active = other === chip;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      groups.forEach(function (group) {
        var show = filter === 'all' || group.getAttribute('data-category') === filter;
        group.hidden = !show;
        group.classList.remove('is-entering');
        if (show) {
          void group.offsetWidth; /* restart the entrance animation */
          group.classList.add('is-entering');
        }
      });
    });
  });
})();
