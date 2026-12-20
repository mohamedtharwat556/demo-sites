/* مطبوخ بحب — v2 */
(function () {
  'use strict';
  var WA_GROUP = 'https://chat.whatsapp.com/CtoP26NJM9gH58QxkCqoKr?s=cl&p=i&iam=2';
  var KEY = 'mbh_cart_v2';

  /* ---- loader (short) ---- */
  var loader = document.getElementById('loader');
  function killLoader() { if (loader) { loader.classList.add('done'); setTimeout(function () { loader && loader.remove(); }, 420); } }
  window.addEventListener('load', function () { setTimeout(killLoader, 260); });
  setTimeout(killLoader, 900);

  /* ---- bar ---- */
  var bar = document.getElementById('bar');
  function onScroll() {
    var y = window.scrollY || 0;
    if (bar) bar.classList.toggle('stuck', y > 40);
    // parallax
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
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revs.forEach(function (el, i) { el.style.transitionDelay = (Math.min(i % 4, 3) * 60) + 'ms'; io.observe(el); });
  } else { revs.forEach(function (el) { el.classList.add('in'); }); }

  /* ---- book ---- */
  var bookEl = document.getElementById('bookEl');
  var pages = bookEl ? [].slice.call(bookEl.querySelectorAll('.page')).sort(function (a, b) {
    return (+a.dataset.i) - (+b.dataset.i);
  }) : [];
  var labels = ['الغلاف', 'أصناف اللحوم', 'أصناف الفراخ', 'محاشي ومقبلات'];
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
    pages.forEach(function (p, i) {
      p.style.zIndex = i < cur ? 0 : (6 - i);
      p.classList.toggle('flipped', i < cur);
    });
    if (dotsBox) [].forEach.call(dotsBox.children, function (d, i) { d.classList.toggle('on', i === cur); });
    if (pgLabel) pgLabel.textContent = labels[cur] || '';
    if (prevBtn) prevBtn.disabled = cur === 0;
    if (nextBtn) nextBtn.disabled = cur === pages.length - 1;
  }
  function go(i) {
    if (!pages.length) return;
    cur = Math.max(0, Math.min(pages.length - 1, i));
    paint();
  }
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
    bookEl.addEventListener('touchstart', function (e) {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    bookEl.addEventListener('touchend', function (e) {
      if (!tracking) return; tracking = false;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
      if (dx < 0) go(cur + 1); else go(cur - 1);
    }, { passive: true });
  }
  paint();

  /* ---- cart ---- */
  var dishes = {};
  [].forEach.call(document.querySelectorAll('.item'), function (el) {
    dishes[el.dataset.id] = { id: el.dataset.id, name: el.dataset.name, price: +el.dataset.price, unit: el.dataset.unit || '' };
  });
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cart = {}; }

  var elCount = document.getElementById('cartCount');
  var elBarCount = document.getElementById('barCount');
  var elBarTotal = document.getElementById('barTotal');
  var elTotal = document.getElementById('cartTotal');
  var elItems = document.getElementById('cartItems');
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
  function render() {
    var t = totals(), has = t.c > 0;
    if (elCount) { elCount.textContent = t.c; elCount.classList.toggle('on', has); }
    if (elBarCount) elBarCount.textContent = t.c;
    if (elBarTotal) elBarTotal.textContent = money(t.s);
    if (elTotal) elTotal.textContent = money(t.s);
    if (barEl) barEl.classList.toggle('on', has);
    if (fab) fab.classList.toggle('hide', has && window.innerWidth <= 720);
    if (elItems) {
      if (!has) { elItems.innerHTML = '<p class="empty">السلة فاضية.<br>افتح الكتاب ودوس + على اللي يعجبك.</p>'; }
      else {
        var h = '';
        Object.keys(cart).forEach(function (id) {
          var d = dishes[id]; if (!d) return;
          var q = cart[id];
          h += '<div class="line" data-line="' + id + '"><div class="line__n">' + d.name +
            '<small>' + d.unit + ' · ' + money(d.price) + '</small></div>' +
            '<div class="line__q"><button data-dec aria-label="تقليل">−</button><b>' + q + '</b><button data-inc aria-label="زيادة">+</button></div>' +
            '<div class="line__p">' + money(q * d.price) + '</div></div>';
        });
        elItems.innerHTML = h;
      }
    }
  }
  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      var li = add.closest('.item'); if (!li) return;
      cart[li.dataset.id] = (cart[li.dataset.id] || 0) + 1;
      save(); render();
      add.classList.add('added'); add.textContent = '✓';
      setTimeout(function () { add.classList.remove('added'); add.textContent = '+'; }, 1100);
      return;
    }
    var line = e.target.closest('[data-line]');
    if (line) {
      var id = line.dataset.line;
      if (e.target.closest('[data-inc]')) { cart[id]++; save(); render(); }
      if (e.target.closest('[data-dec]')) { cart[id]--; if (cart[id] <= 0) delete cart[id]; save(); render(); }
    }
  });

  function openDrawer() { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  function closeDrawer() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  var oc = document.getElementById('openCart'), cc = document.getElementById('closeCart'), cb = document.getElementById('cartBtn');
  if (oc) oc.addEventListener('click', openDrawer);
  if (cb) cb.addEventListener('click', openDrawer);
  if (cc) cc.addEventListener('click', closeDrawer);
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target === drawer) closeDrawer(); });

  function message() {
    var L = ['طلب جديد من موقع مطبوخ بحب 🥘', ''];
    Object.keys(cart).forEach(function (id) {
      var d = dishes[id]; if (!d) return;
      L.push('• ' + d.name + (d.unit ? ' (' + d.unit + ')' : '') + ' × ' + cart[id] + ' = ' + money(cart[id] * d.price));
    });
    L.push('', 'الإجمالي: ' + money(totals().s));
    var who = document.getElementById('customer');
    if (who && who.value.trim()) L.push('', 'الاسم والمنطقة: ' + who.value.trim());
    L.push('', 'في انتظار تأكيد الطلب والتوصيل 🙏');
    return L.join('\n');
  }
  var toastEl = document.getElementById('toast');
  var toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 3400);
  }
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(txt).catch(function () { return fallbackCopy(txt); });
    }
    return Promise.resolve(fallbackCopy(txt));
  }
  function fallbackCopy(txt) {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }
  function openGroup() {
    var w = window.open(WA_GROUP, '_blank', 'noopener');
    if (!w) location.href = WA_GROUP;
  }
  function send() {
    if (totals().c === 0) { openDrawer(); return; }
    copyText(message());
    toast('الطلب اتنسخ — الصقه في الجروب 📋');
    setTimeout(openGroup, 220);
  }
  function copyOnly() {
    if (totals().c === 0) { openDrawer(); return; }
    copyText(message());
    toast('الطلب اتنسخ — الصقه في الجروب 📋');
  }
  var so = document.getElementById('sendOrder'), co = document.getElementById('checkout'), cp = document.getElementById('copyOrder');
  if (so) so.addEventListener('click', send);
  if (co) co.addEventListener('click', send);
  if (cp) cp.addEventListener('click', copyOnly);
  [].forEach.call(document.querySelectorAll('.js-order'), function (a) {
    a.addEventListener('click', function (e) {
      if (totals().c > 0) { e.preventDefault(); send(); }
    });
  });

  /* ---- QR ---- */
  var qrHost = document.getElementById('qr');
  if (qrHost && typeof qrcode === 'function') {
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
