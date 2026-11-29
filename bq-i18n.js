/* Barraquer UAE: EN / AR language switch.
   Reads the Arabic dictionary from bq-ar.js (window.BQ_AR), translates the rendered page text,
   switches the page to right-to-left, and remembers the visitor's choice. */
(function () {
  var KEY = 'bq-lang';
  var BQ = window.BQ = window.BQ || {};
  var root = document.documentElement;
  function readLang() { try { return localStorage.getItem(KEY) === 'ar' ? 'ar' : 'en'; } catch (e) { return 'en'; } }
  BQ.lang = readLang();

  var MONTHS = { January: 'يناير', February: 'فبراير', March: 'مارس', April: 'أبريل', May: 'مايو', June: 'يونيو', July: 'يوليو', August: 'أغسطس', September: 'سبتمبر', October: 'أكتوبر', November: 'نوفمبر', December: 'ديسمبر' };
  var RULES = [
    [/^(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/, function (m) { return m[1] + ' ' + MONTHS[m[2]] + ' ' + m[3]; }],
    [/^Step (\d) of (\d)$/, function (m) { return 'الخطوة ' + m[1] + ' من ' + m[2]; }],
    [/^(\d+)% complete$/, function (m) { return 'مكتمل بنسبة ' + m[1] + '%'; }],
    [/^(\d+) \/ (\d+)$/, function (m) { return m[1] + ' / ' + m[2]; }],
    [/^(\d+) results?$/, function (m) { return m[1] + ' نتيجة'; }],
    [/^Showing (\d+) of (\d+)$/, function (m) { return 'عرض ' + m[1] + ' من ' + m[2]; }],
    [/^Request sent, (.+)\.$/, function (m) { return 'تم إرسال طلبك يا ' + m[1] + '.'; }],
    [/^No matches for “(.*)”$/, function (m) { return 'لا توجد نتائج لـ «' + m[1] + '»'; }],
    [/^(\d+) milestones?$/, function (m) { return m[1] === '1' ? 'محطة واحدة' : m[1] + ' محطات'; }],
    [/^(\d+) moments?$/, function (m) { return m[1] === '1' ? 'لحظة واحدة' : m[1] + ' لحظات'; }],
    [/^Open photo: (.+)$/, function (m) { return 'عرض الصورة: ' + sub(m[1]); }],
    [/^View the full profile of (.+)$/, function (m) { return 'عرض الملف الكامل لـ' + sub(m[1]); }],
    [/^Step (\d), (.+)$/, function (m) { return 'الخطوة ' + m[1] + '، ' + sub(m[2]); }],
    [/^(.+)\. Select to reveal the story\.$/, function (m) { return sub(m[1]) + '. اختر لعرض القصة.'; }],
    [/^(\d{4}): (.+)$/, function (m) { return m[1] + ': ' + sub(m[2]); }],
    [/^(\d{4}), (.+)$/, function (m) { return m[1] + '، ' + sub(m[2]); }],
    [/^Show all (\d+)$/, function (m) { return 'عرض الكل (' + m[1] + ')'; }],
    [/^(.{20,})…$/, function (m) { return trunc(m[1]); }],
    [/^Portrait of (.+)$/, function (m) { return 'صورة ' + (dict()[m[1]] || m[1]); }],
    [/^More in (.+)$/, function (m) { return 'المزيد في ' + (dict()[m[1]] || m[1]); }]
  ];
  function dict() { return window.BQ_AR || {}; }
  function sub(x) { var v = lookup(x); return v == null ? x : v; }
  var keysCache = null;
  function trunc(prefix) {
    var D = dict();
    if (!keysCache) keysCache = Object.keys(D);
    for (var i = 0; i < keysCache.length; i++) {
      var k = keysCache[i];
      if (k.length > prefix.length && k.indexOf(prefix) === 0) {
        var v = D[k], n = Math.max(40, Math.round(v.length * prefix.length / k.length));
        var cut = v.slice(0, n); var sp = cut.lastIndexOf(' ');
        return (sp > 30 ? cut.slice(0, sp) : cut) + '…';
      }
    }
    return null;
  }
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function lookup(k) {
    var D = dict();
    if (Object.prototype.hasOwnProperty.call(D, k)) return D[k];
    for (var i = 0; i < RULES.length; i++) { var m = k.match(RULES[i][0]); if (m) return RULES[i][1](m); }
    var p = k.match(/^(.*?)([:.,])$/);
    if (p && Object.prototype.hasOwnProperty.call(D, p[1])) return D[p[1]] + (p[2] === ',' ? '،' : p[2]);
    return null;
  }
  function tr(s) {
    var k = norm(s);
    if (!k) return null;
    if (/^[+\d][\d\s,.:\/\u2013-]*(\+|%|m²)?$/.test(k) && /\d/.test(k) && /[\s+,%²]/.test(k)) return s.match(/^\s*/)[0] + '\u2066' + k + '\u2069' + s.match(/\s*$/)[0];
    if (/^\d[\d,]* m²$/.test(k)) return s.match(/^\s*/)[0] + '\u2066' + k + '\u2069' + s.match(/\s*$/)[0];
    if (!/[A-Za-z]/.test(k)) return null;
    var v = lookup(k);
    if (v == null) return null;
    return s.match(/^\s*/)[0] + v + s.match(/\s*$/)[0];
  }
  BQ.t = function (s) { return BQ.lang === 'ar' ? (tr(s) || s) : s; };

  var texts = new Map();
  var attrs = new Map();
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function skipped(el) { return !el || (el.closest && el.closest('script,style,[data-bq-skip]')); }
  function doText(n) {
    var v = n.nodeValue;
    var rec = texts.get(n);
    if (rec && rec[1] === v) return;
    var p = n.parentNode;
    if (!p || skipped(p.nodeType === 1 ? p : null)) return;
    var t = tr(v);
    if (t != null && t !== v) { texts.set(n, [v, t]); n.nodeValue = t; }
  }
  function doEl(el) {
    if (el.nodeType !== 1 || skipped(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var v = el.getAttribute(a);
      var rec = attrs.get(el) || {};
      if (rec[a] && rec[a][1] === v) continue;
      var t = tr(v);
      if (t != null && t !== v) { rec[a] = [v, t]; attrs.set(el, rec); el.setAttribute(a, t); }
    }
    if (el.hasAttribute('data-bq-lang')) {
      var want = BQ.lang === 'ar' ? 'English' : 'العربية';
      if (el.textContent !== want) el.textContent = want;
      el.setAttribute('lang', BQ.lang === 'ar' ? 'en' : 'ar');
    }
  }
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) { doText(node); return; }
    if (node.nodeType !== 1 || skipped(node)) return;
    doEl(node);
    var w = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doEl(n); }
  }
  var obs = new MutationObserver(function (muts) {
    if (BQ.lang !== 'ar') return;
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doEl(m.target);
      else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
    }
  });
  function setDir() {
    var ar = BQ.lang === 'ar';
    root.classList.toggle('bq-ar', ar);
    root.setAttribute('dir', ar ? 'rtl' : 'ltr');
    root.setAttribute('lang', ar ? 'ar' : 'en');
  }
  function apply() {
    setDir();
    walk(document.body);
    obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function restore() {
    obs.disconnect();
    texts.forEach(function (r, n) { if (n.nodeValue === r[1]) n.nodeValue = r[0]; });
    attrs.forEach(function (rec, el) { for (var a in rec) if (el.getAttribute(a) === rec[a][1]) el.setAttribute(a, rec[a][0]); });
    texts.clear(); attrs.clear();
    setDir();
    var t = document.querySelectorAll('[data-bq-lang]');
    for (var i = 0; i < t.length; i++) doEl(t[i]);
  }
  BQ.setLang = function (l) {
    l = l === 'ar' ? 'ar' : 'en';
    try { localStorage.setItem(KEY, l); } catch (e) {}
    if (l === BQ.lang) return;
    BQ.lang = l;
    window.dispatchEvent(new Event('bq-lang'));
    if (l === 'ar') apply(); else restore();
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('[data-bq-lang]');
    if (!a) return;
    e.preventDefault();
    BQ.setLang(BQ.lang === 'ar' ? 'en' : 'ar');
  }, true);

  var css = '' +
    'html.bq-ar{--display:"IBM Plex Sans Arabic","Plus Jakarta Sans",system-ui,sans-serif;--text:"IBM Plex Sans Arabic","Hanken Grotesk",system-ui,sans-serif}' +
    'html.bq-ar body{font-family:var(--text)}' +
    'html.bq-ar *{letter-spacing:0 !important}' +
    'html.bq-ar h1,html.bq-ar h2,html.bq-ar h3,html.bq-ar blockquote{line-height:1.3 !important}' +
    'html.bq-ar [style*="line-height: 0.9"],html.bq-ar [style*="line-height: 1;"],html.bq-ar [style*="line-height: 1.02"],html.bq-ar [style*="line-height: 1.04"],html.bq-ar [style*="line-height: 1.05"],html.bq-ar [style*="line-height: 1.1;"]{line-height:1.3 !important}' +
    'html.bq-ar [style*="text-align: left"]{text-align:right !important}' +
    'html.bq-ar svg:has(path[d^="M5 12h14"]),html.bq-ar svg:has(path[d^="M19 12H5"]){transform:scaleX(-1)}' +
    'html.bq-ar input,html.bq-ar select,html.bq-ar textarea{font-family:var(--text)}' +
    'html.bq-ar [lang="en"]{font-family:"Hanken Grotesk",var(--text)}' +
    'html.bq-ar .fdk{right:auto !important;left:24px}' +
    'html.bq-ar .ftip{right:auto !important;left:72px;transform:translate(-6px,-50%) !important}' +
    'html.bq-ar .fbtn:hover .ftip,html.bq-ar .fbtn:focus-visible .ftip{transform:translate(0,-50%) !important}' +
    'html.bq-ar .fteaser{padding:14px 16px 14px 40px;border-radius:20px 20px 20px 6px}' +
    'html.bq-ar .fteaser button.x{right:auto;left:8px}' +
    'html.bq-ar .cbp{transform-origin:bottom left}' +
    'html.bq-ar .cbx{margin-left:0;margin-right:auto}' +
    'html.bq-ar .cbm.bot{border-radius:18px 18px 6px 18px}html.bq-ar .cbm.me{border-radius:18px 18px 18px 6px}' +
    'html.bq-ar .aftile{padding:16px 18px 16px 44px;text-align:right}html.bq-ar .aftile i{right:auto;left:16px}' +
    'html.bq-ar .afsum dd{text-align:left}' +
    'html.bq-ar .hide-sm[style*="right: clamp"]{right:auto !important;left:clamp(28px,4vw,56px)}' +
    'html.bq-ar .lv{margin-inline-end:8px}' +
    '@media (max-width:560px){html.bq-ar .fdk{left:16px}}';
  function addCss() {
    if (document.getElementById('bq-i18n-css')) return;
    var st = document.createElement('style');
    st.id = 'bq-i18n-css';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  /* Link every condition or treatment name in lists to its own page. */
  var LINKABLE = 'a[href="New-Condition.dc.html"],a[href="New-Treat.dc.html"].ntag,a[href="New-Treat.dc.html"].tag,a[data-bq-page]';
  function pageFor(t) {
    var P = window.BQ_PAGES || {};
    var k = t.toLowerCase().replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '');
    return P[k] || null;
  }
  function linkFix(a) {
    if (!a || a.nodeType !== 1) return;
    var first = a.firstElementChild && a.firstElementChild.tagName === 'SPAN' ? a.firstElementChild : null;
    var txt = (first && first.textContent.trim()) || a.textContent.trim();
    var f = pageFor(txt);
    if (!a.hasAttribute('data-bq-page')) a.setAttribute('data-bq-page', a.getAttribute('href') || '');
    var want = f || a.getAttribute('data-bq-page');
    if (a.getAttribute('href') !== want) a.setAttribute('href', want);
  }
  function linkAll(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches && root.matches(LINKABLE)) linkFix(root);
    var l = root.querySelectorAll ? root.querySelectorAll(LINKABLE) : [];
    for (var i = 0; i < l.length; i++) linkFix(l[i]);
  }
  var lobs = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i], t = m.target.nodeType === 3 ? m.target.parentElement : m.target;
      var a = t && t.closest ? t.closest(LINKABLE) : null;
      if (a) linkFix(a);
      for (var j = 0; j < m.addedNodes.length; j++) linkAll(m.addedNodes[j].nodeType === 3 ? m.addedNodes[j].parentElement : m.addedNodes[j]);
    }
  });
  function startLinks() { linkAll(document.body); lobs.observe(document.body, { subtree: true, childList: true, characterData: true }); }
  if (document.body) startLinks(); else document.addEventListener('DOMContentLoaded', startLinks);
  addCss();
  if (BQ.lang === 'ar') {
    setDir();
    if (document.body) apply();
    else document.addEventListener('DOMContentLoaded', apply);
  }
})();
