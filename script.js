(function () {
  'use strict';
  const { Cell, Stage, Sea, clamp } = window.Lattice;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('#year').textContent = new Date().getFullYear();

  /* Menu */
  const toggle = $('#menuToggle'), menu = $('#menu');
  function setMenu(open) {
    root.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.inert = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }
  $$('nav a', menu).forEach((a, i) => { a.style.setProperty('--i', i); a.addEventListener('click', () => setMenu(false)); });
  toggle.addEventListener('click', () => setMenu(!root.classList.contains('open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('open')) { setMenu(false); toggle.focus(); } });
  matchMedia('(min-width: 961px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  /* Copy email */
  const copy = $('#copyEmail');
  let copyTimer;
  copy.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(copy.dataset.email); } catch (e) { ok = false; }
    copy.textContent = ok ? 'Copied' : 'Press and hold';
    copy.classList.toggle('done', ok);
    $('#live').textContent = ok ? 'Email address copied' : 'Could not copy. Select the address instead.';
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copy.textContent = 'Copy'; copy.classList.remove('done'); }, 2200);
  });

  /* Reveals */
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -9% 0px', threshold: .08 });
  $$('.rise, .mask').forEach(el => seen.observe(el));
  const cards = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { rootMargin: '-6% 0px -10% 0px', threshold: .12 });
  $$('.card').forEach(el => cards.observe(el));

  /* Lead paragraph lights up word by word */
  const lead = $('#lead');
  let words = [];
  if (!still) {
    lead.innerHTML = lead.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
    words = $$('span', lead);
  }

  /* Page measurements: read once per layout change, never while scrolling */
  const el = { header: $('#header'), cell: $('#cell'), arch: $('.arch'), track: $('#track'), research: $('#research'), lower: $('.lower') };
  const panels = $$('.panel'), ticks = $$('.ticks i'), links = $$('.pill a'), dot = $('.pill-dot');
  const sections = $$('section[id]');
  let M = {}, vh = innerHeight, y = scrollY;
  const box = e => { const r = e.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; };
  function measure() {
    vh = innerHeight;
    M = { lead: box(lead), track: box(el.track), research: box(el.research), lower: box(el.lower), cell: box(el.cell), panels: panels.map(box), sections: sections.map(box), links: links.map(a => [a.offsetLeft, a.offsetWidth]) };
    active = null;
  }

  let active = null;
  function nav() {
    let cur = 0;
    M.sections.forEach((s, i) => { if (s.top <= y + vh * .4) cur = i; });
    const id = sections[cur].id;
    if (id !== active) {
      active = id;
      const i = links.findIndex(a => a.hash === '#' + id);
      links.forEach((a, j) => { a.classList.toggle('on', i === j); i === j ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
      if (i >= 0) { dot.style.transform = `translateX(${M.links[i][0]}px)`; dot.style.width = M.links[i][1] + 'px'; } else dot.style.width = 0;
    }
    el.header.classList.toggle('moved', y > 60);
    const r = M.research;
    root.classList.toggle('on-dark', y + 40 > r.top && y + 40 < r.top + r.h && !root.classList.contains('open'));
  }

  /* Scenes */
  const cell = new Cell($('.cell-back'), $('.cell-front'), $('.arch')), stage = new Stage($('#stage')), sea = new Sea($('#sea'));
  const v = { t: 0, set: 0, out: 0, rail: 0, mx: 0, my: 0 };
  let mx = 0, my = 0, lit = -1;
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  const start = performance.now();
  let last = start;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .1), time = (now - start) / 1000;
    last = now;
    y = scrollY;
    // frame-rate independent easing: same softness at 60 and 120 Hz
    const soft = still ? 1 : 1 - Math.exp(-dt * 7);
    const to = (k, goal) => { v[k] += (goal - v[k]) * soft; if (Math.abs(goal - v[k]) < .0004) v[k] = goal; return v[k]; };
    const near = b => b.top < y + vh && b.top + b.h > y;
    nav();
    to('mx', mx); to('my', my);

    if (near({ top: M.cell.top - 80, h: M.cell.h + 160 })) {
      const out = to('out', clamp((y - Math.max(0, M.cell.top - vh * .08)) / (vh * .8)));
      cell.draw(still ? 0 : time, still ? 9 : time, out, v.mx, v.my);
      if (!still) { el.arch.style.transform = `translate3d(0,${(out * 40).toFixed(1)}px,0)`; el.arch.style.setProperty('--py', `${(-out * 10).toFixed(2)}%`); }
    }
    if (words.length && near(M.lead)) {
      const n = Math.round(clamp((y + vh * .84 - M.lead.top) / (M.lead.h + vh * .3)) * words.length);
      if (n !== lit) { words.forEach((w, i) => w.classList.toggle('lit', i < n)); lit = n; }
    }
    if (near(M.track)) el.track.style.setProperty('--p', to('rail', clamp((y + vh * .62 - M.track.top) / M.track.h)).toFixed(4));
    if (near(M.research)) {
      const mid = y + vh / 2, c = M.panels.map(p => p.top + p.h / 2);
      const goal = clamp((mid - c[0]) / (c[1] - c[0]), 0, 3);
      const from = M.research.top - vh * .3, set = clamp((y - from) / (M.panels[0].top - vh * .25 - from));
      stage.draw(still ? 0 : time, to('t', still ? Math.round(goal) : goal), to('set', still ? 1 : set), v.mx, v.my);
      M.panels.forEach((p, i) => ticks[i].style.setProperty('--f', clamp((mid - p.top) / p.h).toFixed(3)));
    }
    if (near(M.lower)) sea.draw(still ? 0 : time);
    if (!still) requestAnimationFrame(frame);
  }

  let rz;
  function relayout() { cell.resize(); stage.resize(); sea.resize(); measure(); if (still) frame(performance.now()); }
  new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(relayout, 80); }).observe(document.body);
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(relayout, 80); });
  measure();
  requestAnimationFrame(frame);
  if (still) addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
})();
