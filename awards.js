// The medal case. Each medal is drawn from its entry further down the page, then built up
// in layers so it has a real edge. Drag to spin it; click to read about it.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shelf = document.querySelector('.medals');
  const METAL = {
    gold: { light: '#fff1b8', mid: '#e8b23a', deep: '#8a5a0c', edge: '#a8741a', ink: '#5b3a04' },
    silver: { light: '#ffffff', mid: '#c3c8d0', deep: '#6d737d', edge: '#8b919b', ink: '#33373e' },
  };
  const ENAMEL = {
    blue: ['#2f86ff', '#07256e'], red: ['#ff4d55', '#7c0719'], violet: ['#9a6bff', '#2c117f'], teal: ['#18c7bb', '#034b56'],
    green: ['#36cf74', '#054a2a'], orange: ['#ff9340', '#95260a'], gold: ['#f8cd5c', '#a26a0b'], rose: ['#ff6aa9', '#7d1050'],
  };
  // Outlines in polar form: radius for an angle, 1 at the widest.
  const polygon = (n, soft) => a => {
    const s = Math.PI * 2 / n, r = Math.cos(s / 2) / Math.cos((((a % s) + s) % s) - s / 2);
    return Math.pow(Math.pow(r, soft) * .5 + .5 * Math.pow(Math.cos(s / 2) * 1.09, soft), 1 / soft);
  };
  const SHAPE = {
    round: () => 1,
    hex: polygon(6, 2), octagon: polygon(8, 3), penta: polygon(5, 1.6), square: polygon(4, 1.4),
    bloom: a => .955 + .045 * Math.cos(a * 10), burst: a => .968 + .032 * Math.cos(a * 28), clover: a => .92 + .08 * Math.cos(a * 6),
  };
  const outline = (name, R) => {
    let d = '';
    for (let i = 0; i < 180; i++) {
      const a = i / 180 * Math.PI * 2 - Math.PI / 2, r = SHAPE[name](a + Math.PI / 2) * R;
      d += `${i ? 'L' : 'M'}${(100 + Math.cos(a) * r).toFixed(2)} ${(100 + Math.sin(a) * r).toFixed(2)}`;
    }
    return d + 'Z';
  };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Break an engraving into short centred lines.
  const lines = (text, max) => text.split(' ').reduce((all, word) => {
    const end = all.length - 1;
    if (all[end] && (all[end] + ' ' + word).length <= max) all[end] += ' ' + word; else all.push(word);
    return all;
  }, []);

  const coins = [...document.querySelectorAll('.entry[data-medal]')].map((entry, n) => {
    const [metal, shape, enamel] = entry.dataset.medal.split(' ');
    const m = METAL[metal], [lit, dark] = ENAMEL[enamel], id = `m${n}`;
    const result = entry.querySelector('.award-result');
    const place = result.firstChild.textContent.trim(), word = result.querySelector('small')?.textContent ?? '';
    const name = entry.querySelector('.entry-title').textContent.trim(), date = entry.querySelector('.entry-date').textContent.trim();
    const size = { 3: 50, 4: 41, 5: 35 }[place.length] ?? 27;
    const rings = Array.from({ length: 11 }, (_, i) => `<path d="${outline(shape, 76 - i * 6.6)}"/>`).join('');
    const rays = Array.from({ length: 48 }, (_, i) => `<path d="M100 100L100 22" transform="rotate(${i * 7.5} 100 100)"/>`).join('');
    const defs = `<linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.light}"/><stop offset=".3" stop-color="${m.mid}"/><stop offset=".52" stop-color="${m.deep}"/><stop offset=".7" stop-color="${m.mid}"/><stop offset="1" stop-color="${m.light}"/></linearGradient>
      <linearGradient id="${id}b" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${m.light}"/><stop offset=".45" stop-color="${m.mid}"/><stop offset="1" stop-color="${m.deep}"/></linearGradient>
      <radialGradient id="${id}c" cx=".36" cy=".26" r=".95"><stop offset="0" stop-color="${lit}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`;
    const letter = enamel === 'gold' ? '#5b3a04' : '#fff';
    const front = `<span class="front" style="transform:translateZ(7px)"><svg viewBox="0 0 200 200" aria-hidden="true"><defs>${defs}</defs>
      <path d="${outline(shape, 98)}" fill="url(#${id}a)"/><path d="${outline(shape, 90)}" fill="url(#${id}b)"/>
      <path d="${outline(shape, 84)}" fill="${m.deep}"/><path d="${outline(shape, 82.5)}" fill="url(#${id}c)"/>
      <g fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".7">${rings}</g><g stroke="#000" stroke-opacity=".1" stroke-width=".8">${rays}</g>
      <circle cx="100" cy="100" r="51" fill="url(#${id}c)"/><circle cx="100" cy="100" r="51" fill="none" stroke="url(#${id}a)" stroke-width="2.6"/>
      <text x="100" y="${word ? 100 + size * .24 : 100 + size * .35}" font-size="${size}" letter-spacing="-2" fill="${letter}">${esc(place)}</text>
      ${word ? `<text x="100" y="${100 + size * .24 + 19}" font-size="15" letter-spacing="-.2" fill="${letter}" fill-opacity=".9">${esc(word)}</text>` : ''}</svg></span>`;
    const words = lines(name, 17), step = 13.5, top = 100 - (words.length - 1) * step / 2 - 4;
    const back = `<span class="back" style="transform:rotateY(180deg) translateZ(7px)"><svg viewBox="0 0 200 200" aria-hidden="true">
      <path d="${outline(shape, 98)}" fill="url(#${id}a)"/><path d="${outline(shape, 90)}" fill="url(#${id}b)"/><path d="${outline(shape, 82)}" fill="url(#${id}a)" fill-opacity=".75"/>
      <g fill="${m.ink}" font-size="11.5" letter-spacing="-.2">${words.map((l, i) => `<text x="100" y="${top + i * step}">${esc(l)}</text>`).join('')}
      <text x="100" y="${top + words.length * step + 5}" font-size="9.5" fill-opacity=".8">${esc(date)}</text></g></svg></span>`;
    const rim = `<path d="${outline(shape, 98)}" fill="${m.edge}"/>`;
    const edges = [-5.5, -3.7, -1.8, 0, 1.8, 3.7, 5.5].map(z => `<span class="edge" style="transform:translateZ(${z}px)"><svg viewBox="0 0 200 200" aria-hidden="true">${rim}</svg></span>`).join('');
    const mask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="${outline(shape, 98)}"/></svg>`)}") center / contain`;
    const el = document.createElement('a');
    el.className = 'medal';
    el.href = `#${entry.id}`;
    el.draggable = false;
    el.innerHTML = `<span class="coin">${edges}${back}${front}<span class="shine" style="transform:translateZ(7.4px)"></span></span><span class="floor" style="--glow:${lit}66"></span><span><b>${esc(name)}</b><small>${esc(date)}</small></span>`;
    const shine = el.querySelector('.shine');
    shine.style.setProperty('-webkit-mask', mask);
    shine.style.setProperty('mask', mask);
    shelf.append(el);
    return { el, coin: el.querySelector('.coin'), turn: still ? 0 : -540 - n * 50, speed: 0, tilt: 0, lean: 0, aim: 0, n, awake: still };
  });
  shelf.hidden = false;

  let held = null, visible = false, raf = 0, before = 0;
  function draw(now) {
    raf = 0;
    const dt = Math.min(.034, (now - before) / 1000 || .016);
    before = now;
    for (const c of coins) {
      if (!c.awake) continue;
      if (held?.c !== c) {
        // Friction while it is fast, then a spring to whichever face is nearer.
        const rest = Math.abs(c.speed) > 420 ? null : Math.round(c.turn / 360) * 360;
        c.speed += (rest === null ? -c.speed * 1.1 : (rest - c.turn) * 26 - c.speed * 4.2) * dt;
        c.turn += c.speed * dt;
      }
      c.lean += (c.aim - c.lean) * Math.min(1, dt * 8);
      const sway = still ? 0 : Math.sin(now / 1500 + c.n * .9) * 9;
      const y = c.turn + c.lean * 26 + sway;
      c.coin.style.transform = `rotateX(${(c.tilt * -14).toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
      c.coin.classList.toggle('flip', Math.cos(y * Math.PI / 180) < 0);
      c.coin.style.setProperty('--shine', (50 - Math.sin(y * Math.PI / 180) * 120).toFixed(1));
    }
    if (visible && !still) raf = requestAnimationFrame(draw);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(shelf);
  const arrive = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) {
      const c = coins.find(k => k.el === e.target);
      setTimeout(() => { c.awake = true; }, (c.n % 4) * 90);
      arrive.unobserve(e.target);
    }
  }, { threshold: .2 });
  for (const c of coins) {
    c.coin.style.transform = `rotateY(${c.turn}deg)`;
    arrive.observe(c.el);
    c.el.addEventListener('dragstart', e => e.preventDefault());
    c.el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || held) return;
      const r = c.el.getBoundingClientRect();
      c.aim = (e.clientX - r.left) / r.width * 2 - 1;
      c.tilt = (e.clientY - r.top) / r.width * 2 - 1;
    });
    c.el.addEventListener('pointerleave', () => { c.aim = 0; c.tilt = 0; });
    c.coin.addEventListener('pointerdown', e => { if (!e.button && !still) held = { c, x: e.clientX, t: e.timeStamp, moved: 0 }; });
    c.el.addEventListener('click', e => { if (c.spun) { e.preventDefault(); c.spun = false; } else if (!still) c.speed += 700; });
  }
  addEventListener('pointermove', e => {
    if (!held) return;
    const dx = e.clientX - held.x, dt = Math.max(.008, (e.timeStamp - held.t) / 1000);
    held.moved += Math.abs(dx);
    held.c.turn += dx * 1.3;
    held.c.speed = held.c.speed * .5 + Math.max(-2600, Math.min(2600, dx * 1.3 / dt)) * .5;
    held.x = e.clientX;
    held.t = e.timeStamp;
  });
  const drop = () => { if (held) { held.c.spun = held.moved > 6; const { c } = held; setTimeout(() => { c.spun = false; }, 60); held = null; } };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  wake();
}
