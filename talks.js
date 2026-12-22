(() => {
  const nav = document.querySelector('.engagement-jump');
  const links = [...nav.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-category]')];
  const status = document.querySelector('[data-engagement-status]');
  const filters = new Map(links.map(link => [link.dataset.filter, link]));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Cover Flow: every entry's picture, in step with the filter below it. */
  const flow = document.querySelector('.flow');
  flow.hidden = false;
  flow.tabIndex = 0;
  flow.setAttribute('role', 'group');
  flow.setAttribute('aria-label', 'Browse by picture. Use the left and right arrow keys, then Enter to open an entry.');
  flow.innerHTML = '<div class="flow-track"></div><div class="flow-label" aria-live="polite"><b></b><span></span></div>';
  const track = flow.firstElementChild, title = flow.querySelector('b'), when = flow.querySelector('.flow-label span');
  const covers = cards.map(card => {
    const source = card.querySelector('.engagement-figure img');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cover';
    b.tabIndex = -1;
    b.setAttribute('aria-label', card.querySelector('h2').textContent);
    const img = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = source.src;
    b.style.setProperty('--ratio', Math.min(1.8, source.getAttribute('width') / source.getAttribute('height')));
    b.append(img);
    track.append(b);
    return { b, card };
  });

  let shown = covers, goal = 0, at = 0, speed = 0, raf = 0, before = 0, drag = null, named = -1;
  const last = () => shown.length - 1;
  const clamp = v => Math.min(last(), Math.max(0, v));

  function draw(now) {
    raf = 0;
    const dt = Math.min(.034, (now - before) / 1000 || .016);
    before = now;
    if (!drag) {
      speed += ((goal - at) * 130 - speed * 20) * dt;
      at += speed * dt;
      if (still || (Math.abs(goal - at) < .001 && Math.abs(speed) < .01)) { at = goal; speed = 0; }
    }
    const w = covers[0].b.offsetHeight * 1.5 || 400;
    shown.forEach(({ b }, i) => {
      const d = i - at, side = Math.max(-1, Math.min(1, d)), away = Math.abs(d);
      b.style.transform = `translateX(-50%) translate3d(${side * w * .62 + (d - side) * w * .2}px, 0, ${-Math.min(1, away) * w * .42}px) rotateY(${-side * 62}deg)`;
      b.style.zIndex = 200 - Math.round(away * 4);
      b.style.visibility = away > 9 ? 'hidden' : '';
      b.style.filter = away > .02 ? `brightness(${(1 - Math.min(1, away) * .38).toFixed(2)})` : '';
    });
    const near = clamp(Math.round(at));
    if (near !== named) {
      named = near;
      const { card } = shown[near];
      title.textContent = card.querySelector('h2').textContent;
      title.lang = /[\u0e00-\u0e7f]/.test(title.textContent) ? 'th' : 'en';
      when.textContent = card.querySelector('.engagement-date').textContent;
    }
    if (drag || at !== goal) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const go = i => { goal = clamp(i); wake(); };
  function openEntry(i) {
    const { card } = shown[i];
    card.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
    card.classList.remove('found');
    void card.offsetWidth;
    card.classList.add('found');
    card.tabIndex = -1;
    card.focus({ preventScroll: true });
  }

  flow.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[e.key];
    if (step) { e.preventDefault(); go(goal + step); }
    if (e.key === 'Enter' && e.target === flow) openEntry(goal);
  });
  flow.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical still scrolls the page
    e.preventDefault();
    at = clamp(at + e.deltaX / 240);
    goal = Math.round(at);
    wake();
  }, { passive: false });
  flow.addEventListener('pointerdown', e => {
    if (e.button) return;
    drag = { x: e.clientX, from: at, moved: 0, v: 0, t: e.timeStamp, last: e.clientX };
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const w = covers[0].b.offsetHeight * .75;
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x));
    if (drag.moved < 6) return;
    drag.v = (drag.last - e.clientX) / w / Math.max(.008, (e.timeStamp - drag.t) / 1000);
    drag.last = e.clientX; drag.t = e.timeStamp;
    at = Math.min(last() + .4, Math.max(-.4, drag.from + (drag.x - e.clientX) / w));
    wake();
  });
  const release = e => {
    if (!drag) return;
    const { moved, v } = drag;
    drag = null;
    if (moved >= 6) go(Math.round(at + Math.max(-4, Math.min(4, v * .16))));
    else if (e.type === 'pointerup') {
      const hit = shown.findIndex(({ b }) => b.contains(document.elementFromPoint(e.clientX, e.clientY)));
      if (hit >= 0) hit === goal ? openEntry(hit) : go(hit);
    }
    wake();
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  // Assistive technology activates a cover without pointer events.
  track.addEventListener('click', e => {
    if (e.detail !== 0) return;
    const hit = shown.findIndex(({ b }) => b === e.target.closest('.cover'));
    if (hit >= 0) openEntry(hit);
  });
  addEventListener('resize', wake);

  /* Filter, kept in the address so links such as #teaching still work. */
  function render() {
    const hash = location.hash.slice(1);
    const category = filters.has(hash) ? hash : 'all';
    let count = 0;
    for (const card of cards) {
      card.hidden = category !== 'all' && card.dataset.category !== category;
      if (!card.hidden) count++;
    }
    for (const [key, link] of filters) {
      if (key === category) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    status.textContent = count + ' of ' + cards.length + ' entries shown';
    for (const { b, card } of covers) b.hidden = card.hidden;
    shown = covers.filter(({ card }) => !card.hidden);
    const target = shown.findIndex(({ card }) => card.id === hash);
    goal = target >= 0 ? target : Math.min(3, last() >> 1);
    at = still ? goal : Math.min(last(), goal + 6); // the covers flick in
    speed = 0;
    named = -1;
    wake();
  }
  for (const link of links) link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (document.startViewTransition && !still) document.startViewTransition(render); else render();
  });
  window.addEventListener('hashchange', render);
  window.addEventListener('popstate', render);
  nav.hidden = false;
  render();
  // The covers above push the list down, so land on a linked entry once they are in.
  const linked = document.getElementById(location.hash.slice(1));
  if (linked && cards.includes(linked)) requestAnimationFrame(() => linked.scrollIntoView({ behavior: 'instant' }));
})();
