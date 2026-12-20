// Switch between the dealer enquiry and the date-only visit request.
(() => {
  const section = document.querySelector('[data-boat-contact]');
  if (!section) return;
  const ordinaryForm = section.querySelector('#lead-form');
  const visitForm = section.querySelector('#boat-visit-form');
  const tabs = [...section.querySelectorAll('[data-boat-contact-tab]')];
  const panels = [...section.querySelectorAll('[data-boat-contact-panel]')];
  const title = section.querySelector('[data-contact-heading]');
  const lead = section.querySelector('[data-contact-lead]');
  const originalTitle = title.innerHTML;
  const originalLead = lead.textContent;
  const city = ordinaryForm.elements.delivery_city;
  const purpose = ordinaryForm.elements.request_purpose;
  const date = visitForm.elements.visit_date;

  const moscowToday = () => {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const part = name => parts.find(item => item.type === name).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
  const setDateLimits = () => {
    date.min = moscowToday();
    date.max = new Date(Date.parse(date.min + 'T12:00:00Z') + 60 * 86400000).toISOString().slice(0, 10);
  };
  setDateLimits();

  const activate = (mode, delivery = false, focus = false) => {
    tabs.forEach(tab => {
      const selected = tab.dataset.boatContactTab === mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panels.forEach(panel => { panel.hidden = panel.dataset.boatContactPanel !== mode; });
    purpose.value = delivery ? 'delivery' : '';
    city.required = delivery;
    if (mode === 'visit') {
      title.replaceChildren('Приходите', document.createElement('br'), 'на просмотр.');
      setDateLimits();
      lead.textContent = 'Выберите удобную дату. Даниил позвонит, чтобы согласовать время просмотра в Порзолово.';
      const model = ordinaryForm.elements.boat_model?.value;
      if (model && visitForm.elements.boat_model.tagName === 'SELECT' && [...visitForm.elements.boat_model.options].some(option => option.value === model)) visitForm.elements.boat_model.value = model;
    } else if (delivery) {
      title.replaceChildren('Рассчитаем', document.createElement('br'), 'доставку.');
      lead.textContent = 'Укажите модель лодки и город доставки. Специалист подберёт вариант перевозки и рассчитает стоимость.';
    } else {
      title.innerHTML = originalTitle;
      lead.textContent = originalLead;
    }
    if (focus) (mode === 'visit' ? date : delivery ? city : ordinaryForm.elements.name).focus({ preventScroll: true });
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab.dataset.boatContactTab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') next = (index + 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      activate(tabs[next].dataset.boatContactTab);
      tabs[next].focus();
    });
  });
  document.querySelectorAll('[data-boat-contact-mode]').forEach(link => link.addEventListener('click', () => {
    activate(link.dataset.boatContactMode, link.dataset.boatContactPurpose === 'delivery', true);
  }));
  document.querySelectorAll('[data-request-model]').forEach(link => link.addEventListener('click', () => activate('enquiry')));
  document.querySelectorAll('a[href="#boat-request"]:not([data-boat-contact-mode])').forEach(link => link.addEventListener('click', () => activate('enquiry')));

  activate('enquiry');
})();
