(function () {
  'use strict';
  var root = document.querySelector('[data-travel-map]');
  if (!root) return;
  var canvas = root.querySelector('.travel-map-canvas');
  var loading = root.querySelector('[data-map-loading]');
  var status = root.querySelector('[data-map-status]');
  var retry = root.querySelector('[data-map-retry]');
  var title = root.querySelector('[data-map-selection-title]');
  var note = root.querySelector('[data-map-selection-note]');
  var regionButtons = Array.from(root.querySelectorAll('[data-region-id]'));
  var visited = new Map(regionButtons.map(function (button) {
    return [button.dataset.regionId, {name: button.dataset.regionName, group: button.dataset.regionGroup, city: button.dataset.regionCity}];
  }));
  var counts = {china: 0, usa: 0, japan: 0};
  visited.forEach(function (place) { counts[place.group]++; });
  var overview = false;
  var map, initialization, mode = 'china', revision = 0, selected;
  var layers = {}, regionIndex = new Map(), jsonCache = new Map();
  var allBounds = [[-56, -180], [78, 180]];
  var focusBounds = {china: [[17, 73], [54, 135]], usa: [[24, -126], [50, -66]], japan: [[30, 128], [46, 146]]};
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var base = new URL(root.dataset.mapsBase, window.location.href);

  function resource(tag, url) {
    return new Promise(function (resolve, reject) {
      var element = document.createElement(tag);
      if (tag === 'link') { element.rel = 'stylesheet'; element.href = url; }
      else { element.src = url; element.async = true; }
      element.onload = resolve;
      element.onerror = function () { element.remove(); reject(new Error('Map resource unavailable')); };
      document.head.appendChild(element);
    });
  }
  function fetchMap(name) {
    if (!jsonCache.has(name)) {
      jsonCache.set(name, fetch(new URL(name + '.json', base)).then(function (response) {
        if (!response.ok) throw new Error('Map data unavailable');
        return response.json();
      }).catch(function (error) { jsonCache.delete(name); throw error; }));
    }
    return jsonCache.get(name);
  }
  function setBusy(busy) {
    root.setAttribute('aria-busy', String(busy));
    loading.hidden = !busy;
    if (busy) { status.textContent = '正在展开旅行地图…'; retry.hidden = true; }
  }
  function errorState() {
    root.setAttribute('aria-busy', 'false');
    loading.hidden = false;
    status.textContent = '地图暂时没有加载出来，可以重试。';
    retry.hidden = false;
  }
  function featureStyle(feature) {
    var p = feature.properties;
    var seen = visited.has(p.id);
    if (p.decoration) return {color: '#b3bca9', weight: 1, fillColor: '#e0e5d7', fillOpacity: .5, interactive: false};
    return {color: seen ? '#526f52' : '#bfc9b4', weight: .8, fillColor: seen ? '#789a76' : '#e1e6d8', fillOpacity: seen ? .95 : 1};
  }
  function resetSelection() {
    if (selected) selected.setStyle(featureStyle(selected.feature));
    selected = null;
    title.textContent = '选择地区';
    note.textContent = '点击地图或下方地名查看。';
    regionButtons.forEach(function (button) { button.setAttribute('aria-pressed', 'false'); });
  }
  function select(layer, focus) {
    if (selected) selected.setStyle(featureStyle(selected.feature));
    selected = layer;
    var p = layer.feature.properties;
    var place = visited.get(p.id);
    title.textContent = place ? place.name : p.name;
    note.textContent = place ? ('已到访 · ' + ({china: '中国 · 省级地区', usa: '美国 · 州', japan: '日本 · 都道府县'})[p.group] + (place.city ? ' · ' + place.city : '')) : '尚未到访';
    layer.setStyle({color: '#315139', weight: 2, fillColor: place ? '#527d54' : '#c7d3bb'});
    layer.bringToFront();
    regionButtons.forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.regionId === p.id)); });
    if (focus) {
      overview = false;
      map.fitBounds(layer.getBounds(), {padding: [48, 48], maxZoom: 8, animate: !reducedMotion});
      layer.openTooltip();
    }
  }
  function addRegions(data) {
    return L.geoJSON(data, {
      style: featureStyle,
      onEachFeature: function (feature, layer) {
        var p = feature.properties;
        if (p.decoration) return;
        regionIndex.set(p.id, layer);
        var label = document.createElement('span');
        label.textContent = (visited.has(p.id) ? visited.get(p.id).name : p.name) + (visited.has(p.id) ? ' · 去过' : ' · 还没去过');
        layer.bindTooltip(label, {sticky: true, direction: 'top'});
        layer.on('click', function () { select(layer, false); });
        layer.on('mouseover', function () { if (layer !== selected) layer.setStyle({weight: 1.6, color: '#526c47'}); });
        layer.on('mouseout', function () { if (layer !== selected) layer.setStyle(featureStyle(feature)); });
      }
    });
  }
  function decoratePaths() {
    regionIndex.forEach(function (layer, id) {
      var path = layer.getElement();
      if (!path || !visited.has(id)) return;
      path.setAttribute('role', 'button');
      path.setAttribute('tabindex', '0');
      path.setAttribute('aria-label', visited.get(id).name + '，已到访');
      if (path.dataset.keyboardReady) return;
      path.dataset.keyboardReady = 'true';
      path.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); select(layer, false); }
      });
    });
  }
  function ensureMap() {
    if (map) return Promise.resolve();
    if (!initialization) {
      initialization = Promise.all([
        resource('link', root.dataset.leafletCss),
        window.L ? Promise.resolve() : resource('script', root.dataset.leafletJs),
        fetchMap('china')
      ]).then(function (results) {
        map = L.map(canvas, {zoomControl: false, scrollWheelZoom: false, minZoom: 0, maxZoom: 9, zoomSnap: .25,
          zoomAnimation: !reducedMotion, fadeAnimation: false, maxBounds: [[-85, -185], [85, 185]], maxBoundsViscosity: .8});
        L.control.zoom({position: 'topright', zoomInTitle: '放大地图', zoomOutTitle: '缩小地图'}).addTo(map);
        map.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a>');
        layers.china = addRegions(results[2]);
        map.on('dragstart zoomstart', function () { overview = false; });
        if (window.ResizeObserver) new ResizeObserver(function () {
          var refit = overview;
          map.invalidateSize({pan: false});
          if (refit && root.dataset.mapReady === mode) {
            map.fitBounds(mode === 'china' ? layers.china.getBounds() : allBounds, {padding: [20, 20], animate: false});
            overview = true;
          }
        }).observe(canvas);
      }).catch(function (error) { initialization = null; throw error; });
    }
    return initialization;
  }
  function updateModeUI() {
    root.querySelectorAll('[data-map-mode]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.mapMode === mode)); });
    root.querySelectorAll('[data-world-only]').forEach(function (element) { element.hidden = mode !== 'world'; });
    root.querySelector('[data-travel-count]').textContent = mode === 'china' ? '中国 · ' + counts.china + ' 个省级地区' : '中国 ' + counts.china + ' · 美国 ' + counts.usa + ' · 日本 ' + counts.japan;
  }
  function resetView() {
    resetSelection();
    map.fitBounds(mode === 'china' ? layers.china.getBounds() : allBounds, {padding: [20, 20], animate: false});
    overview = true;
  }
  async function showMode(nextMode) {
    mode = nextMode;
    var ticket = ++revision;
    updateModeUI();
    setBusy(true);
    try {
      await ensureMap();
      if (nextMode === 'world' && !layers.world) {
        var data = await Promise.all([fetchMap('world'), fetchMap('regions')]);
        if (!layers.world) {
          layers.world = L.geoJSON(data[0], {interactive: false, style: {color: '#bdc8b2', weight: .6, fillColor: '#e1e6d8', fillOpacity: 1}});
          layers.regions = addRegions(data[1]);
        }
      }
      if (ticket !== revision) return;
      Object.keys(layers).forEach(function (key) { if (map.hasLayer(layers[key])) map.removeLayer(layers[key]); });
      if (mode === 'world') { layers.world.addTo(map); layers.regions.addTo(map); }
      layers.china.addTo(map);
      map.attributionControl.removeAttribution('<a href="https://datav.aliyun.com/portal/school/atlas/area_selector">DataV.GeoAtlas</a>');
      map.attributionControl.removeAttribution('<a href="https://www.naturalearthdata.com/">Natural Earth</a>');
      map.attributionControl.addAttribution('<a href="https://datav.aliyun.com/portal/school/atlas/area_selector">DataV.GeoAtlas</a>');
      if (mode === 'world') map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/">Natural Earth</a>');
      resetView();
      decoratePaths();
      root.dataset.mapReady = mode;
      setBusy(false);
    } catch (error) { if (ticket === revision) errorState(); }
  }
  root.querySelectorAll('[data-map-mode]').forEach(function (button) {
    button.addEventListener('click', function () { showMode(button.dataset.mapMode); });
  });
  root.querySelectorAll('[data-map-focus]').forEach(function (button) {
    button.addEventListener('click', async function () {
      if (root.dataset.mapReady !== mode) await showMode(mode);
      if (root.getAttribute('aria-busy') === 'false' && loading.hidden) {
        resetSelection(); overview = false; map.fitBounds(focusBounds[button.dataset.mapFocus], {padding: [28, 28], animate: !reducedMotion});
      }
    });
  });
  regionButtons.forEach(function (button) {
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', async function () {
      var targetMode = button.dataset.regionGroup === 'china' ? mode : 'world';
      if (root.dataset.mapReady !== targetMode || !loading.hidden) await showMode(targetMode);
      var layer = regionIndex.get(button.dataset.regionId);
      if (layer && loading.hidden) {
        select(layer, true);
        root.scrollIntoView({behavior: reducedMotion ? "auto" : "smooth", block: "start"});
      }
    });
  });
  root.querySelector('[data-map-reset]').addEventListener('click', function () { if (map && loading.hidden) resetView(); else showMode(mode); });
  retry.addEventListener('click', function () { showMode(mode); });
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      if (entries.some(function (entry) { return entry.isIntersecting; })) {
        observer.disconnect();
        if (!initialization) showMode(mode);
      }
    }, {rootMargin: '200px 0px'});
    observer.observe(canvas);
  } else showMode(mode);
}());
