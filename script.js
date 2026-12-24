// Shared by every page: footer year, the glass bar, and its colour over dark sections.
{
  const year = document.querySelector('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Human or machine: the same page as plain, unstyled HTML. The choice follows the visitor around.
  const root = document.documentElement, main = document.querySelector('main'), source = main.cloneNode(true);
  const view = document.createElement('button');
  view.type = 'button';
  view.className = 'view glass';
  view.setAttribute('role', 'switch');
  view.setAttribute('aria-label', 'Machine view');
  view.innerHTML = '<span>Human</span><span>Machine</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8.500 7-5 5 5 5m7-10 5 5-5 5"/></svg>';
  document.querySelector('.bar .mark').after(view);
  const bornMachine = root.classList.contains('machine');
  const make = (tag, text, attrs = {}) => { const el = Object.assign(document.createElement(tag), attrs); if (text) el.textContent = text; return el; };
  const KEEP = /^(H[1-6]|P|UL|OL|LI|A|STRONG|EM|SMALL|SUP|SUB|TIME|BR|ARTICLE|SECTION|CODE|PRE|BLOCKQUOTE)$/;
  const SKIP = /^(SVG|CANVAS|BUTTON|INPUT|LABEL|SCRIPT|STYLE|NOSCRIPT|DIALOG|NAV)$/i;
  const BLOCK = 'h1,h2,h3,h4,p,ul,ol,article,section,figure,div,details';
  function plain(node, into) {
    for (const n of node.childNodes) {
      if (n.nodeType === 3) into.append(n.data.replace(/\s+/g, ' '));
      if (n.nodeType !== 1) continue;
      if (n.matches('.name')) { into.append(`${n.children[0].textContent} (${n.children[1].textContent})`); continue; }
      if (SKIP.test(n.tagName) || n.getAttribute('aria-hidden') === 'true' || (n.hidden && !n.matches('.example'))) continue;
      let el = into;
      const picture = n.matches('a') && !n.textContent.trim() && n.querySelector('img');
      if (picture || n.tagName === 'IMG') {
        const img = picture || n;
        if (img.alt && (picture || img.closest('figure'))) into.append(make('p')), into.lastChild.append(make('a', `Image: ${img.alt}`, { href: picture ? n.href : img.src }));
        else if (img.alt && !img.matches('.portrait')) into.append(img.alt);
      } else {
        if (KEEP.test(n.tagName)) el = make(n.tagName);
        else if (n.tagName === 'SUMMARY') el = make('p');
        else if (/^(DIV|FIGCAPTION)$/.test(n.tagName) && !n.querySelector(BLOCK)) el = make('p');
        if (el !== into) {
          if (n.id) el.id = n.id;
          if (n.lang) el.lang = n.lang;
          if (n.tagName === 'A') el.href = n.getAttribute('href');
          if (n.dateTime) el.dateTime = n.dateTime;
        }
        plain(n, el);
        if (el !== into && (el.textContent.trim() || el.tagName === 'BR')) into.append(el);
      }
      if (n.nextSibling?.nodeType === 1) into.append(' ');
    }
    return into;
  }
  function machinePage() {
    const page = make('div', '', { className: 'machine-view' });
    const links = list => { const ul = make('ul'); for (const a of list) { const li = make('li'); li.append(make('a', a.textContent.trim(), { href: a.getAttribute('href') })); ul.append(li); } return ul; };
    page.append(make('p', document.title), make('p', document.querySelector('meta[name=description]')?.content), make('p', 'Pages:'), links(document.querySelectorAll('.nav a')), make('hr'));
    page.append(plain(main.querySelector('#cards') ? main : source, make('main'))); // the skills are listed by script
    page.append(make('hr'), make('p', 'Contact:'), links(document.querySelectorAll('.foot nav a')));
    return page;
  }
  let place = 0;
  function show(machine) {
    root.classList.toggle('machine', machine);
    view.setAttribute('aria-checked', String(machine));
    document.querySelector('.machine-view')?.remove();
    if (machine) main.before(machinePage());
  }
  view.setAttribute('aria-checked', String(bornMachine));
  view.addEventListener('click', () => {
    const machine = !root.classList.contains('machine');
    try { if (machine) localStorage.view = 'machine'; else localStorage.removeItem('view'); } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has('view')) { url.searchParams.delete('view'); history.replaceState(null, '', url); }
    // A page that loaded as text has never laid out its pictures, so it starts afresh.
    if (!machine && bornMachine) return location.reload();
    const change = () => {
      if (machine) place = scrollY;
      show(machine);
      scrollTo({ top: machine ? 0 : place, behavior: 'instant' });
      dispatchEvent(new Event('resize'));
    };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
    root.classList.add('is-switching');
    document.startViewTransition(change).finished.finally(() => root.classList.remove('is-switching'));
  });
  if (bornMachine) {
    const begin = () => { show(true); if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView(); };
    if (document.readyState === 'complete') begin(); else addEventListener('DOMContentLoaded', begin);
  }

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
  if (chromium && nav.offsetWidth && matchMedia('(min-width: 861px)').matches) {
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
