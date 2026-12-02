// Homepage: topics × methods matrix, latest-work list and the background network.
// Posts come from the listing in index.qmd (template files/templates/post-data.ejs).
// To place a post in the matrix, give it `topics:` and `methods:` in its front matter,
// using the ids below. Add a new row or column by adding it here.
(() => {
  const TOPICS = [
    ['complexity', 'Complexity economics'],
    ['regional-development', 'Regional development'],
    ['production-networks', 'Production networks'],
    ['sustainability', 'Sustainability & post-growth'],
    ['well-being', 'Well-being'],
    ['teaching', 'Teaching']
  ].map(([id, name]) => ({ id, name }));
  const METHODS = [
    ['network-analysis', 'Network analysis'],
    ['machine-learning', 'Machine learning'],
    ['llms', 'LLMs'],
    ['agent-based-models', 'Agent-based models'],
    ['data-pipelines', 'Data pipelines'],
    ['interactive-vis', 'Interactive vis']
  ].map(([id, name]) => ({ id, name }));
  const LATEST = 4;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plain = s => { const d = document.createElement('div'); d.innerHTML = String(s ?? ''); return d.textContent.replace(/\*/g, '').trim(); };
  const arr = v => Array.isArray(v) ? v : v ? [v] : [];

  const raw = document.getElementById('post-data-json');
  let all = [];
  try { all = raw ? JSON.parse(decodeURIComponent(raw.dataset.json)) : []; } catch (e) { console.error('home.js: could not read post data', e); }
  const link = p => String(p || '').replace(/^\//, '').replace(/\.qmd$/, '.html');
  const posts = all.map(p => {
    const cats = arr(p.categories).map(c => String(c).toLowerCase());
    return {
      title: plain(p.title), blurb: plain(p.description), venue: plain(p.subtitle), date: plain(p.date),
      kind: cats.includes('paper') ? 'Paper' : cats.includes('project') ? 'Project' : '',
      href: link(p.path), topics: arr(p.topics), methods: arr(p.methods)
    };
  });
  const topic = id => TOPICS.find(t => t.id === id), method = id => METHODS.find(m => m.id === id);

  // ---------- background network ----------
  const cv = document.getElementById('home-bg'), ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, nodes = [], edges = [], sem = [], mouse = null, hotP = new Set(), hotT = new Set(), pri = '#888', acc = '#333';
  const probe = document.createElement('span'); probe.hidden = true; document.body.append(probe);
  const colors = () => { probe.style.color = 'var(--pri)'; pri = getComputedStyle(probe).color; probe.style.color = 'var(--acc)'; acc = getComputedStyle(probe).color; };
  function build() {
    const dpr = devicePixelRatio || 1; W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const amb = Math.round(Math.min(120, Math.max(36, W * H / 15000)));
    const mk = (kind, id, r) => { const hx = rnd() * W, hy = rnd() * H; return { kind, id, r, hx, hy, x: hx, y: hy, vx: 0, vy: 0, ph: rnd() * 6.28, glow: 0 }; };
    nodes = [...TOPICS.map(t => mk('t', t.id, 8)), ...posts.map((p, i) => mk('p', i, 6)), ...Array.from({ length: amb }, () => mk('a', null, 2.4 + rnd() * 2.2))];
    const seen = new Set(); edges = [];
    nodes.forEach((a, i) => {
      nodes.map((b, j) => [j, Math.hypot(a.hx - b.hx, a.hy - b.hy)]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 2)
        .forEach(([j]) => { const k = i < j ? i + '-' + j : j + '-' + i; if (!seen.has(k)) { seen.add(k); edges.push([a, nodes[j]]); } });
    });
    const T = Object.fromEntries(nodes.filter(n => n.kind === 't').map(n => [n.id, n]));
    sem = []; nodes.filter(n => n.kind === 'p').forEach(n => posts[n.id].topics.forEach(t => T[t] && sem.push([n, T[t]])));
  }
  const hot = n => n.kind === 'p' ? hotP.has(n.id) : n.kind === 't' ? hotT.has(n.id) : false;
  function step(t) {
    for (const n of nodes) {
      const hx = n.hx + Math.sin(t / 3800 + n.ph) * 10, hy = n.hy + Math.cos(t / 4300 + n.ph) * 10;
      n.vx += (hx - n.x) * .012; n.vy += (hy - n.y) * .012;
      if (mouse) { const dx = n.x - mouse.x, dy = n.y - mouse.y, d = Math.hypot(dx, dy); if (d < 160 && d > .5) { const f = (160 - d) / 160 * 1.6; n.vx += dx / d * f; n.vy += dy / d * f; } }
      n.vx *= .86; n.vy *= .86; n.x += n.vx; n.y += n.vy; n.glow += ((hot(n) ? 1 : 0) - n.glow) * .08;
    }
  }
  function draw() {
    ctx.clearRect(0, 0, W, H); ctx.lineWidth = 1.2;
    ctx.strokeStyle = pri; ctx.globalAlpha = .2; ctx.beginPath();
    edges.forEach(([a, b]) => { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }); ctx.stroke();
    sem.forEach(([a, b]) => {
      const g = Math.min(a.glow, b.glow); ctx.globalAlpha = .14 + .6 * g; ctx.strokeStyle = g > .05 ? acc : pri;
      ctx.lineWidth = 1.2 + 1.3 * g; ctx.setLineDash(g > .05 ? [] : [4, 5]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
    ctx.setLineDash([]);
    nodes.forEach(n => {
      const base = n.kind === 'a' ? .34 : .6; ctx.globalAlpha = base + (1 - base) * n.glow; ctx.fillStyle = n.glow > .05 ? acc : pri;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (1 + n.glow * .7), 0, 6.283); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  function bgFocus(ps, f) {
    hotP = new Set(f ? ps.map(p => posts.indexOf(p)) : []);
    hotT = new Set(!f ? [] : f.t ? [f.t] : ps.flatMap(p => p.topics));
    if (reduce) { nodes.forEach(n => n.glow = hot(n) ? 1 : 0); draw(); }
  }
  addEventListener('pointermove', e => { mouse = { x: e.clientX, y: e.clientY }; });
  document.addEventListener('pointerleave', () => { mouse = null; });
  addEventListener('blur', () => { mouse = null; });
  addEventListener('resize', () => { build(); if (reduce) draw(); });
  colors(); build();
  if (reduce) draw(); else { const loop = t => { step(t); draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

  // ---------- matrix + list ----------
  const grid = document.getElementById('mxgrid'), list = document.getElementById('list'), sel = document.getElementById('sel'),
    clr = document.getElementById('clr'), more = document.getElementById('more'), leg = document.getElementById('leg');
  const has = (p, t, m) => (!t || p.topics.includes(t)) && (!m || p.methods.includes(m));
  const count = (t, m) => posts.filter(p => has(p, t, m)).length;
  // Dot layouts: one equal-sized dot per post, centres in % of the cell (1 = centre, 3 = triangle, 5 = dice).
  const DOTS = {
    1: [[50, 50]], 2: [[32, 50], [68, 50]], 3: [[50, 33], [31, 65], [69, 65]], 4: [[33, 33], [67, 33], [33, 67], [67, 67]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[27, 35], [50, 35], [73, 35], [27, 65], [50, 65], [73, 65]]
  };
  const dots = n => {
    const pts = DOTS[n] || Array.from({ length: Math.min(n, 9) }, (_, i) => [27 + 23 * (i % 3), 27 + 23 * Math.floor(i / 3)]);
    return pts.map(([x, y]) => `<i style="left:${x}%;top:${y}%"></i>`).join('');
  };
  grid.style.setProperty('--ncol', METHODS.length);
  let html = '<span></span>' + METHODS.map(m => `<span class="ch" data-m="${m.id}">${esc(m.name)}</span>`).join('');
  TOPICS.forEach(t => {
    html += `<span class="rh" data-t="${t.id}">${esc(t.name)}</span>`;
    METHODS.forEach(m => {
      const n = count(t.id, m.id);
      html += `<button class="c${n > 4 ? ' many' : ''}" data-t="${t.id}" data-m="${m.id}" aria-label="${esc(t.name)} × ${esc(m.name)}: ${n} post${n === 1 ? '' : 's'}" ${n ? '' : 'disabled'}>${n ? dots(n) : ''}</button>`;
    });
  });
  grid.innerHTML = html;
  leg.innerHTML = '<span><i></i>One post</span><span>Click a cell to pin it</span>';
  more.textContent = `All ${posts.length} posts →`;
  const cells = [...grid.querySelectorAll('.c')], heads = [...grid.querySelectorAll('.ch,.rh')];
  let pinned = null;
  function render(f) {
    const ps = f ? posts.filter(p => has(p, f.t, f.m)) : posts.slice(0, LATEST);
    const label = f ? [f.t && topic(f.t).name, f.m && method(f.m).name].filter(Boolean).join(' × ') : '';
    sel.textContent = f ? `${label} (${ps.length})` : 'Latest work';
    clr.hidden = !pinned; more.hidden = !!f;
    cells.forEach(c => { const on = f && (!f.t || c.dataset.t === f.t) && (!f.m || c.dataset.m === f.m); c.classList.toggle('on', !!on && !c.disabled); c.classList.toggle('fade', !!f && !on); });
    heads.forEach(h => h.classList.toggle('on', !!f && ((h.dataset.t && h.dataset.t === f.t) || (h.dataset.m && h.dataset.m === f.m))));
    bgFocus(ps, f);
    list.classList.toggle('all', !f);
    list.innerHTML = ps.length ? ps.map(p => `<li class="${f ? 'hit' : ''}"><a href="${esc(p.href)}"><div class="m"><span>${esc(p.date)}</span><span>${esc([p.kind, p.venue].filter(Boolean).join(' · '))}</span></div><h3>${esc(p.title)}</h3><p>${esc(p.blurb)}</p></a></li>`).join('') : '<li class="empty">Nothing here yet.</li>';
  }
  const key = el => ({ t: el.dataset.t || null, m: el.dataset.m || null });
  const same = (a, b) => a && b && a.t === b.t && a.m === b.m;
  cells.filter(c => !c.disabled).forEach(el => {
    el.addEventListener('mouseenter', () => { if (!pinned) render(key(el)); });
    el.addEventListener('mouseleave', () => { if (!pinned) render(null); });
    const pick = () => { const k = key(el); pinned = same(pinned, k) ? null : k; render(pinned); };
    el.addEventListener('click', pick);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  clr.addEventListener('click', () => { pinned = null; render(null); });
  render(null);
  const s = document.getElementById('season'); if (s && window.SEASON) s.innerHTML = `${esc(window.SEASON.key[0].toUpperCase() + window.SEASON.key.slice(1))} palette: ${esc(window.SEASON.name)}, from <a href="https://colorcombinations.org/" target="_blank" rel="noopener">colorcombinations.org</a>`;
})();
