/* Арабский для паломников — скрипты страницы */
(function () {
  'use strict';

  /* ==== НАСТРОЙКА ====
     Номер WhatsApp Хавы: только цифры, с кодом страны, без «+».
     Пример: '79991234567'. Пока пусто — форма показывает предупреждение. */
  var WA_NUMBER = '79280939475';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Шапка: фон при прокрутке и меню на телефоне ---------- */
  var nav = document.getElementById('nav');
  var toggle = nav.querySelector('.nav__toggle');
  function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 20); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  nav.querySelectorAll('.nav__links a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Первый экран: плавное появление фото ---------- */
  window.addEventListener('load', function () { document.body.classList.add('is-loaded'); });

  /* ---------- Появление блоков при прокрутке ---------- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Счётчики ---------- */
  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, to = +el.dataset.count, start = null;
        co.unobserve(el);
        (function step(t) {
          if (!start) start = t;
          var p = Math.min((t - start) / 1400, 1);
          el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
        el.textContent = '0';
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { co.observe(el); });
  }

  /* ---------- Уведомление ---------- */
  var toast = document.getElementById('toast'), toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 4200);
  }

  /* ---------- Фразы: фильтр ---------- */
  var chips = document.querySelectorAll('.chip');
  var phrases = document.querySelectorAll('.phrase');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.dataset.filter;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      phrases.forEach(function (p) { p.hidden = !(f === 'all' || p.dataset.cat === f); });
    });
  });

  /* ---------- Фразы: озвучка голосом браузера ---------- */
  var synth = window.speechSynthesis;
  var arVoice = null;
  function pickVoice() {
    if (!synth) return;
    var voices = synth.getVoices();
    arVoice = voices.filter(function (v) { return /^ar/i.test(v.lang); })
      .sort(function (a, b) { return (/SA/.test(b.lang) ? 1 : 0) - (/SA/.test(a.lang) ? 1 : 0); })[0] || null;
  }
  if (synth) {
    pickVoice();
    if (typeof synth.onvoiceschanged !== 'undefined') synth.onvoiceschanged = pickVoice;
  }

  var playing = null;
  function stopPlaying() {
    if (playing) playing.classList.remove('is-playing');
    playing = null;
  }
  document.querySelectorAll('.play').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!synth || !window.SpeechSynthesisUtterance) {
        showToast('Ваш браузер не умеет озвучивать текст. На курсе все фразы есть в аудио.');
        return;
      }
      var wasThis = playing === btn;
      synth.cancel();
      stopPlaying();
      if (wasThis) return;

      pickVoice();
      if (!arVoice) {
        showToast('В вашем браузере нет арабского голоса. Попробуйте Chrome или Edge — а на курсе все фразы есть в аудио от Хавы.');
        return;
      }
      var text = btn.closest('.phrase').querySelector('.phrase__ar').textContent;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = arVoice.lang;
      u.voice = arVoice;
      u.rate = 0.8;
      u.onend = u.onerror = stopPlaying;
      playing = btn;
      btn.classList.add('is-playing');
      synth.speak(u);
    });
  });

  /* ---------- Кнопки тарифов и «открытого урока» заполняют форму ---------- */
  var form = document.getElementById('signup-form');
  function check(name, value) {
    var input = form.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (input) input.checked = true;
  }
  document.querySelectorAll('[data-plan]').forEach(function (a) {
    a.addEventListener('click', function () { check('plan', a.dataset.plan); });
  });
  document.querySelectorAll('[data-goal]').forEach(function (a) {
    a.addEventListener('click', function () { check('goal', a.dataset.goal); });
  });

  /* ---------- Форма → WhatsApp ---------- */
  var status = form.querySelector('.form__status');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.elements.name, phone = form.elements.phone;
    var ok = true;
    [name, phone].forEach(function (f) {
      var bad = !f.value.trim() || (f === phone && f.value.replace(/\D/g, '').length < 7);
      f.setAttribute('aria-invalid', String(bad));
      if (bad && ok) { f.focus(); ok = false; }
    });
    if (!ok) { status.textContent = 'Пожалуйста, укажите имя и номер телефона.'; return; }

    var data = new FormData(form);
    var lines = [
      'Ассаляму алейкум! Хочу записаться на курс «Арабский для паломников».',
      'Имя: ' + data.get('name').trim(),
      'Телефон: ' + data.get('phone').trim(),
      'Тариф: ' + data.get('plan'),
      'Цель: ' + data.get('goal')
    ];
    var msg = (data.get('message') || '').trim();
    if (msg) lines.push('Комментарий: ' + msg);

    if (!WA_NUMBER) {
      status.textContent = 'Номер WhatsApp ещё не подключён. Заявка не отправлена.';
      console.warn('Укажите WA_NUMBER в assets/js/main.js');
      return;
    }
    status.textContent = 'Открываем WhatsApp…';
    window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
  });

  /* Ссылка WhatsApp в подвале */
  if (WA_NUMBER) {
    document.querySelectorAll('.js-wa-link').forEach(function (a) {
      a.href = 'https://wa.me/' + WA_NUMBER;
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }
})();
