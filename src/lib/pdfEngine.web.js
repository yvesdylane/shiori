// Runs inside the WebView. Loads pdf.js from inline strings, then either
// extracts text page by page or renders pages for reading.
(function () {
  var post = function (msg) {
    var s = JSON.stringify(msg);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.__onEngineMessage) window.__onEngineMessage(msg);
  };
  var libPromise = null;
  function getLib() {
    if (libPromise) return libPromise;
    var libUrl = URL.createObjectURL(new Blob([window.__PDFJS_LIB], { type: 'text/javascript' }));
    var workerUrl = URL.createObjectURL(new Blob([window.__PDFJS_WORKER], { type: 'text/javascript' }));
    // Run the pdf.js worker on the main thread. Blob workers are not
    // reliable inside every Android WebView, and papers are small enough.
    libPromise = import(workerUrl).then(function (w) {
      globalThis.pdfjsWorker = w;
      return import(libUrl);
    }).then(function (lib) {
      lib.GlobalWorkerOptions.workerSrc = workerUrl;
      return lib;
    });
    return libPromise;
  }
  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function pageText(content) {
    var out = '';
    content.items.forEach(function (it) {
      if (typeof it.str !== 'string') return;
      out += it.str;
      if (it.hasEOL) out += '\n';
      else if (it.str && !/\s$/.test(it.str)) out += ' ';
    });
    return out;
  }
  async function open(b64) {
    var lib = await getLib();
    return lib.getDocument({ data: b64ToBytes(b64), isEvalSupported: false }).promise;
  }
  async function extract(b64) {
    try {
      var doc = await open(b64);
      post({ type: 'meta', numPages: doc.numPages });
      for (var p = 1; p <= doc.numPages; p++) {
        var page = await doc.getPage(p);
        var tc = await page.getTextContent();
        post({ type: 'text', page: p, text: pageText(tc) });
        page.cleanup();
      }
      post({ type: 'done', numPages: doc.numPages });
    } catch (e) {
      post({ type: 'error', message: String(e && e.message || e) });
    }
  }
  async function render(b64, startPage) {
    var msg = document.getElementById('msg');
    var box = document.getElementById('pages');
    try {
      var doc = await open(b64);
      msg.style.display = 'none';
      post({ type: 'meta', numPages: doc.numPages });
      var width = Math.min(window.innerWidth - 24, 900);
      var first = await doc.getPage(1);
      var vp1 = first.getViewport({ scale: 1 });
      var ratio = vp1.height / vp1.width;
      var holders = [];
      for (var p = 1; p <= doc.numPages; p++) {
        var d = document.createElement('div');
        d.className = 'pg';
        d.style.width = width + 'px';
        d.style.height = Math.round(width * ratio) + 'px';
        d.dataset.page = p;
        var n = document.createElement('div');
        n.className = 'num';
        n.textContent = p + ' / ' + doc.numPages;
        d.appendChild(n);
        box.appendChild(d);
        holders.push(d);
      }
      var drawn = {};
      async function draw(p) {
        if (drawn[p]) return;
        drawn[p] = true;
        var page = await doc.getPage(p);
        var vp0 = page.getViewport({ scale: 1 });
        var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        var vp = page.getViewport({ scale: (width / vp0.width) * dpr });
        var c = document.createElement('canvas');
        c.width = vp.width;
        c.height = vp.height;
        var h = holders[p - 1];
        h.style.height = Math.round(vp.height / dpr) + 'px';
        h.insertBefore(c, h.firstChild);
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      }
      var current = 0;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var p = Number(en.target.dataset.page);
          if (en.isIntersecting) {
            draw(p);
            if (p + 1 <= doc.numPages) draw(p + 1);
          }
        });
        var mid = window.innerHeight / 2;
        for (var i = 0; i < holders.length; i++) {
          var r = holders[i].getBoundingClientRect();
          if (r.top <= mid && r.bottom >= mid) {
            if (current !== i + 1) { current = i + 1; post({ type: 'page', page: current }); }
            break;
          }
        }
      }, { rootMargin: '600px 0px', threshold: [0, 0.5, 1] });
      holders.forEach(function (h) { io.observe(h); });
      window.addEventListener('scroll', function () {
        var mid = window.innerHeight / 2;
        for (var i = 0; i < holders.length; i++) {
          var r = holders[i].getBoundingClientRect();
          if (r.top <= mid && r.bottom >= mid) {
            if (current !== i + 1) { current = i + 1; post({ type: 'page', page: current }); }
            break;
          }
        }
      }, { passive: true });
      var start = Math.max(1, Math.min(startPage || 1, doc.numPages));
      await draw(start);
      holders[start - 1].scrollIntoView();
      post({ type: 'ready' });
    } catch (e) {
      msg.textContent = 'Could not open this PDF.';
      post({ type: 'error', message: String(e && e.message || e) });
    }
  }
  window.__engine = { extract: extract, render: render };
  post({ type: 'boot' });
})();
