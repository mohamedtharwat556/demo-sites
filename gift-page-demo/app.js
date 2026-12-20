(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const ar = n => String(n).split('').map(d => AR[+d] ?? d).join('');

  /* ================= audio ================= */
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);

  const Audio = {
    ctx: null, master: null, delay: null, wet: null, on: true, playing: false, bar: 0, timer: null, level: 0.5,
    init() {
      if (this.ctx) return true;
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      this.ctx = new C();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
      this.delay = this.ctx.createDelay(1.0);
      this.delay.delayTime.value = 0.34;
      const fb = this.ctx.createGain(); fb.gain.value = 0.26;
      this.wet = this.ctx.createGain(); this.wet.gain.value = 0.22;
      this.delay.connect(fb); fb.connect(this.delay);
      this.delay.connect(this.wet); this.wet.connect(this.master);
      return true;
    },
    note(freq, t, dur = 1.7, gain = 0.13, type = 'sine') {
      const c = this.ctx;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = freq;
      const o2 = c.createOscillator(), g2 = c.createGain();
      o2.type = 'sine'; o2.frequency.value = freq * 3.01; g2.gain.value = 0.1;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); o2.connect(g2); g2.connect(g);
      g.connect(this.master); g.connect(this.delay);
      o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
    },
    noise(dur = 0.2, type = 'bandpass', f0 = 1200, f1 = 300, gain = 0.18) {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime;
      const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = type; f.Q.value = 1.1;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
      const g = c.createGain(); g.gain.value = gain;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t);
    },
    pop() { this.noise(0.16, 'bandpass', 1500, 260, 0.22); this.note(midi(84), this.ctx.currentTime, 0.18, 0.08, 'triangle'); },
    chime() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.note(midi(81), t, 1.1, 0.1); this.note(midi(88), t + 0.12, 1.3, 0.09); this.note(midi(93), t + 0.26, 1.6, 0.07);
    },
    tear() { this.noise(0.45, 'highpass', 800, 2600, 0.14); },
    /* D minor music-box loop: Dm - Bb - F - C */
    chords: [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [41, 48, 53, 57, 60], [48, 55, 60, 64, 67]],
    arp: [0, 2, 3, 4, 3, 2, 3, 2],
    mel: [[74, 77, 81, 79], [77, 74, 72, 74], [81, 79, 77, 76], [74, 72, 74, 69]],
    schedule() {
      if (!this.ctx) return;
      const e = 0.42, t0 = this.ctx.currentTime + 0.06;
      const ch = this.chords[this.bar % 4], mel = this.mel[this.bar % 4];
      for (let i = 0; i < 8; i++) this.note(midi(ch[this.arp[i]]), t0 + i * e, 1.5, 0.075, 'sine');
      [0, 3, 5, 7].forEach((pos, i) => this.note(midi(mel[i]), t0 + pos * e, 2.0, 0.1, 'sine'));
      this.note(midi(ch[0] - 12), t0, 3.0, 0.07, 'triangle');
      this.bar++;
      this.timer = setTimeout(() => this.schedule(), e * 8 * 1000 - 40);
    },
    start() {
      if (!this.init()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      if (this.playing) return;
      this.playing = true;
      const g = this.master.gain;
      g.cancelScheduledValues(this.ctx.currentTime);
      g.setTargetAtTime(this.on ? this.level : 0, this.ctx.currentTime, 0.6);
      this.schedule();
    },
    stop() {
      this.playing = false;
      clearTimeout(this.timer);
      if (this.master) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
    },
    toggle() {
      this.on = !this.on;
      if (this.ctx && this.playing) this.master.gain.setTargetAtTime(this.on ? this.level : 0, this.ctx.currentTime, 0.2);
      if (this.on && !this.playing) this.start();
      return this.on;
    }
  };

  /* ================= gate ================= */
  const gate = $('#gate'), gateForm = $('#gateForm'), pass = $('#pass'), card = $('.gate-card');
  let unlocked = false;
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    gate.classList.add('gone');
    document.body.classList.remove('locked');
    Audio.start();
    syncSound();
    setTimeout(() => gate.remove(), 1000);
  }
  gateForm.addEventListener('submit', e => {
    e.preventDefault();
    if (pass.value.trim() === '1234') { unlock(); }
    else {
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      pass.value = ''; pass.focus();
    }
  });

  /* ================= sound button ================= */
  const soundBtn = $('#soundBtn');
  function syncSound() { soundBtn.setAttribute('aria-pressed', String(Audio.on)); }
  soundBtn.addEventListener('click', () => { Audio.toggle(); syncSound(); syncDisc(); });

  /* ================= scroll progress + reveals ================= */
  const bar = $('#progressBar');
  const onScroll = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.18 });
  $$('.reveal-in').forEach(el => io.observe(el));

  /* ================= hearts overlay ================= */
  const layer = document.createElement('div');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:55;overflow:hidden';
  document.body.appendChild(layer);
  const HEART = 'M0,-6 C-4,-14 -14,-12 -14,-5 C-14,2 -6,8 0,13 C6,8 14,2 14,-5 C14,-12 4,-14 0,-6 Z';
  function hearts(x, y, n = 14, spread = 150) {
    for (let i = 0; i < n; i++) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '-16 -16 32 32');
      s.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${10 + Math.random() * 14}px;height:auto`;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', HEART);
      p.setAttribute('fill', ['#E0607C', '#E9C48A', '#F2A0AE'][i % 3]);
      s.appendChild(p); layer.appendChild(s);
      const dx = (Math.random() - 0.5) * spread * 2, dy = -80 - Math.random() * 140;
      s.animate([
        { transform: 'translate(0,0) scale(.4) rotate(0deg)', opacity: 0 },
        { transform: `translate(${dx * .5}px,${dy * .55}px) scale(1) rotate(${dx * .2}deg)`, opacity: 1, offset: .35 },
        { transform: `translate(${dx}px,${dy}px) scale(.7) rotate(${dx * .5}deg)`, opacity: 0 }
      ], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => s.remove();
    }
  }
  function sparks(el, n = 8) {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span');
      sp.className = 'spark';
      const a = Math.random() * Math.PI * 2, d = 26 + Math.random() * 40;
      sp.style.cssText = `position:absolute;left:${r.width / 2}px;top:${r.height / 2}px;--tx:${Math.cos(a) * d}px;--ty:${Math.sin(a) * d}px`;
      el.appendChild(sp);
      setTimeout(() => sp.remove(), 750);
    }
  }

  /* ================= 1. gift ================= */
  const gift = $('#gift'), reveal = $('#reveal');
  let opened = false;
  gift.addEventListener('click', () => {
    if (opened) return;
    opened = true;
    gift.classList.add('open');
    Audio.chime();
    const r = gift.getBoundingClientRect();
    hearts(r.left + r.width / 2, r.top + r.height / 2, 22, 170);
    setTimeout(() => {
      document.querySelector('.hero').classList.add('opened');
      setTimeout(() => reveal.classList.add('show'), 140);
    }, reduce ? 60 : 620);
  });

  /* ================= 2. disc ================= */
  const disc = $('#disc'), discState = $('#discState');
  function syncDisc() {
    const on = Audio.playing && Audio.on;
    disc.classList.toggle('playing', on);
    disc.setAttribute('aria-pressed', String(on));
    discState.textContent = on ? 'شغال… دوس توقفه' : 'دوس على الأسطوانة';
  }
  disc.addEventListener('click', () => {
    if (!Audio.ctx) Audio.init();
    if (Audio.playing && Audio.on) { Audio.on = false; Audio.master.gain.setTargetAtTime(0, Audio.ctx.currentTime, 0.2); }
    else { Audio.on = true; Audio.start(); }
    syncSound(); syncDisc();
  });

  /* ================= 3. balloons ================= */
  const balloons = $$('.balloon'), poppedWrap = $('#popped'), poppedCount = $('#poppedCount'), finalLine = $('#balloonFinal');
  let popped = 0;
  balloons.forEach(b => {
    b.addEventListener('click', () => {
      if (b.classList.contains('pop')) return;
      b.classList.add('pop');
      Audio.pop();
      sparks(b.querySelector('.b-body'), 9);
      popped++;
      poppedCount.textContent = `${ar(popped)} من ${ar(balloons.length)}`;
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = b.dataset.word;
      poppedWrap.appendChild(chip);
      if (popped === balloons.length) setTimeout(() => { finalLine.classList.add('show'); Audio.chime(); }, 380);
    });
  });

  /* ================= 4. tear ================= */
  const tearCard = $('#tearCard'), halfR = $('.half-r'), halfL = $('.half-l'),
        photo = $('.tear-photo'), caption = $('#tearCaption'), tearTab = $('#tearTab');
  let dragging = false, startX = 0, startY = 0, progress = 0, torn = false, moved = 0;
  function paint(p) {
    const w = tearCard.clientWidth;
    halfR.style.transform = `translateX(${p * w * 0.66}px) rotate(${p * 9}deg)`;
    halfL.style.transform = `translateX(${-p * w * 0.66}px) rotate(${-p * 9}deg)`;
    photo.style.transform = `scale(${1.1 - 0.1 * p})`;
    photo.style.filter = `brightness(${0.85 + 0.15 * p}) saturate(${0.95 + 0.05 * p})`;
    tearTab.style.opacity = String(Math.max(0, 1 - p * 1.6));
  }
  function finishTear() {
    torn = true;
    tearCard.classList.add('done');
    halfR.style.transition = 'transform .55s cubic-bezier(.3,.8,.2,1), opacity .55s';
    halfL.style.transition = 'transform .55s cubic-bezier(.3,.8,.2,1), opacity .55s';
    halfR.style.opacity = '0'; halfL.style.opacity = '0';
    paint(1);
    Audio.tear();
    const r = tearCard.getBoundingClientRect();
    hearts(r.left + r.width / 2, r.top + r.height / 2, 16, 150);
    setTimeout(() => caption.classList.add('show'), 260);
  }
  tearCard.addEventListener('pointerdown', e => {
    if (torn) return;
    dragging = true; moved = 0; startX = e.clientX; startY = e.clientY;
    try { tearCard.setPointerCapture(e.pointerId); } catch (_) {}
  });
  tearCard.addEventListener('pointermove', e => {
    if (!dragging || torn) return;
    const dx = Math.abs(e.clientX - startX);
    moved = Math.max(moved, dx + Math.abs(e.clientY - startY));
    progress = Math.min(1, dx / (tearCard.clientWidth * 0.7));
    paint(progress);
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    if (progress > 0.55) { finishTear(); return; }
    if (moved < 8) progress = Math.min(1, progress + 0.34);
    if (progress > 0.55) { finishTear(); return; }
    halfR.style.transition = halfL.style.transition = 'transform .45s ease';
    paint(progress);
  };
  tearCard.addEventListener('pointerup', endDrag);
  tearCard.addEventListener('pointercancel', endDrag);
  tearCard.addEventListener('pointerleave', endDrag);
  paint(0);

  /* ================= 5. album ================= */
  const sheets = $$('.sheet'), albumCount = $('#albumCount'), albumPrev = $('#albumPrev'), albumNext = $('#albumNext');
  let idx = 0;
  function renderAlbum() {
    sheets.forEach((s, i) => s.classList.toggle('flipped', i < idx));
    albumCount.textContent = `${ar(idx + 1)} من ${ar(sheets.length)}`;
    albumPrev.disabled = idx === 0;
    albumNext.disabled = idx === sheets.length - 1;
  }
  albumNext.addEventListener('click', () => { if (idx < sheets.length - 1) { idx++; renderAlbum(); Audio.noise(0.18, 'highpass', 2000, 500, 0.05); } });
  albumPrev.addEventListener('click', () => { if (idx > 0) { idx--; renderAlbum(); Audio.noise(0.18, 'highpass', 1200, 2400, 0.05); } });
  let ax = 0;
  $('#albumBook').addEventListener('touchstart', e => { ax = e.touches[0].clientX; }, { passive: true });
  $('#albumBook').addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - ax;
    if (Math.abs(dx) < 40) return;
    if (dx > 0 && idx > 0) { idx--; renderAlbum(); }
    if (dx < 0 && idx < sheets.length - 1) { idx++; renderAlbum(); }
  }, { passive: true });
  renderAlbum();

  /* ================= 6. video ================= */
  const video = $('#video'), videoPlay = $('#videoPlay');
  videoPlay.addEventListener('click', () => {
    video.play().then(() => videoPlay.classList.add('hide')).catch(() => {});
  });
  video.addEventListener('pause', () => videoPlay.classList.remove('hide'));

  /* ================= 7. letter ================= */
  const letter = $('#letter'), seal = $('#seal');
  seal.addEventListener('click', () => {
    letter.classList.remove('closed');
    letter.classList.add('open');
    Audio.chime();
    const r = letter.getBoundingClientRect();
    hearts(r.left + r.width / 2, r.top + r.height * 0.5, 10, 90);
  });

  /* ================= 8. invite ================= */
  const reply = $('#inviteReply');
  $('#yesBtn').addEventListener('click', e => {
    reply.textContent = 'مستنيك… ولو تأخرتي هزعل';
    reply.classList.add('show');
    const r = e.currentTarget.getBoundingClientRect();
    hearts(r.left + r.width / 2, r.top, 18, 130);
    Audio.chime();
  });
  $('#noBtn').addEventListener('click', () => {
    reply.textContent = 'طيب… هأجّلها لحد ما تقولي';
    reply.classList.add('show');
  });

  /* ================= 9. floating hearts ================= */
  const endHearts = $('.end-hearts');
  for (let i = 0; i < 16; i++) {
    const h = document.createElement('i');
    h.style.cssText = `left:${Math.random() * 100}%;animation-duration:${9 + Math.random() * 9}s;animation-delay:${-Math.random() * 12}s;opacity:.4;transform:rotate(45deg) scale(${.6 + Math.random() * .8})`;
    endHearts.appendChild(h);
  }

  /* ================= screenshot / demo hooks ================= */
  window.__gift = {
    unlock, openGift: () => gift.click(),
    tear: () => finishTear(),
    album: n => { idx = Math.max(0, Math.min(sheets.length - 1, n)); renderAlbum(); },
    popAll: () => balloons.forEach(b => b.click()),
    openLetter: () => seal.click(),
    yes: () => $('#yesBtn').click(),
    music: on => { if (on) { Audio.on = true; Audio.start(); } else Audio.stop(); syncSound(); syncDisc(); }
  };
  syncSound(); syncDisc();
})();
