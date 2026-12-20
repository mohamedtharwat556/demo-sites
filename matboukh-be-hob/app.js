/* مطعم أبو ثروت — v11 */
(function () {
  'use strict';
  var WA_GROUP = '';
  var KEY = 'mbh_cart_v9';

  /* ---- loader ---- */
  var loader = document.getElementById('loader');
  function killLoader() { if (loader) { loader.classList.add('done'); setTimeout(function () { loader && loader.remove(); }, 420); } }
  window.addEventListener('load', function () { setTimeout(killLoader, 260); });
  setTimeout(killLoader, 900);

  /* ---- bar + parallax ---- */
  var bar = document.getElementById('bar');
  function onScroll() {
    var y = window.scrollY || 0;
    if (bar) bar.classList.toggle('stuck', y > 40);
    [].forEach.call(document.querySelectorAll('[data-par]'), function (img) {
      var r = img.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      var off = (r.top + r.height / 2 - window.innerHeight / 2) * parseFloat(img.getAttribute('data-par'));
      img.style.transform = 'translateY(' + off.toFixed(1) + 'px) scale(1.12)';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- reveal ---- */
  var revs = [].slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revs.forEach(function (el, i) { el.style.transitionDelay = (Math.min(i % 4, 3) * 60) + 'ms'; io.observe(el); });
  } else { revs.forEach(function (el) { el.classList.add('in'); }); }

  /* ---- book ---- */
  var bookEl = document.getElementById('bookEl');
  var pages = bookEl ? [].slice.call(bookEl.querySelectorAll('.page')).sort(function (a, b) { return (+a.dataset.i) - (+b.dataset.i); }) : [];
  var labels = pages.map(function (p, i) { var hh = p.querySelector('.pg__head h3'); return hh ? hh.textContent.trim() : (i === 0 ? 'الغلاف' : 'صفحة ' + i); });
  var cur = 0;
  var dotsBox = document.getElementById('dots');
  var pgLabel = document.getElementById('pgLabel');
  var prevBtn = document.getElementById('prevPage');
  var nextBtn = document.getElementById('nextPage');
  if (dotsBox) {
    pages.forEach(function (p, i) {
      var b = document.createElement('button');
      b.setAttribute('aria-label', labels[i] || ('صفحة ' + i));
      b.addEventListener('click', function () { go(i); });
      dotsBox.appendChild(b);
    });
  }
  function paint() {
    pages.forEach(function (p, i) { p.style.zIndex = i < cur ? 0 : (6 - i); p.classList.toggle('flipped', i < cur); });
    if (dotsBox) [].forEach.call(dotsBox.children, function (d, i) { d.classList.toggle('on', i === cur); });
    if (pgLabel) pgLabel.textContent = labels[cur] || '';
    if (prevBtn) prevBtn.disabled = cur === 0;
    if (nextBtn) nextBtn.disabled = cur === pages.length - 1;
  }
  function go(i) { if (!pages.length) return; cur = Math.max(0, Math.min(pages.length - 1, i)); paint(); }
  if (prevBtn) prevBtn.addEventListener('click', function () { go(cur - 1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { go(cur + 1); });
  var openBtn = document.getElementById('openBook');
  if (openBtn) openBtn.addEventListener('click', function () { go(1); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') go(cur + 1);
    if (e.key === 'ArrowRight') go(cur - 1);
  });
  if (bookEl) {
    var sx = 0, sy = 0, tracking = false;
    bookEl.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true; }, { passive: true });
    bookEl.addEventListener('touchend', function (e) {
      if (!tracking) return; tracking = false;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
      if (dx < 0) go(cur + 1); else go(cur - 1);
    }, { passive: true });
  }
  paint();

  /* فهرس المنيو: الضغط على قسم يوديك لصفحته */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-go]') : null;
    if (!t) return;
    e.preventDefault();
    var n = +t.getAttribute('data-go');
    if (n === 1 && cur === 0) n = 1;
    go(n);
  });

  /* ---- dishes ---- */
  var dishes = {};
  [].forEach.call(document.querySelectorAll('.item[data-id]'), function (el) {
    dishes[el.dataset.id] = { id: el.dataset.id, name: el.dataset.name, price: +el.dataset.price, unit: el.dataset.unit || '' };
  });
  var rows = [].slice.call(document.querySelectorAll('.item[data-id]'));

  /* steppers in menu rows */
  rows.forEach(function (el) {
    var plus = el.querySelector('[data-add]');
    if (!plus) return;
    var minus = document.createElement('button');
    minus.className = 'minus';
    minus.type = 'button';
    minus.setAttribute('data-dec-row', el.dataset.id);
    minus.setAttribute('aria-label', 'قلل ' + el.dataset.name);
    minus.textContent = '−';
    var qty = document.createElement('b');
    qty.className = 'qty';
    qty.setAttribute('data-qty', el.dataset.id);
    plus.parentNode.insertBefore(minus, plus);
    plus.parentNode.insertBefore(qty, plus);
  });

  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cart = {}; }
  Object.keys(cart).forEach(function (k) { if (!dishes[k] || !cart[k]) delete cart[k]; });

  var elCount = document.getElementById('cartCount');
  var elBarCount = document.getElementById('barCount');
  var elBarTotal = document.getElementById('barTotal');
  var elTotal = document.getElementById('cartTotal');
  var elItems = document.getElementById('cartItems');
  var elText = document.getElementById('orderText');
  var barEl = document.getElementById('cartbar');
  var drawer = document.getElementById('drawer');
  var fab = document.getElementById('fab');

  function money(n) { return n.toLocaleString('en-US') + ' ج.م'; }
  function totals() {
    var c = 0, s = 0;
    Object.keys(cart).forEach(function (id) { var q = cart[id]; if (q && dishes[id]) { c += q; s += q * dishes[id].price; } });
    return { c: c, s: s };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }

  function orderText() {
    var L = ['طلب جديد من موقع مطعم أبو ثروت 🥘', ''];
    Object.keys(cart).forEach(function (id) {
      var d = dishes[id]; if (!d || !cart[id]) return;
      L.push('• ' + d.name + (d.unit ? ' (' + d.unit + ')' : '') + ' × ' + cart[id] + ' = ' + money(cart[id] * d.price));
    });
    L.push('', 'الإجمالي: ' + money(totals().s));
    var who = document.getElementById('customer');
    if (who && who.value.trim()) L.push('', 'الاسم والمنطقة: ' + who.value.trim());
    L.push('', 'في انتظار تأكيد الطلب والتوصيل 🙏');
    return L.join('\n');
  }

  function render() {
    var t = totals(), has = t.c > 0;
    if (elCount) { elCount.textContent = t.c; elCount.classList.toggle('on', has); }
    if (elBarCount) elBarCount.textContent = t.c;
    if (elBarTotal) elBarTotal.textContent = money(t.s);
    if (elTotal) elTotal.textContent = money(t.s);
    if (barEl) barEl.classList.toggle('on', has);
    if (fab) fab.classList.toggle('hide', has && window.innerWidth <= 720);

    rows.forEach(function (el) {
      var id = el.dataset.id, q = cart[id] || 0;
      var qb = el.querySelector('[data-qty]'), mn = el.querySelector('[data-dec-row]');
      if (qb) { qb.textContent = q; qb.classList.toggle('on', q > 0); }
      if (mn) mn.classList.toggle('on', q > 0);
    });

    if (elItems) {
      if (!has) { elItems.innerHTML = '<p class="empty">السلة فاضية.<br>افتح الكتاب ودوس + على اللي يعجبك.</p>'; }
      else {
        var h = '';
        Object.keys(cart).forEach(function (id) {
          var d = dishes[id]; if (!d || !cart[id]) return;
          h += '<div class="line" data-line="' + id + '"><div class="line__n">' + d.name +
            '<small>' + (d.unit ? d.unit + ' · ' : '') + money(d.price) + '</small></div>' +
            '<div class="line__q"><button data-dec aria-label="تقليل">−</button><b>' + cart[id] + '</b><button data-inc aria-label="زيادة">+</button></div>' +
            '<div class="line__p">' + money(cart[id] * d.price) + '</div></div>';
        });
        elItems.innerHTML = h;
      }
    }
    if (elText) elText.value = has ? orderText() : '';
  }

  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      var li = add.closest('.item'); if (!li) return;
      cart[li.dataset.id] = (cart[li.dataset.id] || 0) + 1;
      save(); render();
      add.classList.add('added'); add.textContent = '✓';
      setTimeout(function () { add.classList.remove('added'); add.textContent = '+'; }, 900);
      return;
    }
    var dec = e.target.closest('[data-dec-row]');
    if (dec) {
      var id = dec.getAttribute('data-dec-row');
      cart[id] = (cart[id] || 0) - 1;
      if (cart[id] <= 0) delete cart[id];
      save(); render(); return;
    }
    var line = e.target.closest('[data-line]');
    if (line) {
      var lid = line.dataset.line;
      if (e.target.closest('[data-inc]')) { cart[lid]++; save(); render(); }
      if (e.target.closest('[data-dec]')) { cart[lid]--; if (cart[lid] <= 0) delete cart[lid]; save(); render(); }
    }
  });

  function openDrawer() { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; render(); }
  function closeDrawer() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  var oc = document.getElementById('openCart'), cc = document.getElementById('closeCart'), cb = document.getElementById('cartBtn');
  if (oc) oc.addEventListener('click', openDrawer);
  if (cb) cb.addEventListener('click', openDrawer);
  if (cc) cc.addEventListener('click', closeDrawer);
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target === drawer) closeDrawer(); });

  var toastEl = document.getElementById('toast');
  var toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 3800);
  }

  /* copy: sync first (works inside the click), then clipboard API */
  function copyNow(txt) {
    var ok = false;
    var ta = document.createElement('textarea');
    ta.value = txt;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;padding:0;border:0';
    document.body.appendChild(ta);
    ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length);
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { navigator.clipboard.writeText(txt); } catch (e) {}
    }
    return ok;
  }
  function openGroup() {
    if (!WA_GROUP) { toast('الطلب اتنسخ — الصقه في واتساب المطعم بعد إضافة الرقم'); return; }
    var w = window.open(WA_GROUP, '_blank', 'noopener');
    if (!w) location.href = WA_GROUP;
  }
  function send() {
    if (totals().c === 0) { openDrawer(); return; }
    var txt = orderText();
    if (elText) elText.value = txt;
    var ok = copyNow(txt);
    if (!ok) { openDrawer(); toast('الطلب جاهز — دوس «انسخ الطلب»'); return; }
    toast('الطلب اتنسخ كامل — الصقه في واتساب المطعم 📋');
    openGroup();
  }
  function copyOnly() {
    if (totals().c === 0) { openDrawer(); return; }
    var txt = orderText();
    if (elText) elText.value = txt;
    var ok = copyNow(txt);
    toast(ok ? 'الطلب اتنسخ كامل 📋' : 'حدد النص من الخانة وانسخه');
  }
  var so = document.getElementById('sendOrder'), co = document.getElementById('checkout'), cp = document.getElementById('copyOrder');
  if (so) so.addEventListener('click', send);
  if (co) co.addEventListener('click', send);
  if (cp) cp.addEventListener('click', copyOnly);
  [].forEach.call(document.querySelectorAll('.js-order'), function (a) {
    a.addEventListener('click', function (e) { if (totals().c > 0) { e.preventDefault(); send(); } });
  });
  var who = document.getElementById('customer');
  if (who) who.addEventListener('input', function () { if (elText && totals().c) elText.value = orderText(); });

  /* ---- QR ---- */
  var qrHost = document.getElementById('qr');
  if (qrHost && WA_GROUP && typeof qrcode === 'function') {
    try {
      var qr = qrcode(0, 'M');
      qr.addData(WA_GROUP);
      qr.make();
      qrHost.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 1, scalable: true });
      var svg = qrHost.querySelector('svg');
      if (svg) { svg.setAttribute('width', '100%'); svg.removeAttribute('height'); }
    } catch (e) {}
  }

  render();
})();
