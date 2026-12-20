/* 🔊 «Прочитати англійською» для презентацій IT-англійської.
   Підключення в кінці <body>:  <script src="../../say.js"></script>
   Сам знаходить англійські фрази (.en, .re і рядки, де текст лише латиницею), ставить кнопку 🔊.
   Звук — заздалегідь згенеровані mp3 у ../say/<хеш>.mp3 (тека курсу); список наявних — ../say/index.js
   (window.SAY_HAVE). Кнопка зʼявляється лише для фрази, яка має файл. Генерація: animation/build/say/. */
(function () {
  'use strict';
  var SKIP = 'script,style,pre,code,svg,button,textarea,select,.mono,.uk,.rv-body,.rv-hint,.who,.label,.ptime,.badge,.tmr,.say,.th-n,.n,.nm';
  var BLOCK = 'h1,h2,h3,h4,p,li,td,th,blockquote,div,span';
  var CYR = /[А-Яа-яІіЇїЄєҐґ]/;
  var CODEISH = /[=(){}<>→←▾\[\]#$%^*\/\\|]|_{2,}/;
  var WORDPAREN = / \([A-Za-z][A-Za-z ,'’-]*\)/g;   // « (to)», « (HDD)» — пояснення словами, не код; перевіряємо без них

  function hash(s) {   // FNV-1a 32 → 8 hex; той самий у генераторі (він викликає SAY.collect у браузері)
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  function engText(el) {   // текст елемента без перекладів, підказок і коду
    var out = '';
    el.childNodes.forEach(function (n) {
      if (n.nodeType === 3) out += n.nodeValue;
      else if (n.nodeType === 1 && !n.matches(SKIP) && !(CYR.test(n.textContent) && !n.matches('.en,.re'))) out += engText(n);
    });
    return out;
  }
  function clean(t) {
    return t.replace(/\s+/g, ' ')
      .replace(/^[\s·•\-–—]*(\d+[a-z]?|[A-H])\s*[.·)]\s+/, '')     // «1 · », «2. », «2b · », «A · »
      .replace(/^\d+(?=[a-z])/, '')                              // «3ask …» — номер без пробілу
      .replace(/^[\s·•⭐✔✓°]+|[\s·•°]+$/g, '')
      .replace(/[\u{1F300}-\u{1FAFF}☀-➿]️?/gu, '')
      .replace(/\s+/g, ' ').trim();
  }
  var NOTE = /^(\d+[A-Z]{1,3}\.\d+|Figure\b|Example \d|Chapter \d|\d+(\.\d+)+ )|\bmin$| \+ |\b(INPUT|OUTPUT|PRINT|ENDIF|ENDWHILE|NEXT)\b/;   // коди цілей, підписи, псевдокод
  function ok(t) { return /[A-Za-z]{2}/.test(t) && !CYR.test(t) && !CODEISH.test(t.replace(WORDPAREN, '')) && !NOTE.test(t) && t.length <= 400; }
  function directText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /[A-Za-z]{2}/.test(n.nodeValue)) return true;
    return false;
  }

  function collect() {   // [{el, text, h}] — у порядку документа
    var res = [], taken = [];
    function inside(el) { for (var i = 0; i < taken.length; i++) if (taken[i] !== el && taken[i].contains(el)) return true; return false; }
    var all = document.querySelectorAll('.slide ' + BLOCK.split(',').join(',.slide '));
    all.forEach(function (el) {
      if (el.closest(SKIP) || inside(el)) return;
      var isEn = el.matches('.en,.re');
      if (!isEn) {
        if (el.tagName === 'SPAN' || !directText(el) || el.querySelector('.en,.re')) return;
      }
      var t = clean(engText(el));
      if (!ok(t)) return;
      taken.push(el); res.push({ el: el, text: t, h: hash(t) });
    });
    return res;
  }

  var audio = null, playing = null;
  function play(btn, h) {
    if (audio) { audio.pause(); if (playing) playing.classList.remove('on'); }
    if (playing === btn) { playing = null; return; }
    audio = new Audio(BASE + h + '.mp3'); playing = btn; btn.classList.add('on');
    audio.onended = audio.onerror = function () { btn.classList.remove('on'); if (playing === btn) playing = null; };
    audio.play().catch(function () { btn.classList.remove('on'); playing = null; });
  }

  var BASE = '../say/';
  function init() {
    var have = {}; (window.SAY_HAVE || []).forEach(function (h) { have[h] = 1; });
    var st = document.createElement('style');
    st.textContent = '.say{display:inline-flex;align-items:center;justify-content:center;width:1.55em;height:1.55em;margin:0 .1em 0 .35em;' +
      'padding:0;border:1.5px solid var(--border,#e7d9dd);border-radius:50%;background:var(--surface,#fff);cursor:pointer;' +
      'font-size:.72em;line-height:1;vertical-align:.12em;flex-shrink:0;opacity:.75;-webkit-tap-highlight-color:transparent}' +
      '.say:hover,.say.on{opacity:1;border-color:var(--blue,#0253b3)}.say.on{background:var(--sky,#e2e7f6)}' +
      '@media print{.say{display:none!important}}';
    document.head.appendChild(st);
    collect().forEach(function (p) {
      if (!have[p.h]) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'say'; b.textContent = '🔊';
      b.title = 'Прочитати англійською'; b.setAttribute('aria-label', 'Прочитати англійською: ' + p.text);
      b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); play(b, p.h); });
      b.addEventListener('keydown', function (e) { e.stopPropagation(); });
      if (p.el.matches('.en') && p.el.tagName === 'SPAN' && getComputedStyle(p.el).display === 'inline') p.el.after(b);   // у рядку тексту — після слова
      else { var tr = p.el.querySelector(':scope > .rv-hint, :scope > .rv-body'); if (tr) p.el.insertBefore(b, tr); else p.el.appendChild(b); }
    });
  }

  window.SAY = { collect: function () { return collect().map(function (p) { return { h: p.h, text: p.text }; }); } };
  if (window.SAY_COLLECT_ONLY) return;
  var s = document.createElement('script');
  s.src = BASE + 'index.js';
  s.onload = s.onerror = function () { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init(); };
  document.head.appendChild(s);
})();
