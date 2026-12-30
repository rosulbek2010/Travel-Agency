/* ============================================================
   SAFAR TRAVEL AGENCY — INTERACTIVE ENGINE (main.js)
   Vanilla JS: Intro, AOS, scroll controls, mobile nav,
   category filtering, testimonials slider, and backend API forms.
   ============================================================ */

(function () {
  'use strict';

  function i18nUI(key, fallback) {
    return (window.SAFAR_I18N && window.SAFAR_I18N.ui(key)) || fallback || '';
  }

  function currentLang() {
    return (window.SAFAR_I18N && window.SAFAR_I18N.getLang()) || 'uz';
  }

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

    var introSubText = i18nUI('introSub', 'Sayohat Agentligi');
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

  /* 2. Scroll-aware fixed header + editorial progress hairline (cached scrollHeight) */
  var header = document.querySelector('header');
  var scrollTopBtn = null;
  var progressBar = null;
  var maxScroll = 0;

  function updateScrollBounds() {
    maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) {
      header.classList.toggle('is-scrolled', y > 36);
    }
    if (scrollTopBtn) {
      scrollTopBtn.classList.toggle('is-visible', y > 480);
    }
    if (progressBar) {
      var ratio = maxScroll > 0 ? Math.min(Math.max(y / maxScroll, 0), 1) : 0;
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
    scrollTopBtn.setAttribute('aria-label', i18nUI('backTop', 'Sahifa boshiga qaytish'));
    scrollTopBtn.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
    scrollTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.body.appendChild(scrollTopBtn);
  }

  updateScrollBounds();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    updateScrollBounds();
    onScroll();
  }, { passive: true });
  window.addEventListener('load', updateScrollBounds, { once: true });
  onScroll();

  /* 4. Mobile menu UX: close on link click, outside click, resize > 868px, or Escape */
  var navToggle = document.getElementById('nav-toggle');
  var navLabel = document.querySelector('.nav-toggle-label');
  var navLinks = document.querySelectorAll('.header-nav a');

  function syncNavAria() {
    if (navLabel && navToggle) {
      navLabel.setAttribute('aria-expanded', navToggle.checked ? 'true' : 'false');
    }
  }

  function closeMobileNav() {
    if (navToggle && navToggle.checked) {
      navToggle.checked = false;
      syncNavAria();
    }
  }

  if (navToggle) {
    navToggle.addEventListener('change', syncNavAria);
    syncNavAria();

    navLinks.forEach(function (link) {
      link.addEventListener('click', closeMobileNav);
    });

    document.addEventListener('click', function (e) {
      if (navToggle.checked && header && !header.contains(e.target)) {
        closeMobileNav();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 868) closeMobileNav();
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMobileNav();
    });
  }

  /* 5. Tour Category Filter (Home #tours & Tours page #paketlar) */
  function setupTourFilter(navSelector, gridSelector, cardSelector, counterSelector) {
    var nav = document.querySelector(navSelector);
    var grid = document.querySelector(gridSelector);
    if (!nav || !grid) return;

    var buttons = nav.querySelectorAll('[data-filter]');
    var cards = grid.querySelectorAll(cardSelector);
    var counterEl = counterSelector ? document.querySelector(counterSelector) : null;
    if (!buttons.length || !cards.length) return;

    function applyFilter(filterKey, fromClick) {
      var visibleCount = 0;

      buttons.forEach(function (btn) {
        var active = btn.getAttribute('data-filter') === filterKey;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (active && fromClick && typeof btn.scrollIntoView === 'function') {
          btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });

      grid.classList.toggle('is-filtered', filterKey !== 'all');

      cards.forEach(function (card) {
        var cats = (card.getAttribute('data-category') || '').split(/\s+/);
        var match = filterKey === 'all' || cats.indexOf(filterKey) !== -1;

        card.classList.remove('is-filtering-in');
        if (match) {
          visibleCount++;
          card.classList.remove('is-hidden');
          card.classList.add('aos-animate');
          if (fromClick) {
            void card.offsetWidth;
            card.classList.add('is-filtering-in');
          }
        } else {
          card.classList.add('is-hidden');
        }
      });

      if (counterEl) {
        var tpl = i18nUI('packagesCount', '{N} ta tanlangan paket mavjud');
        counterEl.textContent = tpl.replace('{N}', String(visibleCount));
      }
      updateScrollBounds();
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var key = btn.getAttribute('data-filter') || 'all';
        applyFilter(key, true);
        if (window.AOS && typeof window.AOS.refresh === 'function') {
          window.AOS.refresh();
        }
      });
    });

    // Update counter cleanly whenever language changes
    document.addEventListener('safar:langchange', function () {
      var activeBtn = nav.querySelector('[data-filter].active');
      if (activeBtn && counterEl) {
        applyFilter(activeBtn.getAttribute('data-filter') || 'all', false);
      }
    });
  }

  setupTourFilter('.tours-btns', '.tours-packs-container', '.tour-pack', null);
  setupTourFilter('.hero-bottom-btns', '.luxury-container', '.tour-card', '.luxury-head-right span');

  /* 6. Testimonials Responsive Slider Controls (Tablet & Mobile) */
  (function initTestimonialsSlider() {
    var track = document.querySelector('.testimonials-main');
    var wrapper = document.querySelector('.testimonials-wrapper');
    if (!track || !wrapper) return;

    var slides = Array.prototype.slice.call(track.querySelectorAll('.testimonials-packs'));
    if (slides.length < 2) return;

    var controls = document.createElement('div');
    controls.className = 'testimonials-controls';

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'slider-nav-btn';
    prevBtn.setAttribute('aria-label', i18nUI('prevSlide', 'Oldingi'));
    prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>';

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'slider-nav-btn';
    nextBtn.setAttribute('aria-label', i18nUI('nextSlide', 'Keyingi'));
    nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';

    var dotsWrap = document.createElement('div');
    dotsWrap.className = 'testimonials-dots';

    var dots = slides.map(function (_, idx) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'testimonials-dot' + (idx === 0 ? ' is-active' : '');
      dot.setAttribute('aria-label', String(idx + 1));
      dot.addEventListener('click', function () {
        goToSlide(idx);
      });
      dotsWrap.appendChild(dot);
      return dot;
    });

    controls.appendChild(prevBtn);
    controls.appendChild(dotsWrap);
    controls.appendChild(nextBtn);
    wrapper.appendChild(controls);

    var currentIndex = 0;

    function updateControls(idx) {
      currentIndex = Math.max(0, Math.min(slides.length - 1, idx));
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === currentIndex);
      });
      prevBtn.disabled = currentIndex === 0;
      nextBtn.disabled = currentIndex === slides.length - 1;
    }

    function goToSlide(idx) {
      var clamped = Math.max(0, Math.min(slides.length - 1, idx));
      var slide = slides[clamped];
      if (!slide) return;
      var targetLeft = slide.offsetLeft - Math.max(0, (track.clientWidth - slide.offsetWidth) / 2);
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      updateControls(clamped);
    }

    prevBtn.addEventListener('click', function () {
      goToSlide(currentIndex - 1);
    });

    nextBtn.addEventListener('click', function () {
      goToSlide(currentIndex + 1);
    });

    var rafPending = false;
    track.addEventListener(
      'scroll',
      function () {
        if (rafPending) return;
        rafPending = true;
        window.requestAnimationFrame(function () {
          rafPending = false;
          var center = track.scrollLeft + track.clientWidth / 2;
          var bestIdx = 0;
          var bestDist = Infinity;
          slides.forEach(function (s, i) {
            var sCenter = s.offsetLeft + s.offsetWidth / 2;
            var dist = Math.abs(sCenter - center);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = i;
            }
          });
          updateControls(bestIdx);
        });
      },
      { passive: true }
    );

    updateControls(0);

    document.addEventListener('safar:langchange', function () {
      prevBtn.setAttribute('aria-label', i18nUI('prevSlide', 'Oldingi'));
      nextBtn.setAttribute('aria-label', i18nUI('nextSlide', 'Keyingi'));
    });
  })();

  /* 7. Dynamic Tours Sync & Contact Pre-selection from URL (?tour=slug) */
  var TOUR_DEST_MAP = {
    'ipak-yoli': 'samarqand-buxoro',
    turkiya: 'turkiya',
    dubay: 'baa-dubay',
    misr: 'misr',
    maldiv: 'maldiv',
    gruziya: 'boshqa'
  };

  var TOUR_CARD_ID_MAP = {
    'ipak-yoli': 'tur-ipak-yoli',
    turkiya: 'tur-turkiya',
    dubay: 'tur-baa',
    misr: 'tur-misr',
    maldiv: 'tur-maldiv',
    gruziya: 'tur-gruziya'
  };

  function formatUzs(num) {
    return String(Math.round(Number(num) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  }

  (function syncToursAndQueryPrefill() {
    var selectedTourEl = document.getElementById('selected-tour');
    var destEl = document.getElementById('destination');

    if (selectedTourEl && window.URLSearchParams) {
      var params = new URLSearchParams(window.location.search || '');
      var reqTour = (params.get('tour') || '').trim().toLowerCase();
      if (reqTour && selectedTourEl.querySelector('option[value="' + reqTour + '"]')) {
        selectedTourEl.value = reqTour;
        if (destEl && !destEl.value && TOUR_DEST_MAP[reqTour]) {
          destEl.value = TOUR_DEST_MAP[reqTour];
        }
      }

      selectedTourEl.addEventListener('change', function () {
        var slug = selectedTourEl.value;
        if (destEl && !destEl.value && TOUR_DEST_MAP[slug]) {
          destEl.value = TOUR_DEST_MAP[slug];
        }
      });
    }

    if (window.location.protocol === 'file:' || typeof window.fetch !== 'function') return;
    if (!document.querySelector('.luxury-container, #selected-tour')) return;

    window
      .fetch('/api/tours')
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.tours)) return;
        data.tours.forEach(function (t) {
          var cardId = TOUR_CARD_ID_MAP[t.slug];
          if (cardId) {
            var card = document.getElementById(cardId);
            if (card) {
              var amountEl = card.querySelector('.amount');
              if (amountEl && t.price_uzs) {
                amountEl.textContent = formatUzs(t.price_uzs);
              }
              card.setAttribute('data-tour-id', String(t.id));
            }
          }
        });
      })
      .catch(function () {});
  })();

  /* 8. Inquiry & Booking Forms -> Backend API (/api/bookings & /api/inquiries) + Honest Fallback */
  function findButtonLabelNode(btn) {
    if (!btn) return null;
    var walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.trim()) {
        return node;
      }
    }
    return null;
  }

  var lastSubmission = { sig: '', ts: 0 };
  var forms = document.querySelectorAll('form.inquiry-container, form.inputs-main');

  forms.forEach(function (form) {
    form.setAttribute('novalidate', '');

    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabelNode = findButtonLabelNode(submitBtn);
    var feedback = document.createElement('div');
    feedback.className = 'form-feedback';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    form.appendChild(feedback);

    document.addEventListener('safar:langchange', function () {
      if (feedback.classList.contains('form-feedback--error') && feedback.classList.contains('is-visible')) {
        feedback.textContent = i18nUI('formError', 'Iltimos, belgilangan maydonlarni toʻgʻri va toʻliq toʻldiring.');
      }
    });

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

      var emailField = form.querySelector('input[type="email"]');
      if (emailField && (emailField.value || '').trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value.trim())) {
          emailField.classList.add('is-invalid');
          emailField.setAttribute('aria-invalid', 'true');
          if (!firstInvalid) firstInvalid = emailField;
        }
      }

      if (firstInvalid) {
        feedback.className = 'form-feedback form-feedback--error is-visible';
        feedback.textContent = i18nUI('formError', 'Iltimos, belgilangan maydonlarni toʻgʻri va toʻliq toʻldiring.');
        firstInvalid.focus();
        return;
      }

      var formData = new FormData(form);
      var selectedTourEl = form.querySelector('#selected-tour');
      var selectedTourSlug = String(formData.get('selected_tour') || '').trim().toLowerCase();
      var selectedTourName =
        selectedTourEl && selectedTourEl.selectedIndex > 0
          ? (selectedTourEl.options[selectedTourEl.selectedIndex].text || '').trim()
          : '';

      var customerName = String(formData.get('fullname') || formData.get('name') || '').trim();
      var phone = String(formData.get('phone') || '').trim();
      var email = String(formData.get('email') || '').trim();
      var destination = String(formData.get('destination') || '').trim();
      var travelDate = String(
        formData.get('departure_date') || formData.get('dates') || formData.get('date') || ''
      ).trim();
      var travelersCount = String(
        formData.get('travellers') || formData.get('travelers') || ''
      ).trim();
      var budgetTier = String(formData.get('budget') || '').trim();
      var message = String(
        formData.get('details') || formData.get('preferences') || formData.get('comment') || ''
      ).trim();

      var isBooking = Boolean(selectedTourSlug);
      var endpoint = isBooking ? '/api/bookings' : '/api/inquiries';
      var payload = isBooking
        ? {
            customerName: customerName,
            phone: phone,
            email: email,
            selectedTourSlug: selectedTourSlug,
            selectedTourName: selectedTourName,
            travelersCount: travelersCount || '2',
            travelDate: travelDate,
            additionalMessage: message,
            preferredLanguage: currentLang()
          }
        : {
            sourcePage: form.classList.contains('inputs-main') ? 'contact' : 'home',
            customerName: customerName,
            phone: phone,
            email: email,
            destination: destination,
            travelDate: travelDate,
            travelersCount: travelersCount,
            budgetTier: budgetTier,
            message: message,
            preferredLanguage: currentLang()
          };

      // Client-side duplicate submission guard (60s window)
      var sig = endpoint + '|' + phone.replace(/\D/g, '') + '|' + (selectedTourSlug || destination) + '|' + travelDate;
      if (lastSubmission.sig === sig && Date.now() - lastSubmission.ts < 60000) {
        feedback.className = 'form-feedback form-feedback--error is-visible';
        feedback.textContent = i18nUI(
          'formDuplicate',
          'Ushbu soʻrov yaqinda yuborilgan. Iltimos, biroz kuting yoki @m_rosul010 ga yozing.'
        );
        return;
      }

      var lines = [];
      formData.forEach(function (val, key) {
        var clean = String(val || '').trim();
        if (clean) lines.push(key + ': ' + clean);
      });
      var mailtoHref =
        'mailto:rosulbekcode2010@gmail.com?subject=' +
        encodeURIComponent(isBooking ? 'SAFAR — Tur buyurtmasi' : 'SAFAR — Sayohat boʻyicha soʻrov') +
        '&body=' +
        encodeURIComponent(lines.join('\n'));

      function showFallback() {
        var tpl = i18nUI(
          'formFallback',
          '<strong>Maydonlar tekshirildi.</strong> Serverga ulanib boʻlmadi — maʼlumotingizni hoziroq ' +
            '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">Telegram (@m_rosul010)</a>, ' +
            '<a href="tel:+998917585020">+998 91 758 50 20</a> yoki ' +
            '<a href="{MAILTO}">pochta orqali tayyor xat sifatida</a> yuborishingiz mumkin.'
        );
        feedback.className = 'form-feedback form-feedback--success is-visible';
        feedback.innerHTML = tpl.replace('{MAILTO}', mailtoHref);
      }

      if (window.location.protocol === 'file:' || typeof window.fetch !== 'function') {
        showFallback();
        return;
      }

      var origLabelText = submitLabelNode ? submitLabelNode.nodeValue : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-busy', 'true');
        if (submitLabelNode) {
          submitLabelNode.nodeValue = i18nUI('formSending', 'Yuborilmoqda...');
        }
      }

      window
        .fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
        .then(function (res) {
          return res.json()
            .catch(function () { return {}; })
            .then(function (data) {
              return { ok: res.ok, status: res.status, data: data };
            });
        })
        .then(function (result) {
          if (result.ok && result.data && result.data.ok) {
            lastSubmission = { sig: sig, ts: Date.now() };
            var ref = result.data.reference || 'SAF';
            var savedTpl = i18nUI(
              'formSaved',
              '<strong>Soʻrovingiz qabul qilindi!</strong> Ariza raqami: <strong>{REF}</strong>.'
            );
            feedback.className = 'form-feedback form-feedback--success is-visible';
            feedback.innerHTML = savedTpl.replace('{REF}', ref);
            form.reset();
          } else if (result.status === 409) {
            feedback.className = 'form-feedback form-feedback--error is-visible';
            feedback.textContent = i18nUI(
              'formDuplicate',
              'Ushbu soʻrov yaqinda yuborilgan. Iltimos, biroz kuting yoki @m_rosul010 ga yozing.'
            );
          } else if (result.status === 400) {
            feedback.className = 'form-feedback form-feedback--error is-visible';
            feedback.textContent = i18nUI('formError', 'Iltimos, maydonlarni tekshiring.');
          } else {
            showFallback();
          }
        })
        .catch(function () {
          showFallback();
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.removeAttribute('aria-busy');
            if (submitLabelNode) {
              submitLabelNode.nodeValue = origLabelText;
            }
          }
        });
    });
  });

  /* 9. Graceful fallback for any image that fails to load */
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
