(() => {
  const nav = document.querySelector('.engagement-jump');
  const links = [...nav.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-category]')];
  const status = document.querySelector('[data-engagement-status]');
  const filters = new Map(links.map(link => [link.dataset.filter, link]));
  function render() {
    const hash = location.hash.slice(1);
    const category = filters.has(hash) ? hash : 'all';
    let shown = 0;
    for (const card of cards) {
      card.hidden = category !== 'all' && card.dataset.category !== category;
      if (!card.hidden) shown++;
    }
    for (const [key, link] of filters) {
      if (key === category) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    status.textContent = shown + ' of ' + cards.length + ' entries shown';
  }
  for (const link of links) link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    render();
  });
  window.addEventListener('hashchange', render);
  window.addEventListener('popstate', render);
  nav.hidden = false;
  render();
})();