/* مطبوخ بحب — interactions */
(function () {
  'use strict';

  var WA_NUMBER = '201157851753';
  var STORE = 'mbh_cart_v1';

  /* ---------- loader ---------- */
  var loader = document.getElementById('loader');
  function hideLoader() {
    if (!loader) return;
    loader.classList.add('is-done');
    setTimeout(function () { loader.remove(); }, 900);
  }
  window.addEventListener('load', function () { setTimeout(hideLoader, 450); });
  setTimeout(hideLoader, 2600); // safety net

  /* ---------- topbar stuck ---------- */
  var topbar = document.getElementById('topbar');
  var heroImg = document.getElementById('heroImg');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (topbar) topbar.classList.toggle('is-stuck', y > 60);
    if (heroImg && y < window.innerHeight * 1.2) {
      heroImg.style.setProperty('--hp', (y * 0.18).toFixed(1) + 'px');
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal ---------- */
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = (Math.min(i % 4, 3) * 70) + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- menu tabs ---------- */
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  var panels = [].slice.call(document.querySelectorAll('.menu__panel'));
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var cat = tab.getAttribute('data-cat');
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        p.classList.toggle('is-active', p.getAttribute('data-panel') === cat);
      });
    });
  });

  /* ---------- cart ---------- */
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { cart = {}; }

  var cartCount = document.getElementById('cartCount');
  var barCount = document.getElementById('barCount');
  var barTotal = document.getElementById('barTotal');
  var cartTotal = document.getElementById('cartTotal');
  var cartItems = document.getElementById('cartItems');
  var orderbar = document.getElementById('orderbar');
  var fab = document.getElementById('fabWa');
  var drawer = document.getElementById('drawer');

  var dishes = {};
  [].slice.call(document.querySelectorAll('.dish')).forEach(function (d) {
    dishes[d.getAttribute('data-id')] = {
      id: d.getAttribute('data-id'),
      name: d.getAttribute('data-name'),
      price: parseInt(d.getAttribute('data-price'), 10),
      unit: d.getAttribute('data-unit') || ''
    };
  });

  function money(n) { return n.toLocaleString('en-US') + ' ج.م'; }

  function totals() {
    var count = 0, sum = 0;
    Object.keys(cart).forEach(function (id) {
      var q = cart[id];
      if (!q || !dishes[id]) return;
      count += q; sum += q * dishes[id].price;
    });
    return { count: count, sum: sum };
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(cart)); } catch (e) {}
  }

  function render() {
    var t = totals();
    var has = t.count > 0;
    if (cartCount) { cartCount.textContent = t.count; cartCount.classList.toggle('on', has); }
    if (barCount) barCount.textContent = t.count;
    if (barTotal) barTotal.textContent = money(t.sum);
    if (cartTotal) cartTotal.textContent = money(t.sum);
    if (orderbar) {
      orderbar.classList.toggle('is-on', has);
      orderbar.setAttribute('aria-hidden', has ? 'false' : 'true');
    }
    if (fab) fab.classList.toggle('is-hidden', has && window.innerWidth <= 720);

    if (cartItems) {
      if (!has) {
        cartItems.innerHTML = '<p class="drawer__empty">السلة فاضية.<br>اختار أصنافك من المنيو وابدأ الطلب.</p>';
      } else {
        var html = '';
        Object.keys(cart).forEach(function (id) {
          var d = dishes[id]; if (!d) return;
          var q = cart[id];
          html += '<div class="line" data-line="' + id + '">' +
            '<div class="line__name">' + d.name + '<small>' + d.unit + ' · ' + money(d.price) + '</small></div>' +
            '<div class="line__qty">' +
              '<button data-dec aria-label="تقليل">−</button><b>' + q + '</b>' +
              '<button data-inc aria-label="زيادة">+</button>' +
            '</div>' +
            '<div class="line__price">' + money(q * d.price) + '</div>' +
          '</div>';
        });
        cartItems.innerHTML = html;
      }
    }
  }

  function add(id) {
    cart[id] = (cart[id] || 0) + 1;
    save(); render();
  }
  function dec(id) {
    if (!cart[id]) return;
    cart[id] -= 1;
    if (cart[id] <= 0) delete cart[id];
    save(); render();
  }
  function inc(id) { add(id); }

  document.addEventListener('click', function (e) {
    var addBtn = e.target.closest('[data-add]');
    if (addBtn) {
      var card = addBtn.closest('.dish');
      if (!card) return;
      add(card.getAttribute('data-id'));
      addBtn.textContent = 'تمت الإضافة ✓';
      addBtn.classList.add('is-added');
      setTimeout(function () {
        addBtn.textContent = 'أضف للطلب';
        addBtn.classList.remove('is-added');
      }, 1400);
      return;
    }
    var line = e.target.closest('[data-line]');
    if (line) {
      var id = line.getAttribute('data-line');
      if (e.target.closest('[data-inc]')) inc(id);
      if (e.target.closest('[data-dec]')) dec(id);
    }
  });

  /* ---------- drawer ---------- */
  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }
  var openBtn = document.getElementById('openCart');
  var cartBtn = document.getElementById('cartBtn');
  var closeBtn = document.getElementById('closeCart');
  if (openBtn) openBtn.addEventListener('click', openDrawer);
  if (cartBtn) cartBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target === drawer) closeDrawer(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  /* ---------- whatsapp order ---------- */
  function orderMessage() {
    var lines = [];
    var t = totals();
    lines.push('طلب جديد من موقع مطبوخ بحب 🥘');
    lines.push('');
    Object.keys(cart).forEach(function (id) {
      var d = dishes[id]; if (!d) return;
      var q = cart[id];
      lines.push('• ' + d.name + (d.unit ? ' (' + d.unit + ')' : '') + ' × ' + q + ' = ' + money(q * d.price));
    });
    lines.push('');
    lines.push('الإجمالي: ' + money(t.sum));
    var who = document.getElementById('customer');
    var val = who && who.value ? who.value.trim() : '';
    if (val) { lines.push(''); lines.push('الاسم والمنطقة: ' + val); }
    lines.push('');
    lines.push('في انتظار تأكيد الطلب والتوصيل 🙏');
    return lines.join('\n');
  }
  function waLink(text) {
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
  }
  var sendBtn = document.getElementById('sendOrder');
  var checkoutBtn = document.getElementById('checkout');
  function go() {
    if (totals().count === 0) { openDrawer(); return; }
    window.open(waLink(orderMessage()), '_blank', 'noopener');
  }
  if (sendBtn) sendBtn.addEventListener('click', go);
  if (checkoutBtn) checkoutBtn.addEventListener('click', go);

  /* ---------- QR ---------- */
  var qrHost = document.getElementById('qr');
  if (qrHost && typeof qrcode === 'function') {
    try {
      var qr = qrcode(0, 'M');
      qr.addData(waLink('السلام عليكم، عايز أطلب من مطبوخ بحب'));
      qr.make();
      qrHost.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 1, scalable: true });
      var svg = qrHost.querySelector('svg');
      if (svg) { svg.setAttribute('width', '100%'); svg.removeAttribute('height'); }
    } catch (e) { /* QR optional */ }
  }

  render();
})();
