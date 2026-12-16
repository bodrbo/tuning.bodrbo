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
