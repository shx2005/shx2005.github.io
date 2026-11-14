(function () {
  'use strict';

  function init() {
    var root = document.querySelector('[data-albums]');
    if (!root) return;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var tabs = Array.from(root.querySelectorAll('[data-album-tab]'));
    var panels = Array.from(root.querySelectorAll('[data-album-panel]'));
    var refreshers = new Map();

    // Native lazy loading may fetch distant slides. Observe the clipped viewport
    // instead, so hidden albums and off-screen slides do not compete with the page.
    function loadPreview(img) {
      if (!img.dataset.src) return;
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      delete img.dataset.src;
      delete img.dataset.srcset;
    }
    if ('IntersectionObserver' in window) {
      var imageObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          loadPreview(entry.target);
          imageObserver.unobserve(entry.target);
        });
      }, {rootMargin: '240px 0px', threshold: 0.01});
      root.querySelectorAll('img[data-src]').forEach(function (img) { imageObserver.observe(img); });
    } else {
      root.querySelectorAll('img[data-src]').forEach(function (img) {
        img.loading = 'lazy';
        loadPreview(img);
      });
    }


    panels.forEach(function (panel) {
      var track = panel.querySelector('[data-album-track]');
      if (!track) return;
      var slides = Array.from(track.querySelectorAll('[data-slide]'));
      var dots = Array.from(panel.querySelectorAll('[data-slide-to]'));
      var prev = panel.querySelector('[data-album-prev]');
      var next = panel.querySelector('[data-album-next]');
      var counter = panel.querySelector('[data-album-counter]');
      var index = 0;
      var pendingIndex = null;
      var frame = 0;
      var settleTimer;
      var pad = function (n) { return String(n).padStart(2, '0'); };

      function leftOf(slide) {
        return slide.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
      }

      function update() {
        frame = 0;
        if (panel.hidden || !track.clientWidth) return;
        var nearest = 0;
        slides.forEach(function (slide, i) {
          if (Math.abs(leftOf(slide) - track.scrollLeft) < Math.abs(leftOf(slides[nearest]) - track.scrollLeft)) nearest = i;
        });
        index = nearest;
        prev.disabled = index === 0;
        next.disabled = index === slides.length - 1;
        var activeDot = 0;
        dots.forEach(function (dot, i) { if (Number(dot.dataset.slideTo) <= index) activeDot = i; });
        dots.forEach(function (dot, i) { dot.setAttribute('aria-current', String(i === activeDot)); });
        var rail = panel.querySelector('.album-date-rail');
        if (rail) rail.style.setProperty('--date-progress', (dots.length > 1 ? activeDot / (dots.length - 1) * 100 : 0) + '%');
        var date = slides[index].dataset.date;
        var label = pad(index + 1) + ' / ' + pad(slides.length);
        if (date) {
          var monthSlides = slides.filter(function (slide) { return slide.dataset.date === date; });
          label = date + (monthSlides.length > 1 ? ' · ' + (monthSlides.indexOf(slides[index]) + 1) + ' / ' + monthSlides.length : '');
        }
        if (counter.textContent !== label) counter.textContent = label;
      }

      function goTo(i) {
        pendingIndex = Math.max(0, Math.min(i, slides.length - 1));
        track.scrollTo({left: leftOf(slides[pendingIndex]), behavior: reducedMotion.matches ? 'auto' : 'smooth'});
      }

      prev.addEventListener('click', function () { goTo((pendingIndex === null ? index : pendingIndex) - 1); });
      next.addEventListener('click', function () { goTo((pendingIndex === null ? index : pendingIndex) + 1); });
      dots.forEach(function (dot) { dot.addEventListener('click', function () { goTo(Number(dot.dataset.slideTo)); }); });
      track.addEventListener('keydown', function (event) {
        if (event.target !== track) return;
        var target = pendingIndex === null ? index : pendingIndex;
        if (event.key === 'ArrowLeft') target--;
        else if (event.key === 'ArrowRight') target++;
        else if (event.key === 'Home') target = 0;
        else if (event.key === 'End') target = slides.length - 1;
        else return;
        event.preventDefault();
        goTo(target);
      });
      track.addEventListener('scroll', function () {
        if (!frame) frame = requestAnimationFrame(update);
        clearTimeout(settleTimer);
        settleTimer = setTimeout(function () { pendingIndex = null; update(); }, 140);
      }, {passive: true});
      track.addEventListener('pointerdown', function () { pendingIndex = null; });
      if (window.ResizeObserver) new ResizeObserver(update).observe(track);
      else window.addEventListener('resize', update);
      panel.querySelector('[data-album-controls]').hidden = false;
      refreshers.set(panel, update);
      update();

      // Keep the gallery's enlarged photos separate from social QR-code images.
      if (window.jQuery && window.jQuery.fn.magnificPopup) {
        window.jQuery(panel).find('.album-photo-link').magnificPopup({
          type: 'image', gallery: {enabled: true, preload: [0, 0]}, image: {titleSrc: 'aria-label'},
          closeOnContentClick: false, mainClass: 'mfp-fade'
        });
      }
    });

    function selectTab(tab, focus) {
      tabs.forEach(function (item) {
        var selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      panels.forEach(function (panel) {
        panel.hidden = panel.dataset.albumPanel !== tab.dataset.albumTab;
        if (!panel.hidden && refreshers.has(panel)) requestAnimationFrame(refreshers.get(panel));
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { selectTab(tab, false); });
      tab.addEventListener('keydown', function (event) {
        var target;
        if (event.key === 'ArrowRight') target = (i + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') target = (i + tabs.length - 1) % tabs.length;
        else if (event.key === 'Home') target = 0;
        else if (event.key === 'End') target = tabs.length - 1;
        else return;
        event.preventDefault();
        selectTab(tabs[target], true);
      });
    });
  }

  // The theme registers its own image links on DOM ready; initialize after it.
  if (window.jQuery) window.jQuery(init);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
