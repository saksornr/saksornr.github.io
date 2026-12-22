// Figures that fail to load fall back to a drawn concept.
{
  const fallback = img => {
    const figure = img.closest('.pub-visual');
    const drawn = img.nextElementSibling;
    if (!figure || !drawn?.classList.contains('pub-fallback')) return;
    img.hidden = true;
    drawn.hidden = false;
    const caption = figure.closest('figure').querySelector('figcaption');
    if (caption) caption.textContent = 'Concept illustration';
  };
  document.addEventListener('error', e => { if (e.target instanceof HTMLImageElement) fallback(e.target); }, true);
  for (const img of document.querySelectorAll('.pub-visual img')) if (img.complete && !img.naturalWidth) fallback(img);
}

// Time Machine: the same articles, lifted out of the page into a stack that runs back to 2022.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const papers = [...document.querySelectorAll('.publication')];
  for (const p of papers) p.dataset.year = p.closest('.pub-group').querySelector('.pub-year').textContent;
  const enter = document.querySelector('.tm-enter');
  const chevron = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const box = document.createElement('dialog');
  box.className = 'tm';
  box.setAttribute('aria-label', 'Publications in Time Machine');
  box.innerHTML = `<canvas aria-hidden="true"></canvas><div class="tm-space"></div><div class="tm-scale" role="group" aria-label="Go to a paper"></div>
    <div class="tm-bar glass on-dark"><button type="button" class="leave">Done</button><output aria-live="polite"></output>
    <button type="button" class="step older" aria-label="Older paper">${chevron('m6 15 6-6 6 6')}</button><button type="button" class="step newer" aria-label="Newer paper">${chevron('m6 9 6 6 6-6')}</button></div>`;
  document.body.append(box);
  const space = box.querySelector('.tm-space'), scale = box.querySelector('.tm-scale'), out = box.querySelector('output');
  const older = box.querySelector('.older'), newer = box.querySelector('.newer');
  const last = papers.length - 1;

  // Oldest at the top of the scale, today at the bottom, as on a Mac.
  const ticks = papers.map((paper, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.tabIndex = -1;
    b.setAttribute('aria-label', `${paper.dataset.year}: ${paper.querySelector('.publication-title').textContent}`);
    if (papers[i - 1]?.dataset.year !== paper.dataset.year) b.innerHTML = `<span>${paper.dataset.year}</span>`;
    b.addEventListener('click', () => go(i));
    scale.prepend(b);
    return b;
  });
  scale.addEventListener('pointermove', e => {
    for (const t of ticks) { const r = t.getBoundingClientRect(); t.style.setProperty('--near', Math.max(0, 1 - Math.abs(e.clientY - r.top - r.height / 2) / 80).toFixed(2)); }
  });
  scale.addEventListener('pointerleave', () => { for (const t of ticks) t.style.setProperty('--near', 0); });

  let goal = 0, at = 0, speed = 0, raf = 0, before = 0, homes = [];
  function go(i) {
    goal = Math.min(last, Math.max(0, i));
    papers.forEach((p, k) => { p.classList.toggle('front', k === goal); p.inert = k !== goal; });
    ticks.forEach((t, k) => t.toggleAttribute('aria-current', k === goal));
    out.textContent = `${papers[goal].dataset.year} · ${goal + 1} of ${papers.length}`;
    older.disabled = goal === last;
    newer.disabled = goal === 0;
    papers[goal].classList.toggle('tall', papers[goal].scrollHeight > papers[goal].clientHeight + 1);
    if (still) at = goal;
  }

  const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d');
  const stars = Array.from({ length: 420 }, () => [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()]);
  function sky(dt) {
    const w = canvas.width = innerWidth, h = canvas.height = innerHeight, cx = w / 2, cy = h * .3;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * .8);
    g.addColorStop(0, '#4a5f9e'); g.addColorStop(.1, '#2c3a74'); g.addColorStop(.38, '#141a3c'); g.addColorStop(1, '#04050b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'round';
    const drift = still ? 0 : .035 + speed * .16;
    for (const s of stars) {
      s[2] -= drift * dt;
      if (s[2] <= .02) { s[2] = 1; s[0] = Math.random() * 2 - 1; s[1] = Math.random() * 2 - 1; }
      if (s[2] > 1) s[2] = .03;
      const k = .5 / s[2], j = .5 / Math.max(.02, s[2] + drift * .05 + .001);
      ctx.strokeStyle = `rgb(215 228 255 / ${(1 - s[2]) * .9})`;
      ctx.lineWidth = (1 - s[2]) * 1.9 + .3;
      ctx.beginPath();
      ctx.moveTo(cx + s[0] * k * w * .5, cy + s[1] * k * h * .5);
      ctx.lineTo(cx + s[0] * j * w * .5 + .1, cy + s[1] * j * h * .5);
      ctx.stroke();
    }
  }
  function draw(now) {
    const dt = Math.min(.04, (now - before) / 1000 || .016);
    before = now;
    speed += ((goal - at) * 95 - speed * 17) * dt;
    at += speed * dt;
    if (still) { at = goal; speed = 0; }
    sky(dt);
    papers.forEach((p, i) => {
      const d = i - at; // above zero: further back in time
      const gone = d < 0;
      p.style.transform = gone
        ? `translate(-50%, -50%) translate3d(0, ${-d * 60}vh, ${-d * 420}px)`
        : `translate(-50%, -50%) translate3d(0, ${-d * 46}px, ${-d * 170}px)`;
      p.style.opacity = gone ? Math.max(0, 1 + d * 1.5) : Math.min(1, Math.max(0, 7 - d));
      p.style.filter = gone || d < .02 ? '' : `brightness(${Math.max(.45, 1 - d * .09).toFixed(3)})`;
      p.style.visibility = d < -.7 || d > 7 ? 'hidden' : '';
      p.style.zIndex = 100 - i;
    });
    raf = requestAnimationFrame(draw);
  }

  const swap = change => (document.startViewTransition && !still ? document.startViewTransition(change) : change());
  function open() {
    const mid = innerHeight / 2;
    const near = papers.map(p => { const r = p.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - mid); });
    const first = scrollY < innerHeight * .5 ? 0 : near.indexOf(Math.min(...near));
    swap(() => {
      homes = papers.map(p => { const mark = document.createElement('i'); mark.hidden = true; p.replaceWith(mark); space.append(p); return mark; });
      at = first; speed = 0; before = 0;
      box.showModal();
      go(first);
      cancelAnimationFrame(raf);
      draw(performance.now());
    });
  }
  function close() {
    swap(() => {
      cancelAnimationFrame(raf);
      papers.forEach((p, i) => { p.removeAttribute('style'); p.classList.remove('front', 'tall'); p.inert = false; homes[i].replaceWith(p); });
      box.close();
      if (goal > 0) papers[goal].scrollIntoView({ block: 'center', behavior: 'instant' });
      enter.focus({ preventScroll: true });
    });
  }
  enter.hidden = false;
  enter.addEventListener('click', open);
  box.querySelector('.leave').addEventListener('click', close);
  box.addEventListener('cancel', e => { e.preventDefault(); close(); });
  older.addEventListener('click', () => go(goal + 1));
  newer.addEventListener('click', () => go(goal - 1));
  space.addEventListener('click', e => { const i = papers.indexOf(e.target.closest('.publication')); if (i >= 0 && i !== goal) { e.preventDefault(); go(i); } });
  box.addEventListener('keydown', e => {
    if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(goal + 1); }
    if (['ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); go(goal - 1); }
    if (e.key === 'Home') { e.preventDefault(); go(0); }
    if (e.key === 'End') { e.preventDefault(); go(last); }
  });
  let wheel = 0, rested = 0;
  box.addEventListener('wheel', e => {
    const card = e.target.closest?.('.publication.front');
    if (card?.classList.contains('tall')) { // let a tall paper scroll to its end first
      const room = e.deltaY > 0 ? card.scrollHeight - card.clientHeight - card.scrollTop : card.scrollTop;
      if (room > 8) { wheel = 0; return; }
    }
    e.preventDefault();
    if (e.timeStamp - rested > 260) wheel = 0;
    rested = e.timeStamp;
    wheel += e.deltaY;
    if (Math.abs(wheel) > 70) { go(goal + (wheel > 0 ? 1 : -1)); wheel = 0; }
  }, { passive: false });
  let grab = null; // a swipe turns the page, unless a tall paper still has room to scroll that way
  space.addEventListener('touchstart', e => {
    const card = papers[goal], tall = card.classList.contains('tall') && card.contains(e.target);
    grab = e.touches.length > 1 ? null : {
      y: e.touches[0].clientY,
      above: tall ? card.scrollTop : 0,
      below: tall ? card.scrollHeight - card.clientHeight - card.scrollTop : 0
    };
  }, { passive: true });
  space.addEventListener('touchcancel', () => { grab = null; });
  space.addEventListener('touchend', e => {
    if (!grab) return;
    const up = grab.y - e.changedTouches[0].clientY;
    if (Math.abs(up) > 50 && (up > 0 ? grab.below : grab.above) <= 8) go(goal + (up > 0 ? 1 : -1));
    grab = null;
  });
}
