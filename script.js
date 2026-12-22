// Shared by every page: footer year, the glass bar, and its colour over dark sections.
{
  const year = document.querySelector('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  // The lens rests on the current page and slides to whatever is pointed at.
  const nav = document.querySelector('.nav');
  const lens = nav.querySelector('.lens');
  const home = lens?.parentElement;
  const slide = link => {
    lens.style.translate = `${link.offsetLeft - home.offsetLeft}px 0`;
    lens.style.width = `${link.offsetWidth}px`;
  };
  if (lens) {
    for (const link of nav.querySelectorAll('a')) {
      link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') slide(link); });
      link.addEventListener('focus', () => slide(link));
    }
    const rest = () => { lens.style.translate = ''; lens.style.width = ''; };
    nav.addEventListener('pointerleave', rest);
    nav.addEventListener('focusout', rest);
  }

  // Glass over a [data-tone="dark"] block turns dark.
  const panes = document.querySelectorAll('.bar .glass');
  const retone = () => {
    const blocks = [...document.querySelectorAll('[data-tone]')].map(el => [el.getBoundingClientRect(), el.dataset.tone]);
    for (const pane of panes) {
      const box = pane.getBoundingClientRect();
      const y = box.top + box.height / 2;
      let dark = false;
      for (const [r, tone] of blocks) if (r.top <= y && r.bottom >= y) dark = tone === 'dark';
      pane.classList.toggle('on-dark', dark);
    }
  };
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; retone(); });
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('tonechange', queue);
  new ResizeObserver(queue).observe(document.body);
  retone();

  // Chromium can bend what lies behind the glass. Elsewhere it stays frosted.
  const chromium = navigator.userAgentData?.brands.some(b => b.brand === 'Chromium');
  if (chromium && matchMedia('(min-width: 861px)').matches) {
    const { width, height } = nav.getBoundingClientRect();
    const w = Math.round(width), h = Math.round(height), r = h / 2, rim = 15;
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const ctx = canvas.getContext('2d');
    const map = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cx = Math.min(Math.max(x + .5, r), w - r);
      const dx = x + .5 - cx, dy = y + .5 - r;
      const d = Math.hypot(dx, dy) || 1;
      const bend = Math.max(0, 1 - (r - d) / rim) ** 2;
      const i = (y * w + x) * 4;
      map.data[i] = 128 - dx / d * bend * 127;
      map.data[i + 1] = 128 - dy / d * bend * 127;
      map.data[i + 2] = 128;
      map.data[i + 3] = 255;
    }
    ctx.putImageData(map, 0, 0);
    document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <filter id="liquid" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feImage href="${canvas.toDataURL()}" width="${w}" height="${h}" result="map"/>
        <feDisplacementMap in="SourceGraphic" in2="map" scale="46" xChannelSelector="R" yChannelSelector="G"/>
      </filter></svg>`);
    nav.classList.add('is-liquid');
  }

  // Quick Look for "Enlarge" links. With a modifier key, or without script, they open as files.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pictures = document.querySelectorAll('.entry figure > a[href]');
  if (pictures.length) {
    const look = document.createElement('dialog');
    look.className = 'look';
    look.innerHTML = '<img alt=""><button type="button" aria-label="Close">✕</button>';
    document.body.append(look);
    const big = look.querySelector('img');
    let small = null;
    const move = (from, to, change) => {
      if (!document.startViewTransition || still) return change();
      from.style.viewTransitionName = 'look';
      const run = document.startViewTransition(() => { from.style.viewTransitionName = ''; to.style.viewTransitionName = 'look'; change(); });
      run.finished.finally(() => { to.style.viewTransitionName = ''; });
    };
    for (const link of pictures) link.addEventListener('click', async e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      small = link.querySelector('img');
      big.src = link.href;
      big.alt = small.alt;
      await big.decode().catch(() => {});
      move(small, big, () => look.showModal());
    });
    const shut = () => move(big, small, () => look.close());
    look.addEventListener('click', shut);
    look.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  }
}
