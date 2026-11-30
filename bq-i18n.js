/* Barraquer UAE: EN / AR language switch.
   Reads the Arabic dictionary from bq-ar.js (window.BQ_AR), translates the rendered page text,
   switches the page to right-to-left, and remembers the visitor's choice. */
(function () {
  var KEY = 'bq-lang';
  var BQ = window.BQ = window.BQ || {};
  var root = document.documentElement;
  function readLang() { try { return localStorage.getItem(KEY) === 'ar' ? 'ar' : 'en'; } catch (e) { return 'en'; } }
  /* On the published site each language has its own URL: English is the default, Arabic lives under /ar. */
  var FORCE = window.BQ_FORCE_LANG === 'ar' || window.BQ_FORCE_LANG === 'en' ? window.BQ_FORCE_LANG : null;
  BQ.lang = FORCE || readLang();
  /* CMS live link: content published from the admin panel (prototype stores it in this browser). */
  var CMS_KEY = 'bq-cms';
  function readCms() { try { var c = JSON.parse(localStorage.getItem(CMS_KEY) || 'null'); return c && typeof c === 'object' ? c : null; } catch (e) { return null; } }
  BQ.cms = readCms();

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
    var C = BQ.cms, pad = function (v) { return s.match(/^\s*/)[0] + v + s.match(/\s*$/)[0]; };
    if (BQ.lang !== 'ar') return (C && C.te && C.te[k] != null) ? pad(C.te[k]) : null;
    if (C && C.ta && C.ta[k] != null) return pad(C.ta[k]);
    if (C && C.te && C.te[k] != null && !/[A-Za-z]/.test(C.te[k])) k = norm(C.te[k]);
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
    if (BQ.cms) cmsEl(el);
    if (el.hasAttribute('data-bq-lang')) {
      var want = BQ.lang === 'ar' ? 'English' : 'العربية';
      if (el.textContent !== want) el.textContent = want;
      el.setAttribute('lang', BQ.lang === 'ar' ? 'en' : 'ar');
    }
  }
  var cmsEls = new Set();
  function origOf(n) { var r = texts.get(n); return r ? r[0] : n.nodeValue; }
  function cmsEl(el) {
    var C = BQ.cms, ar = BQ.lang === 'ar';
    var tag = el.tagName;
    if (tag === 'A' && C.href) { var h = el.getAttribute('data-bq-href') || el.getAttribute('href'); if (h && C.href[h] != null) { el.setAttribute('data-bq-href', h); if (el.getAttribute('href') !== C.href[h]) el.setAttribute('href', C.href[h]); } }
    if (tag === 'IMG') {
      var o = el.getAttribute('data-bq-src') || el.getAttribute('src');
      var ok = o ? o.replace(/^(\.\.\/|\.\/)+/, '') : o; if (C.src && ok && C.src[ok] != null && C.src[o] == null) C.src[o] = C.src[ok]; if (C.alt && ok && C.alt[ok] && !C.alt[o]) C.alt[o] = C.alt[ok];
      if (o && C.src && C.src[o] != null) { el.setAttribute('data-bq-src', o); if (el.getAttribute('src') !== C.src[o]) el.setAttribute('src', C.src[o]); }
      if (o && C.alt && C.alt[o]) { var av = ar ? C.alt[o].ar : C.alt[o].en; if (!el.hasAttribute('data-bq-alt')) el.setAttribute('data-bq-alt', el.getAttribute('alt') || ''); if (av != null && el.getAttribute('alt') !== av) el.setAttribute('alt', av); }
    }
    if (el.querySelector && el.querySelector(':scope > br') && /^(H1|H2|H3|P|SPAN|A|BUTTON|STRONG|B)$/.test(tag)) {
      cmsEls.add(el);
      if (!el.__bqOrig) { var parts = []; for (var i = 0; i < el.childNodes.length; i++) { var c = el.childNodes[i]; if (c.nodeType === 3) parts.push(origOf(c)); } el.__bqOrig = parts; }
      var key = norm(el.__bqOrig.join(' '));
      var val = ar ? (C.ta && C.ta[key]) : (C.te && C.te[key]);
      if (val != null) {
        var first = true;
        for (var j = 0; j < el.childNodes.length; j++) { var d = el.childNodes[j]; if (d.nodeType === 3) { var nv = first ? val : ''; if (d.nodeValue !== nv) { d.nodeValue = nv; texts.set(d, [d.nodeValue, nv]); } first = false; } else if (d.tagName === 'BR') d.style.display = 'none'; }
      }
    }
  }
  function keyText(el) { if (el.__bqOrig) return norm(el.__bqOrig.join(' ')); var t = []; for (var i = 0; i < el.childNodes.length; i++) { var c = el.childNodes[i]; if (c.nodeType === 3) t.push(origOf(c)); } return norm(t.join(' ')); }
  function cmsPost() {
    var C = BQ.cms; if (!C || !document.body) return;
    var i, j, els;
    if (C.hideSec && C.hideSec.length) { els = document.querySelectorAll('h1,h2'); for (i = 0; i < els.length; i++) if (C.hideSec.indexOf(keyText(els[i])) >= 0) { var sec = els[i].closest('section'); if (sec && sec.style.display !== 'none') { sec.style.display = 'none'; sec.setAttribute('data-bq-hid', '1'); } } }
    var hideAt = function (list, sel) { if (!list || !list.length) return; var ee = document.querySelectorAll(sel); for (var x = 0; x < ee.length; x++) if (list.indexOf(keyText(ee[x])) >= 0) { var it = ee[x].closest('option') || ee[x].closest('li') || ee[x].closest('.tcard'); if (it && it.style.display !== 'none') { it.style.display = 'none'; it.setAttribute('data-bq-hid', '1'); } } };
    hideAt(C.hideDoc, 'span, option, b, h3');
    if (document.getElementById('n-hero')) hideAt(C.hideHome, '#team a.ndoc span');
    if (C.addDoc && C.addDoc.length) {
      var ul = document.querySelector('#team ul[aria-live]');
      if (ul && ul.querySelector('li:not([data-bq-add])')) for (j = 0; j < C.addDoc.length; j++) {
        var D = C.addDoc[j], ar = BQ.lang === 'ar';
        var li = ul.querySelector('li[data-bq-add="' + j + '"]');
        if (!li) { li = ul.querySelector('li:not([data-bq-add])').cloneNode(true); li.setAttribute('data-bq-add', String(j)); li.setAttribute('data-bq-skip', '1'); ul.appendChild(li); }
        else if (li !== ul.lastElementChild && !li.nextElementSibling.hasAttribute('data-bq-add')) ul.appendChild(li);
        var sp = li.querySelectorAll(':scope > a > span'), n = sp.length;
        var want = [ar ? (D.nameAr || D.name) : D.name, ar ? (D.titleAr || D.title) : D.title, ar ? (D.focusAr || D.focus) : D.focus];
        for (var k = 0; k < 3 && n - 3 + k >= 0; k++) if (sp[n - 3 + k].textContent !== want[k]) sp[n - 3 + k].textContent = want[k] || '';
        var img = li.querySelector('img'); if (img) { if (D.photo && /^assets\//.test(D.photo)) D.photo = (window.BQ_ROOT || '') + D.photo; if (D.photo) { if (img.getAttribute('src') !== D.photo) img.setAttribute('src', D.photo); img.setAttribute('alt', want[0]); } else { img.style.visibility = 'hidden'; var ph = img.parentElement; if (ph && !ph.querySelector('[data-bq-ini]')) { var ini = document.createElement('span'); ini.setAttribute('data-bq-ini', '1'); ini.style.cssText = 'position:absolute;inset:0;display:flex;align-items:flex-end;padding:22px;font-family:var(--display);font-weight:500;font-size:80px;line-height:.8;letter-spacing:-.05em;color:#245A99'; ini.textContent = D.name.replace(/^Dr\.?\s*/, '').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); ph.appendChild(ini); } } }
      }
      var sel = document.getElementById('a-doctor');
      if (sel) for (j = 0; j < C.addDoc.length; j++) if (!sel.querySelector('option[data-bq-add="' + j + '"]')) { var op = document.createElement('option'); op.value = C.addDoc[j].name; op.textContent = C.addDoc[j].name; op.setAttribute('data-bq-add', String(j)); op.setAttribute('data-bq-skip', '1'); sel.appendChild(op); }
    }
  }
  var postT = 0;
  function schedPost() { if (!BQ.cms) return; clearTimeout(postT); postT = setTimeout(cmsPost, 30); }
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
    if (BQ.lang !== 'ar' && !BQ.cms) return;
    schedPost();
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
    obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['src', 'href']) });
    schedPost();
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
  function cmsReset() {
    var q = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
    q('[data-bq-hid]').forEach(function (e) { e.style.display = ''; e.removeAttribute('data-bq-hid'); });
    q('[data-bq-add],[data-bq-ini]').forEach(function (e) { e.parentNode && e.parentNode.removeChild(e); });
    q('[data-bq-href]').forEach(function (e) { e.setAttribute('href', e.getAttribute('data-bq-href')); e.removeAttribute('data-bq-href'); });
    q('[data-bq-src]').forEach(function (e) { e.setAttribute('src', e.getAttribute('data-bq-src')); e.removeAttribute('data-bq-src'); e.style.visibility = ''; });
    q('[data-bq-alt]').forEach(function (e) { e.setAttribute('alt', e.getAttribute('data-bq-alt')); e.removeAttribute('data-bq-alt'); });
    cmsEls.forEach(function (el) { var o = el.__bqOrig || [], k = 0; for (var j = 0; j < el.childNodes.length; j++) { var d = el.childNodes[j]; if (d.nodeType === 3) { if (k < o.length) d.nodeValue = o[k]; texts.delete(d); k++; } else if (d.tagName === 'BR') d.style.display = ''; } });
    cmsEls.clear();
  }
  window.addEventListener('storage', function (e) {
    if (e.key !== CMS_KEY) return;
    restore(); cmsReset();
    BQ.cms = readCms();
    if (BQ.lang === 'ar' || BQ.cms) apply();
  });
  BQ.setLang = function (l) {
    l = l === 'ar' ? 'ar' : 'en';
    try { localStorage.setItem(KEY, l); } catch (e) {}
    if (l === BQ.lang) return;
    BQ.lang = l;
    window.dispatchEvent(new Event('bq-lang'));
    if (l === 'ar') apply(); else { restore(); if (BQ.cms) apply(); }
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('[data-bq-lang]');
    if (!a) return;
    e.preventDefault();
    if (FORCE && window.BQ_ALT) { try { localStorage.setItem(KEY, BQ.lang === 'ar' ? 'en' : 'ar'); } catch (x) {} location.href = window.BQ_ALT + (location.hash || ''); return; }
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
  function route(h) {
    var R = window.BQ_ROUTES; if (!R || !h) return h;
    var m = h.match(/^(?:\.\/)?([A-Za-z0-9_-]+\.dc\.html)(#.*)?$/); if (!m || R[m[1]] == null) return h;
    var u = (window.BQ_ROOT || '') + (window.BQ_LANGBASE || '') + (R[m[1]] ? R[m[1]] + '/' : '');
    return (u || './') + (m[2] || '');
  }
  BQ.route = route;
  function routeAll(root) {
    if (!window.BQ_ROUTES || !root || root.nodeType !== 1) return;
    var l = [].slice.call(root.querySelectorAll ? root.querySelectorAll('a[href*=".dc.html"]') : []);
    if (root.matches && root.matches('a[href*=".dc.html"]')) l.push(root);
    for (var i = 0; i < l.length; i++) { var h = l[i].getAttribute('href'), r = route(h); if (r !== h) l[i].setAttribute('href', r); }
  }
  function linkFix(a) {
    if (!a || a.nodeType !== 1) return;
    var first = a.firstElementChild && a.firstElementChild.tagName === 'SPAN' ? a.firstElementChild : null;
    var txt = (first && first.textContent.trim()) || a.textContent.trim();
    var f = pageFor(txt);
    if (!a.hasAttribute('data-bq-page')) a.setAttribute('data-bq-page', a.getAttribute('href') || '');
    var want = route(f || a.getAttribute('data-bq-page'));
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
      for (var j = 0; j < m.addedNodes.length; j++) { var an = m.addedNodes[j].nodeType === 3 ? m.addedNodes[j].parentElement : m.addedNodes[j]; linkAll(an); routeAll(an); }
      if (m.type === 'attributes' && t && t.tagName === 'A') routeAll(t);
    }
  });
  function startLinks() { linkAll(document.body); routeAll(document.body); var lo = { subtree: true, childList: true, characterData: true }; if (window.BQ_ROUTES) { lo.attributes = true; lo.attributeFilter = ['href']; } lobs.observe(document.body, lo); }
  if (document.body) startLinks(); else document.addEventListener('DOMContentLoaded', startLinks);
  addCss();
  if (BQ.lang !== 'ar' && BQ.cms) {
    if (document.body) apply(); else document.addEventListener('DOMContentLoaded', apply);
  }
  if (BQ.lang === 'ar') {
    setDir();
    if (document.body) apply();
    else document.addEventListener('DOMContentLoaded', apply);
  }
})();
