// New Year promotion. One saved gift per browser; enquiries use the existing lead form.
(() => {
  const treeDialog = document.querySelector('#new-year-gifts');
  const couponDialog = document.querySelector('#new-year-coupon');
  const trigger = document.querySelector('[data-open-gifts]');
  if (!treeDialog || !couponDialog || !trigger) return;
  const triggerLabel = trigger.querySelector('[data-gift-trigger-label]');
  const reveal = treeDialog.querySelector('.ny-promo-reveal');
  const leadForm = document.querySelector('#lead-form');
  const gifts = [...treeDialog.querySelectorAll('[data-gift]')];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'bodrbo-new-year-gift-2027-v1';
  const offers = {
    work: {
      value: '−10%', title: 'Скидка 10% на все виды работ',
      description: 'Ваш новогодний купон на ремонт, обслуживание и другие работы для вашей лодки.',
      condition: '', note: 'Новогодний подарок: купон на скидку 10% на все виды работ.'
    },
    goods: {
      value: '5 000 ₽', title: 'Купон на морские товары',
      description: 'Обновите швартовы, присмотрите новые кранцы или выберите любую другую полезную мелочь для вашей лодки.',
      condition: 'Купон действует при заказе работ на сумму от 50\u00a0000\u00a0₽.',
      note: 'Новогодний подарок: купон на 5 000 ₽ на морские товары при заказе работ на сумму от 50 000 ₽.'
    }
  };
  const giftOffers = { orange: 'work', teal: 'goods', white: 'work', navy: 'goods' };
  const validGift = value => typeof value === 'string' && Object.hasOwn(giftOffers, value);
  let savedGift = null;
  let isOpening = false;
  let openingTimer;
  let insertedNote = '';
  let closeFocusTarget = trigger;

  const readGift = () => {
    try { const value = localStorage.getItem(storageKey); if (validGift(value)) return value; } catch { /* Fall back to cookie and memory. */ }
    try {
      const cookie = document.cookie.split('; ').find(item => item.startsWith(storageKey + '='));
      const value = cookie?.slice(storageKey.length + 1);
      if (validGift(value)) return value;
    } catch { /* In-memory selection is still available when cookies are disabled. */ }
    return savedGift;
  };
  const saveGift = gift => {
    savedGift = gift;
    try { localStorage.setItem(storageKey, gift); } catch { /* Optional persistent storage. */ }
    try {
      document.cookie = `${storageKey}=${gift}; Max-Age=15552000; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    } catch { /* Storage restrictions must not interrupt opening the gift. */ }
  };
  const syncSavedGift = () => {
    savedGift = readGift();
    triggerLabel.textContent = savedGift ? 'Мой купон' : 'Забрать подарок';
    trigger.setAttribute('aria-controls', savedGift ? couponDialog.id : treeDialog.id);
    gifts.forEach(gift => {
      gift.disabled = Boolean(savedGift) || isOpening;
      gift.setAttribute('aria-pressed', String(gift.dataset.gift === savedGift));
    });
  };
  const clearCelebration = () => {
    clearTimeout(openingTimer);
    treeDialog.querySelectorAll('.is-opening').forEach(gift => gift.classList.remove('is-opening'));
    document.querySelectorAll('.ny-confetti').forEach(layer => layer.remove());
    isOpening = false;
  };
  const showCoupon = () => {
    clearCelebration();
    savedGift = readGift();
    if (!savedGift) return;
    const offer = offers[giftOffers[savedGift]];
    couponDialog.querySelector('.ny-coupon-value').textContent = offer.value;
    const title = couponDialog.querySelector('#ny-coupon-title');
    title.textContent = offer.title;
    title.setAttribute('aria-label', giftOffers[savedGift] === 'goods' ? 'Купон на 5 000 рублей на морские товары' : offer.title);
    couponDialog.querySelector('#ny-coupon-description').textContent = offer.description;
    const condition = couponDialog.querySelector('#ny-coupon-condition');
    condition.textContent = offer.condition;
    condition.hidden = !offer.condition;
    if (treeDialog.open) treeDialog.close();
    document.body.classList.add('ny-promo-open');
    if (!couponDialog.open) couponDialog.showModal();
    syncSavedGift();
  };
  const confetti = gift => {
    if (motion.matches) return;
    const rect = gift.getBoundingClientRect();
    const layer = document.createElement('div');
    layer.className = 'ny-confetti';
    layer.setAttribute('aria-hidden', 'true');
    const colors = ['#ff862b', '#ffc98a', '#36c6bf', '#fff6df'];
    for (let i = 0; i < 44; i++) {
      const piece = document.createElement('i');
      piece.style.cssText = `--x:${rect.left + rect.width / 2}px;--y:${rect.top + 10}px;--dx:${Math.sin(i * 2.4) * (120 + i * 5)}px;--dy:${Math.cos(i * 2.4) * 90}px;--spin:${i * 43}deg;--delay:${i % 5 * 30}ms;--color:${colors[i % 4]}`;
      layer.append(piece);
    }
    treeDialog.append(layer);
  };
  const animateGift = gift => {
    if (motion.matches) { showCoupon(); return; }
    gift.classList.add('is-opening');
    confetti(gift);
    openingTimer = setTimeout(showCoupon, 1700);
  };

  trigger.addEventListener('click', () => {
    clearCelebration();
    syncSavedGift();
    closeFocusTarget = trigger;
    document.body.classList.add('ny-promo-open');
    if (savedGift) showCoupon();
    else {
      reveal.querySelector('h3').textContent = 'Какой подарок выберете вы?';
      reveal.querySelector('p').textContent = 'Нажмите на коробку — и узнаете, что внутри. После открытия изменить выбор уже нельзя.';
      treeDialog.showModal();
    }
  });
  const closeAll = () => {
    clearCelebration();
    treeDialog.close();
    couponDialog.close();
    document.body.classList.remove('ny-promo-open');
  };
  treeDialog.querySelector('.ny-promo-close').addEventListener('click', closeAll);
  couponDialog.querySelector('.ny-coupon-close').addEventListener('click', closeAll);
  [treeDialog, couponDialog].forEach(dialog => {
    dialog.addEventListener('click', event => { if (event.target === dialog) closeAll(); });
    dialog.addEventListener('cancel', closeAll);
    dialog.addEventListener('close', () => {
      if (treeDialog.open || couponDialog.open) return;
      clearCelebration();
      document.body.classList.remove('ny-promo-open');
      closeFocusTarget.focus({ preventScroll: true });
    });
  });
  gifts.forEach(gift => gift.addEventListener('click', async () => {
    if (isOpening) return;
    isOpening = true;
    gifts.forEach(other => { other.disabled = true; });
    // Serialize simultaneous choices in different tabs where Web Locks are supported.
    const claim = () => {
      const existing = readGift();
      if (existing) { savedGift = existing; return false; }
      saveGift(gift.dataset.gift);
      return true;
    };
    const isNew = navigator.locks ? await navigator.locks.request(storageKey, claim).catch(claim) : claim();
    syncSavedGift();
    if (!treeDialog.open) { isOpening = false; return; }
    if (!isNew) { showCoupon(); return; }
    reveal.querySelector('h3').textContent = 'Открываем ваш подарок…';
    reveal.querySelector('p').textContent = 'Пусть новый сезон начнётся с приятного!';
    animateGift(gift);
  }));
  window.addEventListener('storage', event => {
    if (event.key !== storageKey) return;
    syncSavedGift();
    if (savedGift && treeDialog.open && !isOpening) showCoupon();
  });
  couponDialog.querySelector('.ny-promo-apply').addEventListener('click', () => {
    if (!savedGift) return;
    const offer = offers[giftOffers[savedGift]];
    const message = leadForm.elements.message;
    let comment = message.value.trim();
    if (insertedNote && comment.startsWith(insertedNote)) comment = comment.slice(insertedNote.length).trimStart();
    insertedNote = offer.note;
    message.value = insertedNote + (comment ? '\n\n' + comment : '');
    message.dispatchEvent(new Event('input', { bubbles: true }));
    closeFocusTarget = leadForm.elements.name;
    closeAll();
  });
  syncSavedGift();
})();
