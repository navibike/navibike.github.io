// Основная клиентская логика визитки: меню, интро, оценщик, FAQ и цели Метрики.
// Файл собирается в dist/scripts/app.js и не зависит от внешних библиотек.

document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.skip-link').forEach((link) => {
    link.addEventListener('focus', () => link.classList.add('is-focused'));
    link.addEventListener('blur', () => link.classList.remove('is-focused'));
  });

  const reachGoal = (goal, params = {}) => {
    if (typeof window.ym === 'function') window.ym(115276705, 'reachGoal', goal, params);
  };

  document.querySelectorAll('[data-metrika-goal]').forEach((element) => {
    element.addEventListener('click', () => reachGoal(element.dataset.metrikaGoal, {
      placement: element.dataset.metrikaPlacement || 'unspecified',
    }));
  });

  /* --- 1. МОБИЛЬНОЕ МЕНЮ --- */
  const menuBtn = document.getElementById('menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (menuBtn && mobileMenu) {
    const setMenu = (open, restoreFocus = false) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Закрыть меню навигации' : 'Открыть меню навигации');
      mobileMenu.setAttribute('aria-hidden', String(!open));
      mobileMenu.classList.toggle('hidden', !open);
      if (open) {
        reachGoal('mobile_menu_open');
        mobileMenu.querySelector('a')?.focus();
      } else if (restoreFocus) {
        menuBtn.focus();
      }
    };

    menuBtn.addEventListener('click', () => {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        setMenu(false);
        const href = link.getAttribute('href');
        const target = href?.startsWith('#') ? document.getElementById(href.slice(1)) : null;
        if (target) {
          target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
          target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
        } else {
          menuBtn.focus();
        }
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenu(false, true);
      }
    });
  }

  /* --- 2. ИНТРО: ВИДЕО-КАЛЛИГРАФИЯ --- */
  const intro = document.getElementById('intro');
  const video = document.getElementById('intro-video');
  const introSkip = document.getElementById('intro-skip');
  const forceIntro = new URLSearchParams(location.search).get('intro') === '1';
  try {
    if (forceIntro) sessionStorage.removeItem('introSeen');
  } catch {
    // Приватный режим браузера может запретить sessionStorage — интро всё равно покажем.
  }

  if (intro && video) {
    const removeIntro = () => intro.remove();
    let manualSkip = false;
    const dismissIntro = () => {
      intro.classList.add('intro-fading');
      window.setTimeout(() => {
        removeIntro();
        if (manualSkip) {
          document.querySelector('#hero a[href^="#"], #hero a[href*="t.me"]')?.focus({ preventScroll: true });
        }
      }, 950);
    };
    let seen = false;
    try { seen = sessionStorage.getItem('introSeen') === '1'; } catch { /* no-op */ }

    if (reducedMotion || (seen && !forceIntro)) {
      removeIntro();
    } else {
      try { sessionStorage.setItem('introSeen', '1'); } catch { /* no-op */ }
      let fadeStarted = false;
      const startFade = () => {
        if (fadeStarted) return;
        fadeStarted = true;
        dismissIntro();
      };
      const watchEnd = () => {
        if (fadeStarted) return;
        if (video.duration > 0 && video.currentTime >= video.duration - 0.28) {
          startFade();
          return;
        }
        requestAnimationFrame(watchEnd);
      };
      requestAnimationFrame(watchEnd);
      video.addEventListener('ended', startFade);
      const skipIntro = (method) => {
        if (!intro.isConnected || manualSkip) return;
        manualSkip = true;
        video.pause();
        reachGoal('intro_skip', { method });
        if (!fadeStarted) {
          fadeStarted = true;
          dismissIntro();
        }
      };
      introSkip?.addEventListener('click', () => skipIntro('button'));
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !event.repeat && intro.isConnected) skipIntro('escape');
      });

      const fallback = () => {
        if (fadeStarted) return;
        fadeStarted = true;
        video.classList.add('hidden');
        window.setTimeout(dismissIntro, 400);
      };
      video.addEventListener('error', fallback);
      video.addEventListener('stalled', fallback);
      const playPromise = video.play();
      if (playPromise) playPromise.catch(fallback);
    }
  }

  /* --- 3. ПОЯВЛЕНИЕ ВИТРИНЫ И ПРИМЕРОВ --- */
  const revealEls = document.querySelectorAll('.soft-reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((element) => io.observe(element));
  } else {
    revealEls.forEach((element) => element.classList.add('is-visible'));
  }

  /* --- 4. ОЦЕНЩИК ЗАДАЧИ --- */
  const EST = {
    type: {
      site: { label: 'сайт-визитка / лендинг', base: 5000, days: '1–2 дня', textsBonus: 2000,
        includes: ['одностраничный сайт до 6–7 блоков', 'чёткий вид на телефоне', 'приём заявок в Telegram', '2 круга правок'] },
      bot: { label: 'Telegram-бот', base: 5000, days: '1–3 дня', textsBonus: 1000,
        includes: ['приветствия, правила, выдача подарка за подписку', 'приём заявок и частые вопросы', 'заявки аккуратно складываются в Google Таблицу'] },
      quiz: { label: 'квиз / калькулятор', base: 5000, days: '1–3 дня', textsBonus: 1000,
        includes: ['калькулятор расчёта цены для клиентов', 'интерактивная мобильная визитка-гайд', 'небольшой веб-инструмент под рутину'] },
      fix: { label: 'небольшая доработка', base: 2500, days: 'от пары часов до 1 дня', textsBonus: 500,
        includes: ['правки готового сайта', 'ускорение загрузки', 'настройка кнопок связи или простая автоматизация'] },
    },
    texts: {
      own: { label: 'тексты и фото на руках', bonus: 0 },
      help: { label: 'помощь с текстами и фото', bonus: null },
    },
    term: {
      calm: { label: 'спокойно, 1–3 дня', bonus: 0 },
      urgent: { label: 'срочно, сегодня–завтра', bonus: 1500 },
    },
  };
  const estState = { type: 'site', texts: 'own', term: 'calm' };
  const fmt = (number) => number.toLocaleString('ru-RU') + ' ₽';
  const priceEl = document.getElementById('est-price');
  const termEl = document.getElementById('est-term');
  const includesEl = document.getElementById('est-includes');
  const telegramEstimate = document.getElementById('est-tg');

  const updateEstimator = () => {
    if (!priceEl || !termEl || !includesEl || !telegramEstimate) return;
    const type = EST.type[estState.type];
    const textsBonus = estState.texts === 'help' ? type.textsBonus : 0;
    const termBonus = EST.term[estState.term].bonus;
    const price = type.base + textsBonus + termBonus;

    priceEl.textContent = '≈ ' + fmt(price);
    termEl.textContent = 'Срок: ' + (estState.term === 'urgent' ? 'сегодня–завтра' : type.days);

    const includes = [...type.includes];
    if (estState.texts === 'help') includes.push('помощь с формулировкой текстов и оформлением');
    includesEl.replaceChildren(...includes.map((item) => {
      const li = document.createElement('li');
      li.className = 'flex gap-2.5';
      li.innerHTML = '<span class="mt-2 w-1 h-1 rounded-full bg-primary shrink-0" aria-hidden="true"></span>' + item;
      return li;
    }));

    const text = 'Привет! Ориентир по задаче:\n— Что: ' + type.label +
      '\n— Тексты и фото: ' + EST.texts[estState.texts].label +
      '\n— Срок: ' + EST.term[estState.term].label +
      '\n— Ориентир: ~' + fmt(price).replace('\u00a0', ' ') +
      '\nПодойдёт? Обсудим детали.';
    telegramEstimate.href = 'https://t.me/serezhe?text=' + encodeURIComponent(text);
  };

  document.querySelectorAll('[data-group]').forEach((groupEl) => {
    const group = groupEl.getAttribute('data-group');
    const chips = [...groupEl.querySelectorAll('.chip')];
    const selectChip = (chip) => {
      chips.forEach((candidate) => {
        const selected = candidate === chip;
        candidate.setAttribute('aria-checked', String(selected));
        candidate.setAttribute('tabindex', selected ? '0' : '-1');
      });
      estState[group] = chip.getAttribute('data-value');
      reachGoal('estimator_change', { group, value: estState[group] });
      updateEstimator();
    };

    chips.forEach((chip, index) => {
      chip.setAttribute('tabindex', chip.getAttribute('aria-checked') === 'true' ? '0' : '-1');
      chip.addEventListener('click', () => selectChip(chip));
      chip.addEventListener('keydown', (event) => {
        let nextIndex = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % chips.length;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + chips.length) % chips.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = chips.length - 1;
        if (nextIndex !== index || event.key === 'Home' || event.key === 'End') {
          event.preventDefault();
          selectChip(chips[nextIndex]);
          chips[nextIndex].focus();
        }
      });
    });
  });
  updateEstimator();

  /* --- 5. FAQ-АККОРДЕОН --- */
  document.querySelectorAll('.faq-item').forEach((item) => {
    const button = item.querySelector('.faq-q');
    const panel = item.querySelector('.faq-panel');
    if (!button) return;
    button.addEventListener('click', () => {
      const open = item.getAttribute('data-open') === 'true';
      item.setAttribute('data-open', String(!open));
      button.setAttribute('aria-expanded', String(!open));
      panel?.setAttribute('aria-hidden', String(open));
      if (!open) reachGoal('faq_open', { question: button.textContent.trim() });
    });
  });

  window.__appReady = true;
});
