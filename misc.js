// A desktop for the web projects, assembled from the lists below it.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const section = document.querySelector('.directory');
  const desk = section.querySelector('.desk');
  const tile = logo => {
    const t = document.createElement('span');
    const bleed = logo.naturalWidth >= 180 || /svg/.test(logo.src);
    t.className = `tile${logo.classList.contains('festival-logo') ? ' night' : bleed ? ' full' : ''}`;
    const img = new Image();
    img.src = logo.src;
    img.alt = '';
    t.append(img);
    return t;
  };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

  async function build() {
    const items = [...section.querySelectorAll('.web-projects li')];
    await Promise.all(items.map(li => li.querySelector('.project-name img').decode().catch(() => {})));
    const apps = items.map(li => {
      const link = li.querySelector('a'), row = link.querySelector('.project-name'), logo = row.querySelector('img');
      const name = row.textContent.trim();
      const app = { li, name, href: link.href, about: li.querySelector('p').textContent, shot: link.querySelector(':scope > img').src, icon: tile(logo) };
      row.replaceChildren(tile(logo), el('span', 'name', name));
      return app;
    });

    desk.setAttribute('role', 'group');
    desk.setAttribute('aria-label', 'Web projects on a desktop. Pick one from the Dock to preview it.');
    desk.innerHTML = `<svg class="wallpaper" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="w0" x2="0" y2="1"><stop stop-color="#0a2a6e"/><stop offset=".55" stop-color="#3f86e0"/><stop offset="1" stop-color="#ffd9b0"/></linearGradient>
      ${[['#8fd0ff', '#2f78dd'], ['#5fb2ff', '#1c55bd'], ['#ff9d7a', '#d8457c'], ['#7a5cf0', '#3a2fa8'], ['#2c62d6', '#0b1f66']].map(([a, b], i) => `<linearGradient id="w${i + 1}" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>
      <rect width="1200" height="760" fill="url(#w0)"/>
      <path fill="url(#w1)" d="M0 330C190 210 360 250 560 340S960 430 1200 210V760H0Z"/>
      <path fill="url(#w2)" d="M0 460C240 330 420 400 640 450S1010 470 1200 330V760H0Z"/>
      <path fill="url(#w3)" d="M0 520C160 560 330 640 560 560S900 380 1200 470V760H0Z"/>
      <path fill="url(#w4)" d="M0 610C230 540 420 690 680 640S1020 510 1200 590V760H0Z"/>
      <path fill="url(#w5)" d="M0 700C260 610 470 760 760 710S1060 640 1200 680V760H0Z"/></svg>
      <div class="menubar"><b></b><span></span></div>
      <div class="window"><div class="titlebar"><span class="lights"><i></i><i></i><i></i></span><span class="address"></span></div>
        <a target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true"><img class="shot" alt="" width="825" height="480"></a>
        <div class="caption"><div aria-live="polite"><b></b><p></p></div><a class="pill" target="_blank" rel="noopener noreferrer">Open</a></div></div>
      <div class="dock" role="toolbar" aria-label="Dock"></div>`;
    const q = s => desk.querySelector(s);
    const win = q('.window'), dock = q('.dock');
    let current = -1, busy = null;

    // The window pours in and out of its Dock icon.
    const genie = (button, out) => {
      const w = win.getBoundingClientRect(), b = button.getBoundingClientRect();
      const x = b.left + b.width / 2 - w.left - w.width / 2, y = b.top + b.height / 2 - w.top - w.height / 2;
      const frames = [
        { transform: 'none', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', opacity: 1 },
        { transform: `translate(${x * .45}px, ${y * .4}px) scale(.72, .78)`, clipPath: 'polygon(0 0, 100% 0, 68% 100%, 32% 100%)', opacity: 1, offset: .5 },
        { transform: `translate(${x}px, ${y}px) scale(.06, .05)`, clipPath: 'polygon(20% 0, 80% 0, 60% 100%, 40% 100%)', opacity: .2 },
      ];
      return win.animate(out ? frames : frames.reverse().map(({ offset, ...f }) => f), { duration: out ? 260 : 420, easing: out ? 'cubic-bezier(.5, 0, .9, .5)' : 'cubic-bezier(.16, .8, .3, 1)' }).finished;
    };
    async function show(i, animate = true) {
      if (i === current) return;
      const mine = busy = {}, was = current, app = apps[i];
      current = i;
      buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      const next = new Image();
      next.src = app.shot;
      const ready = next.decode().catch(() => {});
      if (animate && !still && was >= 0) await genie(buttons[was], true).catch(() => {});
      await ready;
      if (busy !== mine) return;
      const host = new URL(app.href).host;
      q('.address').textContent = host;
      q('.menubar b').textContent = app.name;
      q('.shot').src = app.shot;
      q('.window > a').href = app.href;
      q('.caption b').textContent = app.name;
      q('.caption p').textContent = app.about;
      q('.pill').href = app.href;
      q('.pill').setAttribute('aria-label', `Open ${app.name}`);
      if (animate && !still) genie(buttons[i], false).catch(() => {});
    }
    const buttons = apps.map((app, i) => {
      const b = el('button');
      b.type = 'button';
      b.append(app.icon, el('span', '', app.name));
      b.addEventListener('click', () => show(i));
      dock.append(b);
      return b;
    });

    // Magnification: each icon grows with its distance to the pointer.
    let sizes = buttons.map(() => 50), aim = [...sizes], raf = 0;
    const settle = () => {
      raf = 0;
      let moving = false;
      sizes = sizes.map((s, i) => { const n = s + (aim[i] - s) * .32; if (Math.abs(aim[i] - n) > .2) moving = true; return n; });
      buttons.forEach((b, i) => b.style.setProperty('--s', `${sizes[i].toFixed(1)}px`));
      if (moving) raf = requestAnimationFrame(settle);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(settle); };
    if (!still) {
      dock.addEventListener('pointermove', e => {
        aim = buttons.map(b => {
          const r = b.getBoundingClientRect(), d = Math.min(1, Math.abs(e.clientX - r.left - r.width / 2) / 150);
          return 50 + 36 * Math.cos(d * Math.PI / 2) ** 2;
        });
        wake();
      });
      dock.addEventListener('pointerleave', () => { aim = buttons.map(() => 50); wake(); });
    }

    const clock = () => { q('.menubar span').textContent = `Bangkok ${new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date())}`; };
    clock();
    setInterval(clock, 15000);
    desk.hidden = false;
    section.classList.add('has-desk');
    show(0, false);
  }
  build();
}
