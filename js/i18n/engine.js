/* ============================================================
   SAFAR TRAVEL AGENCY — 5-LANGUAGE MULTILINGUAL ENGINE (i18n.js)
   Languages: uz (Latin), uz-Cyrl (Cyrillic), ru, en, tr
   Persists choice in localStorage without reloading or redirecting.
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'safar_lang';

  var FLAGS = {
    uz:
      '<svg viewBox="0 0 24 16" aria-hidden="true">' +
      '<rect width="24" height="5.33" fill="#0099B5"/>' +
      '<rect y="5.33" width="24" height="0.5" fill="#CE1126"/>' +
      '<rect y="5.83" width="24" height="4.34" fill="#FFFFFF"/>' +
      '<rect y="10.17" width="24" height="0.5" fill="#CE1126"/>' +
      '<rect y="10.67" width="24" height="5.33" fill="#1EB53A"/>' +
      '<circle cx="4.2" cy="2.6" r="1.4" fill="#FFFFFF"/>' +
      '<circle cx="4.8" cy="2.6" r="1.2" fill="#0099B5"/>' +
      '</svg>',
    ru:
      '<svg viewBox="0 0 24 16" aria-hidden="true">' +
      '<rect width="24" height="5.33" fill="#FFFFFF"/>' +
      '<rect y="5.33" width="24" height="5.34" fill="#0039A6"/>' +
      '<rect y="10.67" width="24" height="5.33" fill="#D52B1E"/>' +
      '</svg>',
    en:
      '<svg viewBox="0 0 24 16" aria-hidden="true">' +
      '<rect width="24" height="16" fill="#012169"/>' +
      '<path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" stroke-width="3"/>' +
      '<path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" stroke-width="1.5"/>' +
      '<path d="M12 0V16M0 8H24" stroke="#FFFFFF" stroke-width="5"/>' +
      '<path d="M12 0V16M0 8H24" stroke="#C8102E" stroke-width="3"/>' +
      '</svg>',
    tr:
      '<svg viewBox="0 0 24 16" aria-hidden="true">' +
      '<rect width="24" height="16" fill="#E30A17"/>' +
      '<circle cx="9.6" cy="8" r="4" fill="#FFFFFF"/>' +
      '<circle cx="10.6" cy="8" r="3.2" fill="#E30A17"/>' +
      '<polygon points="14.2,8 16.4,8.7 15,6.8 15,9.2 16.4,7.3" fill="#FFFFFF"/>' +
      '</svg>'
  };

  var LANGUAGES = [
    { code: 'uz', short: 'OʻZ', name: 'Oʻzbekcha', flag: FLAGS.uz },
    { code: 'uz-Cyrl', short: 'ЎЗ', name: 'Ўзбекча', flag: FLAGS.uz },
    { code: 'ru', short: 'RU', name: 'Русский', flag: FLAGS.ru },
    { code: 'en', short: 'EN', name: 'English', flag: FLAGS.en },
    { code: 'tr', short: 'TR', name: 'Türkçe', flag: FLAGS.tr }
  ];

  var UI_MESSAGES = {
    uz: {
      backTop: 'Sahifa boshiga qaytish',
      introSub: 'Sayohat Agentligi',
      formError: 'Iltimos, belgilangan maydonlarni toʻgʻri va toʻliq toʻldiring.',
      formSending: 'Yuborilmoqda...',
      formSaved:
        '<strong>Soʻrovingiz qabul qilindi!</strong> Ariza raqami: <strong>{REF}</strong>. Mutaxassisimiz tez orada siz bilan bogʻlanadi. Shoshilinch aloqa: ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">@m_rosul010</a> yoki ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a>.',
      formFallback:
        '<strong>Maydonlar tekshirildi.</strong> Serverga ulanib boʻlmadi — maʼlumotingizni hoziroq ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">Telegram (@m_rosul010)</a>, ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a> yoki ' +
        '<a href="{MAILTO}">pochta orqali tayyor xat sifatida</a> yuborishingiz mumkin.',
      packagesCount: '{N} ta tanlangan paket mavjud',
      prevSlide: 'Oldingi',
      nextSlide: 'Keyingi',
      langSelector: 'Tilni tanlash',
      formDuplicate: 'Ushbu soʻrov yaqinda yuborilgan. Iltimos, biroz kuting yoki @m_rosul010 ga yozing.'
    },
    'uz-Cyrl': {
      backTop: 'Саҳифа бошига қайтиш',
      introSub: 'Саёҳат Агентлиги',
      formError: 'Илтимос, белгиланган майдонларни тўғри ва тўлиқ тўлдиринг.',
      formSending: 'Юборилмоқда...',
      formSaved:
        '<strong>Сўровингиз қабул қилинди!</strong> Ариза рақами: <strong>{REF}</strong>. Мутахассисимиз тез орада сиз билан боғланади. Шошилинч алоқа: ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">@m_rosul010</a> ёки ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a>.',
      formFallback:
        '<strong>Майдонлар текширилди.</strong> Серверга уланиб бўлмади — маълумотингизни ҳозироқ ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">Telegram (@m_rosul010)</a>, ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a> ёки ' +
        '<a href="{MAILTO}">почта орқали тайёр хат сифатида</a> юборишингиз мумкин.',
      packagesCount: '{N} та танланган пакет мавжуд',
      prevSlide: 'Олдинги',
      nextSlide: 'Кейинги',
      langSelector: 'Тилни танлаш',
      formDuplicate: 'Ушбу сўров яқинда юборилган. Илтимос, бироз кутинг ёки @m_rosul010 га ёзинг.'
    },
    ru: {
      backTop: 'Наверх',
      introSub: 'Туристическое агентство',
      formError: 'Пожалуйста, корректно заполните отмеченные поля.',
      formSending: 'Отправка...',
      formSaved:
        '<strong>Заявка успешно сохранена!</strong> Номер обращения: <strong>{REF}</strong>. Наш специалист свяжется с вами в ближайшее время. Срочная связь: ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">@m_rosul010</a> или ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a>.',
      formFallback:
        '<strong>Поля проверены.</strong> Сервер сейчас недоступен — отправьте заявку напрямую через ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">Telegram (@m_rosul010)</a>, ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a> или ' +
        '<a href="{MAILTO}">готовым письмом на почту</a>.',
      packagesCount: 'Доступно пакетов: {N}',
      prevSlide: 'Предыдущий',
      nextSlide: 'Следующий',
      langSelector: 'Выбор языка',
      formDuplicate: 'Эта заявка уже была отправлена. Пожалуйста, подождите немного или напишите в @m_rosul010.'
    },
    en: {
      backTop: 'Back to top',
      introSub: 'Travel Agency',
      formError: 'Please complete the highlighted fields correctly.',
      formSending: 'Submitting...',
      formSaved:
        '<strong>Inquiry received!</strong> Reference: <strong>{REF}</strong>. Our advisor will contact you shortly. Direct desk: ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">@m_rosul010</a> or ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a>.',
      formFallback:
        '<strong>Fields validated.</strong> Server is offline — send your request right away via ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">Telegram (@m_rosul010)</a>, ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a>, or ' +
        '<a href="{MAILTO}">a pre-filled email</a>.',
      packagesCount: '{N} curated packages available',
      prevSlide: 'Previous',
      nextSlide: 'Next',
      langSelector: 'Select language',
      formDuplicate: 'This request was already submitted recently. Please wait a moment or message @m_rosul010.'
    },
    tr: {
      backTop: 'Yukarı çık',
      introSub: 'Seyahat Acentesi',
      formError: 'Lütfen işaretli alanları doğru şekilde doldurun.',
      formSending: 'Gönderiliyor...',
      formSaved:
        '<strong>Talebiniz alındı!</strong> Başvuru kodu: <strong>{REF}</strong>. Danışmanımız en kısa sürede sizinle iletişime geçecektir. Hızlı iletişim: ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">@m_rosul010</a> veya ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a>.',
      formFallback:
        '<strong>Alanlar doğrulandı.</strong> Sunucuya ulaşılamadı — talebinizi hemen ' +
        '<a href="https://t.me/m_rosul010" target="_blank" rel="noopener noreferrer">Telegram (@m_rosul010)</a>, ' +
        '<a href="tel:+998917585020">+998 91 758 50 20</a> veya ' +
        '<a href="{MAILTO}">hazır e-posta</a> ile gönderebilirsiniz.',
      packagesCount: '{N} seçkin paket mevcut',
      prevSlide: 'Önceki',
      nextSlide: 'Sonraki',
      langSelector: 'Dil seçimi',
      formDuplicate: 'Bu talep az önce gönderildi. Lütfen biraz bekleyin veya @m_rosul010 üzerinden yazın.'
    }
  };

  /* Preserve brand names, acronyms, codes and emails in Cyrillic conversion */
  var KEEP_LATIN_RE =
    /(SAFAR|Telegram|Instagram|WhatsApp|Uzbekistan Airways|Turkish Airlines|Emirates|Four Seasons|Marriott Luxury|Jumeirah|Burj Khalifa|Rooms Hotel Kazbegi|Chateau Mukhrani|Hyatt Regency|Yandex|UNESCO|IATA|STARS COLLECTION|SKYWARDS|TAS–IST|TAS–NRT|TAS \/ UTTT|TAS|VIP|UZT|FR|EN|RU|UZ|Michelin|Museum|Gulfstream|Wi-Fi|GPS|4x4|@m_rosul010|rosulbekcode2010@gmail\.com|ism@pochta\.uz)/g;

  function convertChunkToCyrillic(chunk) {
    var s = chunk;
    // Normalize Uzbek apostrophes
    s = s.replace(/o[\u02BB\u02BC\u2018\u2019'`]/g, 'ў').replace(/O[\u02BB\u02BC\u2018\u2019'`]/g, 'Ў');
    s = s.replace(/g[\u02BB\u02BC\u2018\u2019'`]/g, 'ғ').replace(/G[\u02BB\u02BC\u2018\u2019'`]/g, 'Ғ');
    // Digraphs
    s = s
      .replace(/Sh/g, 'Ш').replace(/SH/g, 'Ш').replace(/sh/g, 'ш')
      .replace(/Ch/g, 'Ч').replace(/CH/g, 'Ч').replace(/ch/g, 'ч')
      .replace(/Yo/g, 'Ё').replace(/YO/g, 'Ё').replace(/yo/g, 'ё')
      .replace(/Yu/g, 'Ю').replace(/YU/g, 'Ю').replace(/yu/g, 'ю')
      .replace(/Ya/g, 'Я').replace(/YA/g, 'Я').replace(/ya/g, 'я')
      .replace(/Ye/g, 'Е').replace(/YE/g, 'Е').replace(/ye/g, 'е')
      .replace(/Ts/g, 'Ц').replace(/TS/g, 'Ц').replace(/ts/g, 'ц');
    // Word-initial e/E -> э/Э (including after curly opening quotes)
    s = s
      .replace(/(^|[\s(\["«„\u201C\u2018—–\-·,:;!?])E/g, '$1Э')
      .replace(/(^|[\s(\["«„\u201C\u2018—–\-·,:;!?])e/g, '$1э');
    // Hard sign (tutuq belgisi)
    s = s.replace(/([\u0400-\u04FFa-zA-Z])[\u02BC\u02BB\u2019\u2018'`]/g, '$1ъ');
    // Single letters
    var map = {
      A: 'А', B: 'Б', D: 'Д', E: 'Е', F: 'Ф', G: 'Г', H: 'Ҳ', I: 'И', J: 'Ж',
      K: 'К', L: 'Л', M: 'М', N: 'Н', O: 'О', P: 'П', Q: 'Қ', R: 'Р', S: 'С',
      T: 'Т', U: 'У', V: 'В', X: 'Х', Y: 'Й', Z: 'З',
      a: 'а', b: 'б', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж',
      k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с',
      t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з'
    };
    return s.replace(/[ABDEFGHIJKLMNOPQRSTUVXYZabdefghijklmnopqrstuvxyz]/g, function (c) {
      return map[c] || c;
    });
  }

  function toUzCyrillic(str) {
    if (!str) return str;
    var out = '';
    var last = 0;
    KEEP_LATIN_RE.lastIndex = 0;
    var m;
    while ((m = KEEP_LATIN_RE.exec(str))) {
      out += convertChunkToCyrillic(str.slice(last, m.index));
      out += m[0];
      last = m.index + m[0].length;
    }
    out += convertChunkToCyrillic(str.slice(last));
    return out;
  }

  function normalize(str) {
    return String(str || '')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var origTextMap = new WeakMap();
  var origAttrMap = new WeakMap();
  var origTitle = document.title;
  var origMeta = {};

  ['description', 'og:title', 'og:description', 'twitter:title', 'twitter:description'].forEach(function (k) {
    var el =
      document.querySelector('meta[name="' + k + '"]') ||
      document.querySelector('meta[property="' + k + '"]');
    if (el) origMeta[k] = el.getAttribute('content') || '';
  });

  function translateString(raw, lang) {
    if (lang === 'uz') return raw;
    var key = normalize(raw);
    if (!key) return raw;
    var dict = (window.SAFAR_I18N_DICT && window.SAFAR_I18N_DICT[lang]) || {};
    if (dict[key]) {
      var lead = raw.match(/^\s*/)[0];
      var trail = raw.match(/\s*$/)[0];
      return lead + dict[key] + trail;
    }
    if (lang === 'uz-Cyrl') {
      return toUzCyrillic(raw);
    }
    return raw;
  }

  function getStoredLang() {
    try {
      var v = window.localStorage.getItem(STORAGE_KEY);
      if (LANGUAGES.some(function (l) { return l.code === v; })) return v;
    } catch (e) {}
    return 'uz';
  }

  function setStoredLang(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {}
  }

  function walkAndTranslate(lang) {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        var tag = p.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG' || tag === 'PATH') {
          return NodeFilter.FILTER_REJECT;
        }
        if (p.closest && p.closest('.lang-switcher, .form-feedback')) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    var node;
    while ((node = walker.nextNode())) {
      if (!origTextMap.has(node)) {
        origTextMap.set(node, node.nodeValue);
      }
      var original = origTextMap.get(node);
      node.nodeValue = translateString(original, lang);
    }

    var attrNames = ['placeholder', 'aria-label', 'title', 'alt'];
    var els = document.querySelectorAll('[placeholder], [aria-label], [title], [alt]');
    els.forEach(function (el) {
      if (el.closest && el.closest('.lang-switcher')) return;
      var saved = origAttrMap.get(el);
      if (!saved) {
        saved = {};
        attrNames.forEach(function (a) {
          if (el.hasAttribute(a)) saved[a] = el.getAttribute(a);
        });
        origAttrMap.set(el, saved);
      }
      Object.keys(saved).forEach(function (a) {
        el.setAttribute(a, translateString(saved[a], lang));
      });
    });

    // Document title & SEO metadata
    document.title = translateString(origTitle, lang);
    Object.keys(origMeta).forEach(function (k) {
      var el =
        document.querySelector('meta[name="' + k + '"]') ||
        document.querySelector('meta[property="' + k + '"]');
      if (el) el.setAttribute('content', translateString(origMeta[k], lang));
    });

    // Back-to-top button label
    var topBtn = document.querySelector('.scroll-top-btn');
    if (topBtn) {
      topBtn.setAttribute('aria-label', (UI_MESSAGES[lang] || UI_MESSAGES.uz).backTop);
    }

    document.documentElement.setAttribute('lang', lang);
  }

  function buildSwitcher(currentLang) {
    var headerBtns = document.querySelector('header .header-btns');
    if (!headerBtns || headerBtns.querySelector('.lang-switcher')) return;

    var wrap = document.createElement('div');
    wrap.className = 'lang-switcher';

    var current = LANGUAGES.find(function (l) { return l.code === currentLang; }) || LANGUAGES[0];

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lang-switcher__btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', (UI_MESSAGES[currentLang] || UI_MESSAGES.uz).langSelector);
    btn.innerHTML =
      '<span class="lang-flag">' + current.flag + '</span>' +
      '<span class="lang-switcher__label">' + current.short + '</span>' +
      '<i class="fa-solid fa-chevron-down lang-switcher__caret" aria-hidden="true"></i>';

    var menu = document.createElement('div');
    menu.className = 'lang-switcher__menu';
    menu.setAttribute('role', 'listbox');

    LANGUAGES.forEach(function (l) {
      var opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'lang-switcher__option' + (l.code === currentLang ? ' is-active' : '');
      opt.setAttribute('role', 'option');
      opt.setAttribute('aria-selected', l.code === currentLang ? 'true' : 'false');
      opt.dataset.lang = l.code;
      opt.innerHTML =
        '<span class="lang-flag">' + l.flag + '</span>' +
        '<span>' + l.name + '</span>' +
        '<span class="lang-switcher__option-code">' + l.short + '</span>';

      opt.addEventListener('click', function () {
        applyLanguage(l.code);
        wrap.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      });

      menu.appendChild(opt);
    });

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = wrap.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) {
        wrap.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        wrap.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });

    wrap.appendChild(btn);
    wrap.appendChild(menu);

    // Insert before CTA button so switcher sits cleanly next to mobile burger & desktop CTA
    var lastDiv = headerBtns.lastElementChild;
    headerBtns.insertBefore(wrap, lastDiv);
  }

  function updateSwitcherUI(lang) {
    var wrap = document.querySelector('.lang-switcher');
    if (!wrap) return;
    var current = LANGUAGES.find(function (l) { return l.code === lang; }) || LANGUAGES[0];
    var btn = wrap.querySelector('.lang-switcher__btn');
    var flag = wrap.querySelector('.lang-switcher__btn .lang-flag');
    var label = wrap.querySelector('.lang-switcher__label');
    if (btn) btn.setAttribute('aria-label', (UI_MESSAGES[lang] || UI_MESSAGES.uz).langSelector);
    if (flag) flag.innerHTML = current.flag;
    if (label) label.textContent = current.short;

    wrap.querySelectorAll('.lang-switcher__option').forEach(function (opt) {
      var active = opt.dataset.lang === lang;
      opt.classList.toggle('is-active', active);
      opt.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function applyLanguage(lang) {
    if (!LANGUAGES.some(function (l) { return l.code === lang; })) lang = 'uz';
    setStoredLang(lang);
    walkAndTranslate(lang);
    updateSwitcherUI(lang);
    try {
      document.dispatchEvent(new CustomEvent('safar:langchange', { detail: { lang: lang } }));
    } catch (e) {}
  }

  window.SAFAR_I18N = {
    getLang: getStoredLang,
    setLang: applyLanguage,
    ui: function (key) {
      var lang = getStoredLang();
      return (UI_MESSAGES[lang] && UI_MESSAGES[lang][key]) || UI_MESSAGES.uz[key] || '';
    }
  };

  var initial = getStoredLang();
  buildSwitcher(initial);
  if (initial !== 'uz') {
    walkAndTranslate(initial);
  } else {
    document.documentElement.setAttribute('lang', 'uz');
  }
})();

