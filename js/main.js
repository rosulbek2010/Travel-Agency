/* ============================================================
   SAFAR TRAVEL AGENCY — LIGHTWEIGHT INTERACTIVE ENHANCEMENTS
   Vanilla JS only: AOS init, scroll header, mobile nav UX,
   back-to-top control, and inline form validation.
   ============================================================ */

(function () {
  'use strict';

  /* 0. Premium one-time session intro animation (~2.2s, skippable on click) */
  var reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var introSeen = false;
  try {
    introSeen = window.sessionStorage.getItem('safar_intro_seen') === '1';
  } catch (e) {
    introSeen = false;
  }

  if (!reducedMotion && !introSeen && document.body) {
    try {
      window.sessionStorage.setItem('safar_intro_seen', '1');
    } catch (e) {}

    var introSubText =
      (window.SAFAR_I18N && window.SAFAR_I18N.ui('introSub')) || 'Sayohat Agentligi';
    var intro = document.createElement('div');
    intro.className = 'site-intro';
    intro.setAttribute('role', 'presentation');
    intro.innerHTML =
      '<div class="site-intro__ring" aria-hidden="true"></div>' +
      '<div class="site-intro__compass" aria-hidden="true">' +
      '  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '    <circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="1.2" opacity="0.45"/>' +
      '    <circle cx="32" cy="32" r="21" stroke="currentColor" stroke-width="0.9" stroke-dasharray="2 4" opacity="0.55"/>' +
      '    <path d="M32 8L37 27L56 32L37 37L32 56L27 37L8 32L27 27L32 8Z" fill="currentColor" opacity="0.92"/>' +
      '    <circle cx="32" cy="32" r="3.5" fill="#002620"/>' +
      '  </svg>' +
      '</div>' +
      '<div class="site-intro__mask"><div class="site-intro__wordmark">SAFAR</div></div>' +
      '<div class="site-intro__line" aria-hidden="true"></div>' +
      '<div class="site-intro__sub">' + introSubText + '</div>';

    document.body.appendChild(intro);

    var dismissed = false;
    function dismissIntro() {
      if (dismissed) return;
      dismissed = true;
      intro.classList.add('is-leaving');
      window.setTimeout(function () {
        if (intro.parentNode) intro.parentNode.removeChild(intro);
      }, 780);
    }

    intro.addEventListener('click', dismissIntro);
    window.setTimeout(dismissIntro, 2250);
  }

  /* 1. AOS scroll animations (with safe fallback) */
  if (typeof window.AOS !== 'undefined') {
    window.AOS.init({
      duration: 800,
      easing: 'ease-out-cubic',
      offset: 80,
      once: true
    });
  } else {
    document.documentElement.classList.add('aos-fallback');
  }

  /* 2. Scroll-aware fixed header + editorial progress hairline */
  var header = document.querySelector('header');
  var scrollTopBtn = null;
  var progressBar = null;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) {
      header.classList.toggle('is-scrolled', y > 36);
    }
    if (scrollTopBtn) {
      scrollTopBtn.classList.toggle('is-visible', y > 480);
    }
    if (progressBar) {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = docH > 0 ? Math.min(Math.max(y / docH, 0), 1) : 0;
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
  }

  /* 3. Back-to-top button & scroll progress bar */
  if (document.body) {
    progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progressBar);

    scrollTopBtn = document.createElement('button');
    scrollTopBtn.type = 'button';
    scrollTopBtn.className = 'scroll-top-btn';
    scrollTopBtn.setAttribute(
      'aria-label',
      (window.SAFAR_I18N && window.SAFAR_I18N.ui('backTop')) || 'Sahifa boshiga qaytish'
    );
    scrollTopBtn.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
    scrollTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.body.appendChild(scrollTopBtn);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* 4. Mobile menu UX: close on link click / Escape & sync aria */
  var navToggle = document.getElementById('nav-toggle');
  var navLabel = document.querySelector('.nav-toggle-label');
  var navLinks = document.querySelectorAll('.header-nav a');

  function syncNavAria() {
    if (navLabel && navToggle) {
      navLabel.setAttribute('aria-expanded', navToggle.checked ? 'true' : 'false');
    }
  }

  if (navToggle) {
    navToggle.addEventListener('change', syncNavAria);
    syncNavAria();

    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        if (navToggle.checked) {
          navToggle.checked = false;
          syncNavAria();
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navToggle.checked) {
        navToggle.checked = false;
        syncNavAria();
      }
    });
  }

  /* 5. Inline validation & UX feedback for inquiry/contact forms */
  var forms = document.querySelectorAll('form.inquiry-container, form.inputs-main');

  forms.forEach(function (form) {
    form.setAttribute('novalidate', '');

    var feedback = document.createElement('div');
    feedback.className = 'form-feedback';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    form.appendChild(feedback);

    form.addEventListener('input', function (e) {
      var target = e.target;
      if (target && target.classList && target.classList.contains('is-invalid')) {
        target.classList.remove('is-invalid');
        target.removeAttribute('aria-invalid');
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var required = form.querySelectorAll('[required]');
      var firstInvalid = null;

      required.forEach(function (field) {
        var val = (field.value || '').trim();
        var valid = val.length > 0;
        if (valid && field.type === 'email') {
          valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
        }
        if (valid && field.type === 'tel') {
          valid = val.replace(/\D/g, '').length >= 7;
        }
        if (!valid) {
          field.classList.add('is-invalid');
          field.setAttribute('aria-invalid', 'true');
          if (!firstInvalid) firstInvalid = field;
        } else {
          field.classList.remove('is-invalid');
          field.removeAttribute('aria-invalid');
        }
      });

      if (firstInvalid) {
        feedback.className = 'form-feedback form-feedback--error is-visible';
        feedback.textContent =
          (window.SAFAR_I18N && window.SAFAR_I18N.ui('formError')) ||
          'Iltimos, belgilangan maydonlarni toʻgʻri va toʻliq toʻldiring.';
        firstInvalid.focus();
        return;
      }

      var formData = new FormData(form);
      var lines = [];
      formData.forEach(function (val, key) {
        var clean = String(val || '').trim();
        if (clean) lines.push(key + ': ' + clean);
      });
      var mailtoHref =
        'mailto:info@safar.uz?subject=' +
        encodeURIComponent('SAFAR — Sayohat boʻyicha soʻrov') +
        '&body=' +
        encodeURIComponent(lines.join('\n'));

      var successTpl =
        (window.SAFAR_I18N && window.SAFAR_I18N.ui('formSuccess')) ||
        '<strong>Maydonlar tekshirildi.</strong> Ushbu versiyada server (backend) ulanmagan — maʼlumotingizni ' +
          'hoziroq <a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">Telegram (@m_rosul010)</a>, ' +
          '<a href="tel:+998917585020">+998 91 758 50 20</a> yoki ' +
          '<a href="{MAILTO}">pochta orqali tayyor xat sifatida</a> yuborishingiz mumkin.';
      feedback.className = 'form-feedback form-feedback--success is-visible';
      feedback.innerHTML = successTpl.replace('{MAILTO}', mailtoHref);
    });
  });

  /* 6. Graceful fallback for any image that fails to load */
  document.addEventListener(
    'error',
    function (e) {
      var target = e.target;
      if (target && target.tagName === 'IMG' && !target.dataset.fallbackApplied) {
        target.dataset.fallbackApplied = 'true';
        var parent = target.parentElement;
        if (parent) {
          parent.classList.add('img-fallback');
        }
        target.style.opacity = '0';
      }
    },
    true
  );
})();

