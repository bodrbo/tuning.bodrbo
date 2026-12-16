// Shared seasonal decoration. Does not alter navigation or form submission.
(() => {
  const header = document.querySelector('.new-year-season .site-header');
  if (!header || document.querySelector('[data-new-year-decoration]')) return;

  const preferenceKey = 'bodrbo-new-year-snow';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const readPreference = () => {
    try { return localStorage.getItem(preferenceKey); } catch { return null; }
  };

  const bar = document.createElement('div');
  bar.className = 'ny-topline';
  bar.dataset.newYearDecoration = 'true';
  bar.innerHTML = '<span>Курс на новые приключения</span><strong>С наступающим 2027 годом!</strong><button class="ny-snow-toggle" type="button" aria-pressed="false" aria-controls="new-year-snow">Снег: выкл.</button>';
  document.body.prepend(bar);

  const svgNS = 'http://www.w3.org/2000/svg';
  const logo = header.querySelector('.brand__logo');
  if (logo) {
    const logoWrap = document.createElement('div');
    logoWrap.className = 'ny-brand-logo';
    logo.before(logoWrap);
    logoWrap.append(logo);
    const hat = document.createElementNS(svgNS, 'svg');
    hat.setAttribute('class', 'ny-brand-hat');
    hat.setAttribute('viewBox', '0 0 120 80');
    hat.setAttribute('aria-hidden', 'true');
    hat.setAttribute('focusable', 'false');
    hat.innerHTML = '<path fill="#df302e" d="M18 55C23 37 31 12 54 9c23-3 43 9 51 27-9-3-17-10-25-10-4 9-2 19 5 29Z"/><path fill="#f65146" d="M24 50c7-21 17-34 34-36-14 8-20 23-22 38Z"/><path fill="#b82128" d="M80 26c-4 9-2 19 5 29H68c-1-12 3-23 12-29Z"/><rect x="10" y="50" width="84" height="19" rx="9.5" fill="#fffdf5"/><path fill="#e9e9e3" d="M12 61c18 4 58 5 80-1-1 5-4 9-9 9H20c-4 0-7-3-8-8Z"/><path fill="#fffdf5" d="m104 27 5 1 4 4 1 5-2 5-5 3-5-1-4-3-2-5 2-5Z"/>';
    logoWrap.append(hat);
  }
  const garland = document.createElementNS(svgNS, 'svg');
  garland.setAttribute('class', 'ny-garland');
  garland.setAttribute('viewBox', '0 0 1440 55');
  garland.setAttribute('preserveAspectRatio', 'none');
  garland.setAttribute('aria-hidden', 'true');
  garland.innerHTML = '<path class="ny-wire" d="M0 9Q180 48 360 9Q540 48 720 9Q900 48 1080 9Q1260 48 1440 9"/>';
  for (let x = 24, i = 0; x < 1440; x += 46, i++) {
    const position = (x % 360) / 360;
    const bulb = document.createElementNS(svgNS, 'g');
    bulb.setAttribute('class', 'ny-bulb');
    bulb.setAttribute('transform', `translate(${x} ${9 + 78 * position * (1 - position)})`);
    bulb.style.setProperty('--delay', `${(i % 5) * 0.6}s`);
    bulb.innerHTML = '<path d="M0 0v9"/><ellipse cy="13" rx="3.5" ry="5"/>';
    garland.append(bulb);
  }
  header.append(garland);

  const snow = document.createElement('div');
  snow.className = 'ny-snow';
  snow.id = 'new-year-snow';
  snow.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 32; i++) {
    const flake = document.createElement('span');
    flake.className = 'ny-flake';
    flake.style.cssText = `--x:${(i * 37.7) % 100}%;--size:${i % 5 === 0 ? 3 : 1.5}px;--duration:${12 + i % 9}s;--delay:-${i % 18}s;--static-y:${(i * 29) % 100}%`;
    snow.append(flake);
  }
  document.body.append(snow);

  const button = bar.querySelector('button');
  const setSnow = enabled => {
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = `Снег: ${enabled ? 'вкл.' : 'выкл.'}`;
    snow.classList.toggle('is-off', !enabled);
  };
  const restorePreference = () => {
    const saved = readPreference();
    setSnow(saved === null ? !motion.matches : saved === 'on');
  };
  button.addEventListener('click', () => {
    const enabled = button.getAttribute('aria-pressed') !== 'true';
    setSnow(enabled);
    try { localStorage.setItem(preferenceKey, enabled ? 'on' : 'off'); } catch { /* Optional preference storage. */ }
  });
  window.addEventListener('storage', event => { if (event.key === preferenceKey || event.key === null) restorePreference(); });
  motion.addEventListener('change', restorePreference);
  const pauseWhenHidden = () => document.body.classList.toggle('ny-decoration-paused', document.hidden);
  document.addEventListener('visibilitychange', pauseWhenHidden);
  restorePreference();
  pauseWhenHidden();
})();
