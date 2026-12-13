const page = document.body.dataset.page;

const renderers = {
  /* ---------- Home: profile, research interests, education ---------- */
  async index(p) {
    const [interests, education, wall] = await Promise.all([api('interests'), api('education'), api('wall').catch(() => [])]);
    const lines = String(p.typed || '').split('|').map((s) => s.trim()).filter(Boolean);
    const links = [
      `<a class="btn" href="/cv.pdf?download=1"><i class="fa-solid fa-file-arrow-down"></i> Download CV</a>`,
      `<a class="btn ghost" href=/-jakir-portfolio-website/-jakir-portfolio-website/research/">Research</a>`,
      `<a class="btn ghost" href=/-jakir-portfolio-website/-jakir-portfolio-website/contact/">Contact</a>`,
    ].filter(Boolean).join('');
    $('main').innerHTML = `
      <div class="wrap">
        <section class="hero">
          <div>
            <h1>${esc(p.name)}</h1>
            <p class="typed" id="typed" aria-label="${esc(lines.join(', '))}"></p>
            <p class="lede">${esc(p.bio)}</p>
            ${p.location ? `<p class="muted small" style="margin-top:14px"><i class="fa-solid fa-location-dot"></i> ${esc(p.location)}</p>` : ''}
            <div class="links">${links}</div>
          </div>
          ${p.photo ? `<img class="portrait" src="${esc(p.photo)}" alt="Portrait of ${esc(p.name)}">` : ''}
        </section>
        <section class="section">
          <h2>Research interests</h2>
          <ul class="chips">${interests.map((i) => `<li>${esc(i.text)}</li>`).join('') || '<li class="muted">None added yet</li>'}</ul>
        </section>
        <section class="section" style="padding-bottom:72px">
          <h2>Education</h2>
          <ol class="timeline">${education.map((e) => `
            <li><h3>${esc(e.degree)}</h3>
              <div>${esc(e.institution)}</div>
              <div class="when">${esc(e.period)}</div>
              ${e.cgpa ? `<div class="muted small">CGPA ${esc(e.cgpa)}</div>` : ''}
              ${e.coursework ? `<details class="more"><summary>Relevant coursework</summary><p class="small muted">${inline(e.coursework)}</p></details>` : ''}
              ${e.details ? `<div class="muted small">${inline(e.details)}</div>` : ''}
            </li>`).join('') || '<li class="muted">None added yet</li>'}</ol>
        </section>
      </div>`;
    if (wall.length) { $('main .wrap').insertAdjacentHTML('beforeend', wallSection(wall)); wireWall(wall); }
    typeLoop($('#typed'), lines);
  },

  /* ---------- Research ---------- */
  async research() {
    const [items, experience] = await Promise.all([api('research'), api('experience')]);
    const groups = [['ongoing', 'Current research'], ['publication', 'Publications'], ['submitted', 'Submitted manuscripts']];
    const cite = (r) => stripMd([r.authors, r.year && `(${r.year})`, r.title && `${String(r.title).replace(/\.$/, '')}.`, r.venue && `${r.venue}.`, r.link].filter(Boolean).join(' '));
    const html = groups.map(([k, label]) => {
      const list = items.filter((r) => r.kind === k);
      if (!list.length) return '';
      return `<section class="section"><h2>${label}</h2><ul class="entries">${list.map((r) => `
        <li class="entry">
          <h3>${esc(r.title)}${k === 'ongoing' ? '<span class="badge">In progress</span>' : ''}</h3>
          ${r.authors ? `<div class="authors">${inline(r.authors)}</div>` : ''}
          ${r.venue || r.year ? `<div class="venue">${inline([r.venue, r.year].filter(Boolean).join(', '))}</div>` : ''}
          ${r.abstract ? `<p>${esc(r.abstract)}</p>` : ''}
          <p class="cite small">${safeUrl(r.link) ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">Read the paper <i class="fa-solid fa-arrow-up-right-from-square"></i></a> &nbsp;·&nbsp; ` : ''}${r.authors ? `<a href="#" data-cite="${esc(cite(r))}">Copy citation</a>` : ''}</p>
        </li>`).join('')}</ul></section>`;
    }).join('');
    const expBlock = (title, list) => list.length ? `<section class="section"><h2>${title}</h2><ul class="entries">${list.map((x) => `
        <li class="entry"><h3>${esc(x.role)}</h3>
          <div class="venue">${esc([x.org, x.period].filter(Boolean).join(', '))}</div>
          ${x.details ? `<ul class="bullets">${String(x.details).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => `<li>${inline(l)}</li>`).join('')}</ul>` : ''}
        </li>`).join('')}</ul></section>` : '';
    const exp = expBlock('Research experience', experience.filter((x) => (x.kind || 'research') === 'research')) + expBlock('Awards and leadership', experience.filter((x) => x.kind === 'leadership'));
    $('main').innerHTML = `<div class="wrap">
      <div class="page-head"><h1>Research</h1><p class="lede">Papers, manuscripts and the work I'm doing now.</p></div>
      ${html || ''}${exp || ''}${!html && !exp ? '<p class="empty">Nothing here yet.</p>' : ''}
      <p style="padding:8px 0 72px"><a class="btn" href="/cv.pdf?download=1"><i class="fa-solid fa-file-arrow-down"></i> Download my CV (PDF)</a></p></div>`;
    $('main').onclick = async (e) => {
      const c = e.target.closest('[data-cite]'); if (!c) return;
      e.preventDefault();
      try { await navigator.clipboard.writeText(c.dataset.cite); const o = c.textContent; c.textContent = 'Copied'; setTimeout(() => (c.textContent = o), 1500); } catch {}
    };
  },

  /* ---------- Projects + skills ---------- */
  async projects() {
    const [projects, skills] = await Promise.all([api('projects'), api('skills')]);
    const groups = [...new Set(skills.map((s) => s.group || 'Other'))];
    const techOf = (p) => String(p.tech || '').split(',').map((t) => t.trim()).filter(Boolean);
    const allTech = [...new Set(projects.flatMap(techOf))];
    $('main').innerHTML = `<div class="wrap">
      <div class="page-head"><h1>Projects</h1><p class="lede">Machine learning and data science work, and the tools behind it.</p></div>
      ${allTech.length > 1 ? `<div class="toolbar"><div class="pills" id="tech"><button class="pill" aria-pressed="true" data-t="">All</button>${allTech.map((t) => `<button class="pill" aria-pressed="false" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>` : ''}
      <div class="cards" id="plist"></div>
      <section class="section" style="margin-top:56px;padding-bottom:72px">
        <h2>Skills</h2>
        ${groups.map((g) => `<div class="skill-group"><h3>${esc(g)}</h3><ul class="skills">${skills.filter((s) => (s.group || 'Other') === g).map((s) => `
          <li><i class="${esc(s.icon || 'fa-solid fa-code')}" aria-hidden="true"></i>${esc(s.name)}</li>`).join('')}</ul></div>`).join('') || '<p class="muted">None added yet.</p>'}
      </section></div>`;
    const draw = (tech) => {
      const list = projects.filter((p) => !tech || techOf(p).includes(tech));
      $('#plist').innerHTML = list.map((p) => `<div class="card">
          ${p.image ? `<img class="thumb" src="${esc(p.image)}" alt="" loading="lazy">` : ''}
          <div class="body">
            <div class="meta">${esc([p.event || p.status, p.year].filter(Boolean).join(', '))}</div>
            <h3>${safeUrl(p.link) ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</h3>
            <p>${esc(p.summary)}</p>
            ${p.details ? `<details class="more"><summary>Details</summary><ul class="bullets small">${String(p.details).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => `<li>${inline(l)}</li>`).join('')}</ul></details>` : ''}
            <div class="tags">${techOf(p).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
            ${safeUrl(p.repo) ? `<div class="small"><a href="${esc(p.repo)}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> Source code</a></div>` : ''}
          </div></div>`).join('') || '<p class="empty">Projects will appear here.</p>';
    };
    draw('');
    const t = $('#tech'); if (t) t.onclick = (e) => { const b = e.target.closest('.pill'); if (!b) return; $$('#tech .pill').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(b.dataset.t); };
  },

  /* ---------- Blog list ---------- */
  async blog() {
    const posts = await api('posts');
    const cats = [...new Set(posts.map((p) => p.category).filter(Boolean))];
    $('main').innerHTML = `<div class="wrap">
      <div class="page-head"><h1>Blog</h1><p class="lede">Notes on data science, machine learning and research. <a class="rss" href="/rss.xml">Subscribe via RSS</a></p></div>
      <div class="toolbar">
        <input id="q" type="search" placeholder="Search posts" aria-label="Search posts">
        <div class="pills" id="cats"><button class="pill" aria-pressed="true" data-c="">All</button>${cats.map((c) => `<button class="pill" aria-pressed="false" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      </div>
      <div class="cards" id="list" style="padding-bottom:72px"></div></div>`;
    let cat = '';
    const draw = () => {
      const q = $('#q').value.toLowerCase();
      const shown = posts.filter((p) => (!cat || p.category === cat) && (!q || (p.title + p.excerpt + p.tags).toLowerCase().includes(q)));
      $('#list').innerHTML = shown.map((p) => `
        <a class="card" href=/-jakir-portfolio-website/-jakir-portfolio-website/post/?p=${encodeURIComponent(p.slug || p.id)}">
          ${p.cover ? `<img class="thumb" src="${esc(p.cover)}" alt="" loading="lazy">` : ''}
          <div class="body">
            <div class="meta">${esc([fmtDate(p.date), p.category].filter(Boolean).join(', '))}</div>
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.excerpt)}</p>
            <div class="tags">${String(p.tags || '').split(',').map((t) => t.trim()).filter(Boolean).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
          </div></a>`).join('') || `<p class="empty">${posts.length ? 'No posts match your search.' : 'No posts yet.'}</p>`;
    };
    $('#q').oninput = draw;
    $('#cats').onclick = (e) => {
      const b = e.target.closest('.pill'); if (!b) return;
      cat = b.dataset.c; $$('.pill').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw();
    };
    draw();
  },

  /* ---------- Single post ---------- */
  async post() {
    const key = new URLSearchParams(location.search).get('p');
    const [post, list] = await Promise.all([api('posts/' + encodeURIComponent(key || '')), api('posts').catch(() => []), ensureMarkdown()]);
    const tags = String(post.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
    const i = list.findIndex((x) => x.id === post.id);
    const newer = i > 0 ? list[i - 1] : null, older = i >= 0 && i < list.length - 1 ? list[i + 1] : null;
    const url = encodeURIComponent(location.origin + location.pathname + '?p=' + (post.slug || post.id));
    $('main').innerHTML = `<div class="progress" id="bar"></div>
      <article class="wrap read">
      <header class="post-head">
        <p><a href=/-jakir-portfolio-website/-jakir-portfolio-website/blog/">Back to blog</a></p>
        <h1 style="margin-top:20px">${esc(post.title)}</h1>
        <div class="meta"><span>${fmtDate(post.date)}</span><span>${readTime(post.content)}</span>${post.category ? `<span>${esc(post.category)}</span>` : ''}${post.published ? '' : '<span class="badge">Draft preview</span>'}</div>
      </header>
      ${post.cover ? `<img class="post-cover" src="${esc(post.cover)}" alt="">` : ''}
      <div class="prose" id="prose" style="padding-bottom:24px"></div>
      ${tags.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;padding-bottom:24px">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
      <div class="share"><span>Share:</span>
        <button class="btn ghost sm" id="copylink" type="button"><i class="fa-solid fa-link"></i> Copy link</button>
        <a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${url}"><i class="fa-brands fa-linkedin"></i> LinkedIn</a>
        <a class="btn ghost sm" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=${url}&text=${encodeURIComponent(post.title)}"><i class="fa-brands fa-x-twitter"></i> Post</a>
      </div>
      <nav class="postnav" aria-label="More posts">${older ? `<a href=/-jakir-portfolio-website/-jakir-portfolio-website/post/?p=${encodeURIComponent(older.slug || older.id)}"><small>Older</small>${esc(older.title)}</a>` : '<span></span>'}${newer ? `<a class="next" href=/-jakir-portfolio-website/-jakir-portfolio-website/post/?p=${encodeURIComponent(newer.slug || newer.id)}"><small>Newer</small>${esc(newer.title)}</a>` : ''}</nav>
    </article>`;
    const prose = $('#prose');
    prose.innerHTML = renderMarkdown(post.content);
    await enhanceCode(prose);

    // anchors and table of contents
    const used = new Set(), heads = $$('h2, h3', prose);
    heads.forEach((h) => {
      let base = slugify(h.textContent) || 'section', id = base, n = 2;
      while (used.has(id)) id = base + '-' + n++;
      used.add(id); h.id = id;
      h.insertAdjacentHTML('beforeend', `<a class="anchor" href="#${id}" aria-label="Link to this section">#</a>`);
    });
    if (heads.length >= 3) {
      $('article').insertAdjacentHTML('afterbegin', `<aside class="toc" aria-label="On this page"><b>On this page</b>${heads.map((h) => `<a href="#${h.id}" class="${h.tagName === 'H3' ? 'l3' : ''}">${esc(h.firstChild.textContent)}</a>`).join('')}</aside>`);
      const links = new Map($$('.toc a').map((a) => [a.getAttribute('href').slice(1), a]));
      const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { links.forEach((l) => l.classList.remove('on')); links.get(x.target.id)?.classList.add('on'); } }), { rootMargin: '-80px 0px -70% 0px' });
      heads.forEach((h) => io.observe(h));
    }
    // reading progress
    const bar = $('#bar'), onScroll = () => { const d = document.documentElement; bar.style.transform = `scaleX(${Math.min(1, d.scrollTop / Math.max(1, d.scrollHeight - d.clientHeight))})`; };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    $('#copylink').onclick = async (e) => { try { await navigator.clipboard.writeText(decodeURIComponent(url)); e.currentTarget.textContent = 'Copied'; } catch {} };
  },

  /* ---------- Contact ---------- */
  async contact(p) {
    $('main').innerHTML = `<div class="wrap">
      <div class="page-head"><h1>Contact</h1><p class="lede">Questions, collaboration ideas or feedback are welcome.</p></div>
      <div class="contact-grid">
        <form id="f" novalidate>
          <div id="msg" role="status"></div>
          <div class="field"><label for="n">Name</label><input id="n" name="name" autocomplete="name" required maxlength="100"></div>
          <div class="field"><label for="e">Email</label><input id="e" name="email" type="email" autocomplete="email" required maxlength="200"></div>
          <div class="field"><label for="s">Subject</label><input id="s" name="subject" maxlength="200"></div>
          <div class="field"><label for="m">Message</label><textarea id="m" name="message" required maxlength="5000"></textarea></div>
          <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button class="btn" type="submit">Send message</button>
        </form>
        <aside><ul>
          ${p.email ? `<li><i class="fa-solid fa-envelope"></i> <a href="mailto:${esc(p.email)}">${esc(p.email)}</a></li>` : ''}
          ${p.location ? `<li><i class="fa-solid fa-location-dot"></i> ${esc(p.location)}</li>` : ''}
          ${safeUrl(p.linkedin) ? `<li><i class="fa-brands fa-linkedin"></i> <a href="${esc(p.linkedin)}" target="_blank" rel="noopener">LinkedIn</a></li>` : ''}
          ${safeUrl(p.github) ? `<li><i class="fa-brands fa-github"></i> <a href="${esc(p.github)}" target="_blank" rel="noopener">GitHub</a></li>` : ''}
          ${safeUrl(p.orcid) ? `<li><i class="fa-brands fa-orcid"></i> <a href="${esc(p.orcid)}" target="_blank" rel="noopener">ORCID</a></li>` : ''}
        </ul></aside>
      </div></div>`;
    $('#f').onsubmit = async (ev) => {
      ev.preventDefault();
      const f = ev.target, btn = $('button', f), box = $('#msg');
      btn.disabled = true; btn.textContent = 'Sending…';
      try {
        await api('contact', { method: 'POST', body: Object.fromEntries(new FormData(f)) });
        f.reset(); box.innerHTML = '<div class="notice ok">Thanks, your message was sent. I will reply by email.</div>';
      } catch (e) { box.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; }
      btn.disabled = false; btn.textContent = 'Send message';
    };
  },
};

/* ---------- the wall: photos, videos, projects, posts and notes ---------- */
const KIND = { photo: 'Photo', video: 'Video', project: 'Project', blog: 'Blog', link: 'Link', note: 'Note' };
const ytId = (u) => { const m = String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/); return m ? m[1] : ''; };
const isFile = (u) => /\.(mp4|webm)(\?|#|$)/i.test(u || '');
function wallMedia(w, big) {
  const vid = w.video || (isFile(w.link) ? w.link : '');
  if (w.image) return `<img src="${esc(w.image)}" alt="${esc(w.title)}" ${big ? '' : 'loading="lazy"'}>`;
  if (vid) return `<video src="${esc(vid)}#t=0.1" ${big ? 'controls autoplay playsinline' : 'muted preload="metadata"'}></video>`;
  return `<div class="note-face"><b>${esc(w.title)}</b></div>`;
}
function wallSection(wall) {
  return `<section class="section" style="padding-bottom:72px" id="wall"><h2>On my wall</h2>
    <p class="muted" style="margin:-8px 0 22px">Photos, videos, projects, posts and notes. Click any of them.</p>
    <div class="wall-grid">${wall.map((w, i) => `<button type="button" class="moment" data-id="${esc(w.id)}" style="--r:${[-1.2, 0.9, -0.6, 1.1, -0.9][i % 5]}deg">
      <span class="m-media ${w.image || w.video ? '' : 'plain'}">${wallMedia(w)}${w.video || isFile(w.link) || ytId(w.link) ? '<i class="play" aria-hidden="true"></i>' : ''}<span class="kind">${KIND[w.kind] || 'Item'}</span></span>
      <span class="m-cap"><b>${esc(w.title)}</b></span></button>`).join('')}</div></section>`;
}
function wireWall(wall) {
  let idx = -1, box = null;
  const close = () => { if (box) { box.remove(); box = null; document.body.style.overflow = ''; } idx = -1; };
  const show = (i) => {
    idx = (i + wall.length) % wall.length; const w = wall[idx], yt = ytId(w.link), vid = w.video || (isFile(w.link) ? w.link : '');
    let media = '';
    if (yt) media = `<div class="lb-media"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="${esc(w.title)}" allowfullscreen allow="autoplay; encrypted-media; picture-in-picture"></iframe></div>`;
    else if (vid) media = `<div class="lb-media"><video src="${esc(vid)}" controls autoplay playsinline ${w.image ? `poster="${esc(w.image)}"` : ''}></video></div>`;
    else if (w.image) media = `<div class="lb-media"><img src="${esc(w.image)}" alt="${esc(w.title)}"></div>`;
    else media = `<blockquote class="lb-note">${esc(w.title)}</blockquote>`;
    const open = safeUrl(w.link) && !yt && !isFile(w.link) ? `<a class="btn" href="${esc(w.link)}" ${/^https?:/i.test(w.link) ? 'target="_blank" rel="noopener"' : ''}>${w.kind === 'blog' ? 'Read the post' : w.kind === 'project' ? 'See the project' : 'Open'} →</a>` : '';
    if (!box) { box = document.createElement('div'); box.className = 'lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); document.body.appendChild(box); document.body.style.overflow = 'hidden'; box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-x]')) close(); if (e.target.closest('[data-n]')) show(idx + (+e.target.closest('[data-n]').dataset.n)); }); }
    box.innerHTML = `<div class="lb-card"><button class="lb-x" data-x type="button" aria-label="Close">✕</button>${media}
      <div class="lb-text"><span class="kind">${KIND[w.kind] || 'Item'}</span><h3>${esc(w.title)}</h3>${w.caption ? `<p>${esc(w.caption)}</p>` : ''}${open}</div>
      ${wall.length > 1 ? '<button class="lb-n prev" data-n="-1" type="button" aria-label="Previous">‹</button><button class="lb-n next" data-n="1" type="button" aria-label="Next">›</button>' : ''}</div>`;
  };
  $('#wall').addEventListener('click', (e) => { const m = e.target.closest('.moment'); if (m) show(wall.findIndex((w) => w.id === m.dataset.id)); });
  addEventListener('keydown', (e) => { if (!box) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1); });
  const want = new URLSearchParams(location.search).get('open'); if (want && wall.some((w) => w.id === want)) setTimeout(() => show(wall.findIndex((w) => w.id === want)), 300);
}

function typeLoop(el, lines) {
  if (!el || !lines.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = lines[0]; return; }
  let li = 0, ci = 0, del = false;
  (function tick() {
    const full = lines[li];
    el.textContent = full.slice(0, ci);
    if (!del && ci === full.length) { del = true; return setTimeout(tick, 1800); }
    if (del && ci === 0) { del = false; li = (li + 1) % lines.length; return setTimeout(tick, 350); }
    ci += del ? -1 : 1;
    setTimeout(tick, del ? 22 : 55);
  })();
}

boot(renderers[page]);
