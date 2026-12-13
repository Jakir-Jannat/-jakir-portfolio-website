const app = $('#app');
const dlg = $('#dlg');

const ICONS = ['devicon-python-plain', 'devicon-r-original', 'devicon-javascript-plain', 'devicon-mysql-plain', 'devicon-postgresql-plain', 'devicon-tensorflow-original', 'devicon-pytorch-original', 'devicon-scikitlearn-plain', 'devicon-pandas-original', 'devicon-numpy-original', 'devicon-matplotlib-plain', 'devicon-opencv-plain', 'devicon-jupyter-plain', 'devicon-docker-plain', 'devicon-git-plain', 'devicon-github-original', 'devicon-linux-plain', 'devicon-cplusplus-plain', 'devicon-java-plain', 'devicon-html5-plain', 'devicon-css3-plain', 'devicon-react-original', 'devicon-nodejs-plain', 'devicon-vscode-plain', 'fa-solid fa-chart-column', 'fa-solid fa-chart-pie', 'fa-solid fa-table', 'fa-solid fa-brain', 'fa-solid fa-code', 'fa-solid fa-database', 'fa-solid fa-comments', 'fa-solid fa-users', 'fa-solid fa-microphone', 'fa-solid fa-lightbulb'];

/* Each collection is described once; the forms and lists are generated from this. */
const S = {
  posts: { label: 'Blog posts', one: 'post', title: (r) => r.title, sub: (r) => [r.published ? 'Published' : 'Draft', r.category, fmtDate(r.date)].filter(Boolean).join(', '), fields: [
    { k: 'title', l: 'Title', t: 'text', req: 1 },
    { k: 'excerpt', l: 'Short summary (shown on the blog list)', t: 'textarea', rows: 3 },
    { k: 'category', l: 'Category', t: 'text', half: 1 }, { k: 'tags', l: 'Tags, separated by commas', t: 'text', half: 1 },
    { k: 'cover', l: 'Cover image', t: 'image' },
    { k: 'content', l: 'Content', t: 'md' },
    { k: 'published', l: 'Published (visible to visitors)', t: 'check' },
  ] },
  projects: { label: 'Projects', one: 'project', title: (r) => r.title, sub: (r) => [r.status, r.year].filter(Boolean).join(', '), fields: [
    { k: 'title', l: 'Title', t: 'text', req: 1 },
    { k: 'summary', l: 'Summary', t: 'textarea', rows: 4 },
    { k: 'event', l: 'Context shown on the CV (event, course or type)', t: 'text', ph: 'MSc research project' },
    { k: 'tech', l: 'Technologies, separated by commas', t: 'text' },
    { k: 'details', l: 'CV bullet points (one per line)', t: 'textarea', rows: 6 },
    { k: 'status', l: 'Status', t: 'text', half: 1, ph: 'Completed, In progress…' }, { k: 'year', l: 'Year', t: 'text', half: 1 },
    { k: 'link', l: 'Project or demo link', t: 'text', half: 1 }, { k: 'repo', l: 'Code repository link', t: 'text', half: 1 },
    { k: 'image', l: 'Image', t: 'image' },
  ] },
  research: { label: 'Research', one: 'research item', title: (r) => r.title, sub: (r) => [{ ongoing: 'Current research', publication: 'Publication', submitted: 'Submitted' }[r.kind], r.year].filter(Boolean).join(', '), fields: [
    { k: 'kind', l: 'Type', t: 'select', opts: [['publication', 'Publication'], ['submitted', 'Submitted manuscript'], ['ongoing', 'Current research']] },
    { k: 'title', l: 'Title', t: 'textarea', rows: 2, req: 1 },
    { k: 'authors', l: 'Authors', t: 'text' },
    { k: 'venue', l: 'Journal or conference', t: 'text', half: 1 }, { k: 'year', l: 'Year', t: 'text', half: 1 },
    { k: 'link', l: 'Link (DOI or paper URL)', t: 'text' },
    { k: 'abstract', l: 'Abstract or description (optional)', t: 'textarea', rows: 4 },
  ] },
  education: { label: 'Education', one: 'degree', title: (r) => r.degree, sub: (r) => r.institution, fields: [
    { k: 'degree', l: 'Degree', t: 'text', req: 1 },
    { k: 'institution', l: 'Institution', t: 'text' },
    { k: 'period', l: 'Period', t: 'text', ph: 'Jan 2020 – Jul 2025' },
    { k: 'cgpa', l: 'CGPA (the CV adds the “CGPA:” label)', t: 'text', ph: '3.58 / 4.00' },
    { k: 'coursework', l: 'Relevant coursework (optional)', t: 'textarea', rows: 4 },
    { k: 'details', l: 'Other details (optional, one per line)', t: 'textarea', rows: 2 },
  ] },
  experience: { label: 'Experience', one: 'experience entry', title: (r) => r.role, sub: (r) => [r.kind === 'leadership' ? 'Awards & leadership' : 'Research experience', r.org, r.period].filter(Boolean).join(', '), fields: [
    { k: 'kind', l: 'Section on the CV', t: 'select', opts: [['research', 'Research experience'], ['leadership', 'Awards & leadership']] },
    { k: 'role', l: 'Role or title', t: 'text', req: 1 },
    { k: 'org', l: 'Organization', t: 'text' },
    { k: 'period', l: 'Period', t: 'text', ph: 'Jan 2023 – present' },
    { k: 'details', l: 'Details (one bullet point per line)', t: 'textarea', rows: 6 },
  ] },
  wall: { label: 'Wall (About me)', one: 'wall item', title: (r) => r.title, sub: (r) => [KINDS[r.kind] || 'Item', r.caption].filter(Boolean).join(' · ').slice(0, 90), thumb: (r) => r.image || '', fields: [
    { k: 'kind', l: 'What is it?', t: 'select', opts: [['photo', 'Photo'], ['video', 'Video'], ['project', 'Project'], ['blog', 'Blog post'], ['link', 'Link'], ['note', 'Note or quote']] },
    { k: 'title', l: 'Title (shown under the photo)', t: 'text', req: 1 },
    { k: 'caption', l: 'Caption or description', t: 'textarea', rows: 3 },
    { k: 'image', l: 'Picture (or the cover for a video, project or post)', t: 'image' },
    { k: 'video', l: 'Video file (MP4 or WebM)', t: 'image', accept: 'video/mp4,video/webm', nopreview: 1, ph: 'Upload a video, or leave empty' },
    { k: 'link', l: 'Link (a YouTube link, a project, a blog post or any page)', t: 'text', ph: 'https://… or /post?p=…' },
  ] },
  skills: { label: 'Skills', one: 'skill', title: (r) => r.name, sub: (r) => r.group, fields: [
    { k: 'name', l: 'Skill', t: 'text', req: 1 },
    { k: 'group', l: 'Group', t: 'text', ph: 'Programming, Machine learning…' },
    { k: 'icon', l: 'Icon class', t: 'icon' },
  ] },
  interests: { label: 'Research interests', one: 'interest', title: (r) => r.text, sub: () => '', fields: [{ k: 'text', l: 'Interest', t: 'text', req: 1 }] },
};
const PROFILE = [
  { k: 'name', l: 'Name', t: 'text' }, { k: 'title', l: 'Headline', t: 'text' },
  { k: 'typed', l: 'Typing animation lines on the home page, separated by |', t: 'text' },
  { k: 'bio', l: 'Short bio', t: 'textarea', rows: 5 },
  { k: 'photo', l: 'Profile photo', t: 'image' },
  { k: 'email', l: 'Email (shown on the Contact page)', t: 'text', half: 1 }, { k: 'location', l: 'Location', t: 'text', half: 1 },
  { k: 'website', l: 'Website URL (the “Website” link on your CV)', t: 'text' },
  { k: 'linkedin', l: 'LinkedIn URL', t: 'text' }, { k: 'github', l: 'GitHub URL', t: 'text' }, { k: 'orcid', l: 'ORCID URL', t: 'text' },
];
const KINDS = { photo: 'Photo', video: 'Video', project: 'Project', blog: 'Blog', link: 'Link', note: 'Note' };
const TABS = [['overview', 'Overview'], ['profile', 'Profile'], ['cv', 'CV (PDF)'], ['wall', 'Wall (About me)'], ['posts', 'Blog posts'], ['projects', 'Projects'], ['research', 'Research'], ['experience', 'Experience'], ['education', 'Education'], ['skills', 'Skills'], ['interests', 'Research interests'], ['messages', 'Messages'], ['media', 'Media library'], ['preview', 'Site preview'], ['account', 'Account']];
const PAGE_OF = { profile: '/', posts: '/-jakir-portfolio-website/blog/', projects: '/-jakir-portfolio-website/projects/', research: '/-jakir-portfolio-website/research/', experience: '/-jakir-portfolio-website/research/', education: '/', skills: '/-jakir-portfolio-website/projects/', interests: '/', wall: '/about#wall', messages: '/-jakir-portfolio-website/contact/' };
const FENCE = '```';
const TPL = {
  code: `\n${FENCE}python\n# your code\n${FENCE}\n`,
  math: '\n$$\n\\hat{y} = \\sigma(w^\\top x + b)\n$$\n',
  chart: `\n${FENCE}chart\n{\n  "type": "bar",\n  "title": "Chart title",\n  "data": {\n    "labels": ["A", "B", "C"],\n    "datasets": [{ "label": "Score", "data": [0.82, 0.91, 0.88] }]\n  }\n}\n${FENCE}\n`,
  diagram: `\n${FENCE}mermaid\nflowchart LR\n  A[Data] --> B[Model] --> C[Insight]\n${FENCE}\n`,
  table: '\n| Model | Accuracy |\n| --- | --- |\n| Baseline | 0.81 |\n| Ours | 0.91 |\n',
  embed: '\n<iframe src="https://" width="100%" height="420"></iframe>\n',
};
const isVideo = (u) => /\.(mp4|webm)$/i.test(u);
const mediaMd = (u) => (isVideo(u) ? `\n<video src="${u}" controls muted loop playsinline></video>\n` : `\n![Describe the image](${u})\n`);

let tab = 'overview';
let cvDirty = false;
let previewPath = '/';

/* ---------- helpers ---------- */
function toast(msg, ok = true) {
  const t = $('#toast') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'toast', role: 'status' }));
  t.className = 'notice ' + (ok ? 'ok' : 'err');
  t.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:50;max-width:340px;background:var(--paper)';
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3200);
}
async function uploadFile(file) {
  const fd = new FormData(); fd.append('file', file);
  return (await api('upload', { method: 'POST', body: fd })).url;
}
function pickFile(accept) {
  return new Promise((res) => {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept });
    i.onchange = () => res(i.files[0] || null); i.click();
  });
}
function openDialog(html) { dlg.innerHTML = html; dlg.showModal(); return dlg; }
async function mediaPicker() {
  const files = await api('uploads');
  return new Promise((res) => {
    openDialog(`<div class="bar"><h2>Media library</h2><button class="btn ghost sm" value="x">Close</button></div>
      ${files.length ? `<div class="gallery">${files.map((f) => `<button type="button" data-u="${esc(f.url)}">${/\.(mp4|webm)$/.test(f.url) ? `<video src="${esc(f.url)}" muted></video>` : `<img src="${esc(f.url)}" alt="">`}</button>`).join('')}</div>` : '<p class="empty">No uploads yet.</p>'}`);
    dlg.onclick = (e) => { const b = e.target.closest('[data-u]'); if (b) { dlg.close(); res(b.dataset.u); } else if (e.target.matches('button[value=x]') || e.target === dlg) { dlg.close(); res(null); } };
    dlg.onclose = () => res(null);
  });
}

/* ---------- field rendering ---------- */
function fieldHTML(f, v) {
  const id = 'f_' + f.k, val = v ?? '';
  const wrap = (inner) => `<div class="field" ${f.half ? 'data-half' : ''}><label for="${id}">${f.l}</label>${inner}</div>`;
  if (f.t === 'textarea') return wrap(`<textarea id="${id}" name="${f.k}" rows="${f.rows || 4}" ${f.req ? 'required' : ''}>${esc(val)}</textarea>`);
  if (f.t === 'select') return wrap(`<select id="${id}" name="${f.k}">${f.opts.map(([o, l]) => `<option value="${o}" ${o === val ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
  if (f.t === 'check') return `<div class="field check"><input type="checkbox" id="${id}" name="${f.k}" ${val ? 'checked' : ''}><label for="${id}" style="margin:0">${f.l}</label></div>`;
  if (f.t === 'image') return wrap(`<div class="imgfield"><input id="${id}" name="${f.k}" value="${esc(val)}" placeholder="${esc(f.ph || 'Upload an image or paste a URL')}">${f.nopreview ? '' : `<img alt="" ${val ? `src="${esc(val)}"` : 'hidden'}>`}<button type="button" class="btn ghost sm" data-up="${f.k}" data-accept="${esc(f.accept || 'image/*')}">Upload</button><button type="button" class="btn ghost sm" data-lib="${f.k}">Library</button></div>`);
  if (f.t === 'icon') return wrap(`<div class="imgfield"><input id="${id}" name="${f.k}" value="${esc(val)}" list="icons" placeholder="devicon-python-plain"><i id="iconprev" class="${esc(val)}" style="font-size:26px;color:var(--accent);width:32px;text-align:center"></i></div><datalist id="icons">${ICONS.map((i) => `<option value="${i}">`).join('')}</datalist><p class="muted small" style="margin-top:6px">Pick a suggestion or use any class from <a href="https://devicon.dev" target="_blank" rel="noopener">devicon.dev</a> or <a href="https://fontawesome.com/icons" target="_blank" rel="noopener">Font Awesome</a>.</p>`);
  if (f.t === 'md') return `<div class="field"><label for="${id}">${f.l}</label>
    <div class="tools">
      <button type="button" class="btn ghost sm" data-md="bold" title="Bold"><b>B</b></button>
      <button type="button" class="btn ghost sm" data-md="italic" title="Italic"><i>I</i></button>
      <button type="button" class="btn ghost sm" data-md="h2">Heading</button>
      <button type="button" class="btn ghost sm" data-md="link">Link</button>
      <button type="button" class="btn ghost sm" data-md="list">List</button>
      <button type="button" class="btn ghost sm" data-md="quote">Quote</button>
      <button type="button" class="btn ghost sm" data-md="table">Table</button>
      <button type="button" class="btn ghost sm" data-md="code">Code</button>
      <button type="button" class="btn ghost sm" data-md="math">Math</button>
      <button type="button" class="btn ghost sm" data-md="chart">Chart</button>
      <button type="button" class="btn ghost sm" data-md="diagram">Diagram</button>
      <button type="button" class="btn ghost sm" data-md="embed">Embed</button>
      <button type="button" class="btn sm" data-md="image">Upload image or video</button>
      <button type="button" class="btn ghost sm" data-md="lib">Library</button>
    </div>
    <div class="editor"><textarea id="${id}" name="${f.k}" spellcheck="true">${esc(val)}</textarea><div class="preview prose" id="preview"></div></div>
    <p class="muted small" style="margin-top:6px"><span id="wc"></span> · You can also paste or drag an image straight into the editor. Math: <code>$x^2$</code> or <code>$$ … $$</code>.</p></div>`;
  return wrap(`<input id="${id}" name="${f.k}" type="${f.t === 'number' ? 'number' : 'text'}" value="${esc(val)}" ${f.ph ? `placeholder="${esc(f.ph)}"` : ''} ${f.req ? 'required' : ''}>`);
}
function formHTML(fields, item) {
  let html = '', i = 0;
  while (i < fields.length) {
    if (fields[i].half && fields[i + 1]?.half) { html += `<div class="row2">${fieldHTML(fields[i], item[fields[i].k])}${fieldHTML(fields[i + 1], item[fields[i + 1].k])}</div>`; i += 2; }
    else { html += fieldHTML(fields[i], item[fields[i].k]); i++; }
  }
  return html;
}
function readForm(form, fields) {
  const out = {};
  for (const f of fields) { const el = form.elements[f.k]; if (el) out[f.k] = f.t === 'check' ? el.checked : el.value.trim(); }
  return out;
}
function insertAtCursor(ta, text) {
  const s = ta.selectionStart, e = ta.selectionEnd;
  ta.setRangeText(text, s, e, 'end'); ta.focus(); ta.dispatchEvent(new Event('input'));
}
function wrapSel(ta, before, after, ph) {
  const s0 = ta.selectionStart, e0 = ta.selectionEnd, sel = ta.value.slice(s0, e0) || ph;
  ta.setRangeText(before + sel + after, s0, e0, 'end'); ta.focus(); ta.dispatchEvent(new Event('input'));
}
function wireForm(form, draftKey) {
  const ta = form.elements.content;
  const insertUpload = async (file) => { toast('Uploading…'); insertAtCursor(ta, mediaMd(await uploadFile(file))); toast('Inserted'); };
  form.addEventListener('click', async (e) => {
    const up = e.target.closest('[data-up]'), lib = e.target.closest('[data-lib]'), md = e.target.closest('[data-md]');
    const setImg = (k, url) => { const inp = form.elements[k]; inp.value = url; const im = inp.parentElement.querySelector('img'); if (im) { im.src = url; im.hidden = !url; } inp.dispatchEvent(new Event('input', { bubbles: true })); };
    try {
      if (up) { const f = await pickFile(up.dataset.accept || 'image/*'); if (f) { setImg(up.dataset.up, await uploadFile(f)); toast('Uploaded'); } }
      if (lib) { const u = await mediaPicker(); if (u) setImg(lib.dataset.lib, u); }
      if (md) {
        const k = md.dataset.md;
        if (k === 'image') { const f = await pickFile('image/*,video/mp4,video/webm'); if (f) await insertUpload(f); }
        else if (k === 'lib') { const u = await mediaPicker(); if (u) insertAtCursor(ta, mediaMd(u)); }
        else if (k === 'bold') wrapSel(ta, '**', '**', 'bold text');
        else if (k === 'italic') wrapSel(ta, '*', '*', 'italic text');
        else if (k === 'h2') wrapSel(ta, '\n## ', '\n', 'Heading');
        else if (k === 'link') wrapSel(ta, '[', '](https://)', 'link text');
        else if (k === 'list') wrapSel(ta, '\n- ', '\n', 'item');
        else if (k === 'quote') wrapSel(ta, '\n> ', '\n', 'quote');
        else if (TPL[k]) insertAtCursor(ta, TPL[k]);
      }
    } catch (err) { toast(err.message, false); }
  });
  const icon = form.elements.icon;
  if (icon) icon.oninput = () => ($('#iconprev').className = icon.value);
  form.querySelectorAll('.imgfield input[name]').forEach((inp) => { if (inp.name !== 'icon') inp.addEventListener('input', () => { const im = inp.parentElement.querySelector('img'); if (im) { im.src = inp.value; im.hidden = !inp.value; } }); });
  if (!ta) return;
  // live preview + word count
  let t; const draw = async () => { await ensureMarkdown(); $('#preview').innerHTML = renderMarkdown(ta.value); await enhanceCode($('#preview')); };
  const count = () => { const w = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0; $('#wc').textContent = `${w} words, ${readTime(ta.value)}`; };
  // paste or drop an image straight into the editor
  const media = (files) => [...(files || [])].find((x) => /^(image|video)\//.test(x.type));
  ta.addEventListener('paste', (e) => { const f = media(e.clipboardData && e.clipboardData.files); if (f) { e.preventDefault(); insertUpload(f).catch((er) => toast(er.message, false)); } });
  ta.addEventListener('dragover', (e) => e.preventDefault());
  ta.addEventListener('drop', (e) => { const f = media(e.dataTransfer && e.dataTransfer.files); if (f) { e.preventDefault(); insertUpload(f).catch((er) => toast(er.message, false)); } });
  // autosave to this browser so a closed tab never loses writing
  let st; const stash = () => { clearTimeout(st); st = setTimeout(() => { try { localStorage.setItem(draftKey, JSON.stringify({ title: form.elements.title.value, content: ta.value, t: Date.now() })); } catch {} }, 900); };
  ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 300); count(); stash(); });
  form.elements.title.addEventListener('input', stash);
  count(); draw();
}

/* ---------- views ---------- */
const isVid = (u) => /\.(mp4|webm)(\?|#|$)/i.test(u || '');
function polaroid(w) {
  const vid = w.video || (isVid(w.link) ? w.link : ''), yt = /youtu/.test(w.link || '');
  const media = w.image ? `<img src="${esc(w.image)}" alt="">` : vid ? `<video src="${esc(vid)}#t=0.1" muted preload="metadata"></video>` : `<div class="note-face"><b>${esc(w.title || 'Your title')}</b></div>`;
  return `<span class="moment" style="--r:0deg"><span class="m-media ${w.image || vid ? '' : 'plain'}">${media}${vid || yt ? '<i class="play"></i>' : ''}<span class="kind">${KINDS[w.kind] || 'Item'}</span></span><span class="m-cap"><b>${esc(w.title || 'Untitled')}</b></span></span>`;
}
function barPreview(col) { return `<button class="btn ghost sm" data-preview="${PAGE_OF[col] || '/'}"><i class="fa-regular fa-eye"></i> Preview page</button>`; }
function goPreview(path) { previewPath = path; go('preview'); }

async function overviewView(pane) {
  const [posts, projects, research, experience, education, skills, interests, msgs, wall] = await Promise.all(
    ['posts', 'projects', 'research', 'experience', 'education', 'skills', 'interests', 'messages', 'wall'].map((c) => api(c)));
  const live = posts.filter((p) => p.published).length, drafts = posts.filter((p) => !p.published);
  const unread = msgs.filter((m) => !m.read).length;
  const stat = (n, l, t) => `<button class="stat" data-go="${t}"><b>${n}</b><span>${l}</span></button>`;
  pane.innerHTML = `<div class="bar"><h2>Overview</h2><a class="btn ghost sm" href="/" target="_blank" rel="noopener">Open live site</a></div>
    <div class="stats">${stat(live, 'Published posts', 'posts')}${stat(drafts.length, 'Drafts', 'posts')}${stat(projects.length, 'Projects', 'projects')}${stat(research.length, 'Research items', 'research')}${stat(experience.length, 'Experience', 'experience')}${stat(education.length, 'Education', 'education')}${stat(skills.length, 'Skills', 'skills')}${stat(interests.length, 'Interests', 'interests')}${stat(wall.length, 'On the wall', 'wall')}${stat(unread, 'Unread messages', 'messages')}</div>
    <div class="quick" style="margin-top:20px"><button class="btn" data-go="cv">Edit CV and PDF</button><a class="btn ghost" href="/cv.pdf?download=1">Download CV (PDF)</a></div>
    <h3 style="margin:28px 0 12px">Add something new</h3>
    <div class="quick">${Object.entries(S).map(([c, cfg]) => `<button class="btn ghost sm" data-add="${c}">+ ${cfg.one[0].toUpperCase() + cfg.one.slice(1)}</button>`).join('')}</div>
    ${drafts.length ? `<h3 style="margin:28px 0 12px">Drafts waiting</h3><ul class="rows">${drafts.slice(0, 5).map((p) => `<li><div class="t"><b>${esc(p.title)}</b><span class="muted small">${fmtDate(p.date)}</span></div><div class="acts"><button class="btn ghost sm" data-edit-post="${p.id}">Edit</button></div></li>`).join('')}</ul>` : ''}
    ${unread ? `<h3 style="margin:28px 0 12px">New messages</h3><ul class="rows">${msgs.filter((m) => !m.read).slice(0, 3).map((m) => `<li class="unread"><div class="t"><b>${esc(m.subject || '(no subject)')}</b><span class="muted small">${esc(m.name)}, ${fmtDate(m.date)}</span></div><div class="acts"><button class="btn ghost sm" data-go="messages">Open</button></div></li>`).join('')}</ul>` : ''}`;
  pane.onclick = async (e) => {
    const g = e.target.closest('[data-go]'), ad = e.target.closest('[data-add]'), ep = e.target.closest('[data-edit-post]');
    if (g) go(g.dataset.go);
    if (ad) { await go(ad.dataset.add); formView($('#pane'), ad.dataset.add); }
    if (ep) { await go('posts'); formView($('#pane'), 'posts', ep.dataset.editPost); }
  };
}

async function profileView(pane) {
  const p = await api('profile');
  pane.innerHTML = `<div class="bar"><h2>Profile</h2>${barPreview('profile')}</div><form id="f" style="max-width:640px">${formHTML(PROFILE, p)}<button class="btn" type="submit">Save changes</button></form>`;
  const f = $('#f'); wireForm(f);
  pane.querySelector('[data-preview]').onclick = (e) => goPreview(e.currentTarget.dataset.preview);
  f.onsubmit = async (e) => { e.preventDefault(); try { await api('profile', { method: 'PUT', body: readForm(f, PROFILE) }); toast('Saved'); } catch (er) { toast(er.message, false); } };
}

async function listView(pane, col) {
  const cfg = S[col], items = await api(col), isPost = col === 'posts';
  pane.innerHTML = `<div class="bar"><h2>${cfg.label} <span class="muted small">${items.length}</span></h2><div class="acts">${barPreview(col)}<button class="btn" id="add">Add ${cfg.one}</button></div></div>
    ${col === 'wall' && items.length ? `<p class="muted small" style="margin-bottom:6px">This is the strip of pictures hanging in your room and on the About page, in this order.</p><div class="wallstrip">${items.slice(0, 12).map((r, i) => `<span class="wallitem">${polaroid(r)}</span>`).join('')}</div>` : ''}
    ${items.length ? `<ul class="rows">${items.map((r, i) => `<li><div class="t" style="display:flex;gap:12px;align-items:center">${cfg.thumb && cfg.thumb(r) ? `<img class="rthumb" src="${esc(cfg.thumb(r))}" alt="">` : ''}<span style="min-width:0"><b>${esc(cfg.title(r))}</b><span class="muted small">${esc(cfg.sub(r))}</span></span></div>
      <div class="acts">
        ${isPost ? '' : `<button class="btn ghost sm" data-mv="up:${r.id}" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn ghost sm" data-mv="down:${r.id}" aria-label="Move down" ${i === items.length - 1 ? 'disabled' : ''}>↓</button>`}
        ${isPost ? `<button class="btn ghost sm" data-pv=/-jakir-portfolio-website/post/?p=${encodeURIComponent(r.slug || r.id)}">Preview</button><button class="btn ghost sm" data-dup="${r.id}">Duplicate</button>` : ''}
        <button class="btn ghost sm" data-edit="${r.id}">Edit</button><button class="btn danger sm" data-del="${r.id}">Delete</button></div></li>`).join('')}</ul>`
      : `<p class="empty">Nothing here yet. Use “Add ${cfg.one}” to create the first one.</p>`}`;
  $('#add').onclick = () => formView(pane, col);
  pane.onclick = async (e) => {
    const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]'), mv = e.target.closest('[data-mv]'),
      dup = e.target.closest('[data-dup]'), pv = e.target.closest('[data-pv]'), pg = e.target.closest('[data-preview]');
    try {
      if (pg) goPreview(pg.dataset.preview);
      if (pv) goPreview(pv.dataset.pv);
      if (ed) formView(pane, col, ed.dataset.edit);
      if (dup) { const src = await api('posts/' + dup.dataset.dup); formView(pane, 'posts', null, { ...src, id: undefined, title: src.title + ' (copy)', published: false }); }
      if (del && confirm('Delete this ' + cfg.one + '? This cannot be undone.')) { await api(`${col}/${del.dataset.del}`, { method: 'DELETE' }); toast('Deleted'); listView(pane, col); }
      if (mv) {
        const [dir, id] = mv.dataset.mv.split(':'), ids = items.map((x) => x.id), i = ids.indexOf(id), j = dir === 'up' ? i - 1 : i + 1;
        [ids[i], ids[j]] = [ids[j], ids[i]];
        await api(`${col}/order`, { method: 'PUT', body: { ids } }); listView(pane, col);
      }
    } catch (er) { toast(er.message, false); }
  };
}

async function formView(pane, col, id, preset) {
  const cfg = S[col];
  let item = preset || {};
  if (id) item = col === 'posts' ? await api('posts/' + id) : (await api(col)).find((x) => x.id === id) || {};
  else if (col === 'posts' && !preset) item = { published: true };
  const draftKey = 'draft:' + (id || 'new');
  let saved = null; try { saved = JSON.parse(localStorage.getItem(draftKey) || 'null'); } catch {}
  const hasDraft = col === 'posts' && saved && (saved.content || saved.title) && (saved.content !== (item.content || '') || saved.title !== (item.title || ''));
  pane.onclick = null;
  pane.innerHTML = `<div class="bar"><h2>${id ? 'Edit' : 'New'} ${cfg.one}</h2><div class="acts">${barPreview(col)}<button class="btn ghost sm" id="back">Back to list</button></div></div>
    ${hasDraft ? `<div class="notice" id="restore">You have unsaved writing from ${new Date(saved.t).toLocaleString()}. <button class="btn sm" type="button" id="r1">Restore it</button> <button class="btn ghost sm" type="button" id="r2">Discard</button></div>` : ''}
    ${col === 'wall' ? '<div class="field" id="wfill" style="max-width:640px"><label for="wfsel">Fill from something I already have (optional)</label><select id="wfsel"><option value="">Choose a project or blog post…</option></select></div>' : ''}
    <div class="${col === 'wall' ? 'wallform' : ''}"><form id="f" style="max-width:${col === 'posts' ? '1040' : '640'}px">${formHTML(cfg.fields, item)}<div class="acts"><button class="btn" type="submit">${id ? 'Save changes' : 'Add ' + cfg.one}</button>${col === 'posts' ? `<span class="muted small">Tick “Published” to show it to visitors.</span>` : ''}</div></form>
    ${col === 'wall' ? '<aside class="wallprev"><b class="small muted">Live preview</b><div id="wpv"></div><p class="muted small">This is how it hangs on the wall. Clicking it opens the photo, video, project or post.</p></aside>' : ''}</div>`;
  $('#back').onclick = () => listView(pane, col);
  pane.querySelector('[data-preview]').onclick = (e) => goPreview(e.currentTarget.dataset.preview);
  const f = $('#f'); wireForm(f, draftKey);
  if (col === 'wall') {
    const upd = () => { $('#wpv').innerHTML = polaroid(readForm(f, cfg.fields)); };
    f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
    Promise.all([api('projects'), api('posts')]).then(([pr, po]) => {
      const sel = $('#wfsel'); if (!sel) return;
      sel.insertAdjacentHTML('beforeend', `<optgroup label="Projects">${pr.map((p) => `<option value="p:${esc(p.id)}">${esc(p.title)}</option>`).join('')}</optgroup><optgroup label="Blog posts">${po.map((p) => `<option value="b:${esc(p.id)}">${esc(p.title)}</option>`).join('')}</optgroup>`);
      sel.onchange = () => {
        const [t, pid] = sel.value.split(':'), set = (k, v) => { f.elements[k].value = v || ''; };
        if (t === 'p') { const p = pr.find((x) => x.id === pid); if (!p) return; set('kind', 'project'); set('title', p.title); set('caption', p.summary); set('image', p.image); set('link', p.link || p.repo || '/-jakir-portfolio-website/projects/'); }
        if (t === 'b') { const p = po.find((x) => x.id === pid); if (!p) return; set('kind', 'blog'); set('title', p.title); set('caption', p.excerpt); set('image', p.cover); set('link', '/post?p=' + (p.slug || p.id)); }
        f.dispatchEvent(new Event('input', { bubbles: true }));
      };
    }).catch(() => {});
  }
  if (hasDraft) {
    $('#r1').onclick = () => { f.elements.title.value = saved.title; f.elements.content.value = saved.content; f.elements.content.dispatchEvent(new Event('input')); $('#restore').remove(); };
    $('#r2').onclick = () => { localStorage.removeItem(draftKey); $('#restore').remove(); };
  }
  f.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api(id ? `${col}/${id}` : col, { method: id ? 'PUT' : 'POST', body: readForm(f, cfg.fields) });
      try { localStorage.removeItem(draftKey); } catch {}
      toast('Saved'); listView(pane, col);
    } catch (er) { toast(er.message, false); }
  };
}

async function messagesView(pane) {
  const msgs = await api('messages');
  pane.innerHTML = `<div class="bar"><h2>Messages <span class="muted small">${msgs.length}</span></h2>${barPreview('messages')}</div>${msgs.length ? `<ul class="rows">${msgs.map((m) => `<li class="${m.read ? '' : 'unread'}"><div class="t"><b>${esc(m.subject || '(no subject)')}</b><span class="muted small">${esc(m.name)}, ${fmtDate(m.date)}</span></div><div class="acts"><button class="btn ghost sm" data-open="${m.id}">Open</button><button class="btn danger sm" data-del="${m.id}">Delete</button></div></li>`).join('')}</ul>` : '<p class="empty">No messages yet. Messages from the contact form appear here.</p>'}`;
  pane.onclick = async (e) => {
    const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]'), pg = e.target.closest('[data-preview]');
    if (pg) goPreview(pg.dataset.preview);
    if (o) {
      const m = msgs.find((x) => x.id === o.dataset.open);
      openDialog(`<div class="bar"><h2 style="font-size:1.2rem">${esc(m.subject || '(no subject)')}</h2><button class="btn ghost sm" value="x">Close</button></div>
        <p class="muted small">${esc(m.name)} &lt;${esc(m.email)}&gt;, ${new Date(m.date).toLocaleString()}</p><div class="msgbody">${esc(m.message)}</div>
        <a class="btn" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: ' + (m.subject || ''))}">Reply by email</a>`);
      dlg.onclick = (ev) => { if (ev.target.matches('button[value=x]') || ev.target === dlg) { dlg.close(); messagesView(pane); refreshBadge(); } };
      dlg.onclose = null;
      if (!m.read) { m.read = true; api('messages/' + m.id, { method: 'PUT', body: { read: true } }).then(refreshBadge); }
    }
    if (d && confirm('Delete this message?')) { await api('messages/' + d.dataset.del, { method: 'DELETE' }); messagesView(pane); refreshBadge(); }
  };
}

async function mediaView(pane) {
  const files = await api('uploads');
  pane.innerHTML = `<div class="bar"><h2>Media library <span class="muted small">${files.length}</span></h2><button class="btn" id="up">Upload file</button></div>
    ${files.length ? `<div class="gallery" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">${files.map((f) => `<div><div class="gallery" style="margin:0"><button type="button" data-copy="${esc(f.url)}" title="Copy URL">${isVideo(f.url) ? `<video src="${esc(f.url)}" muted></video>` : `<img src="${esc(f.url)}" alt="">`}</button></div><div class="small" style="display:flex;justify-content:space-between;margin-top:6px"><a href="#" data-copy="${esc(f.url)}">Copy URL</a><a href="#" data-rm="${esc(f.url)}" style="color:#b42318">Delete</a></div></div>`).join('')}</div>` : '<p class="empty">No uploads yet.</p>'}`;
  $('#up').onclick = async () => { const f = await pickFile('image/*,video/mp4,video/webm'); if (f) { try { await uploadFile(f); toast('Uploaded'); mediaView(pane); } catch (e) { toast(e.message, false); } } };
  pane.onclick = async (e) => {
    const c = e.target.closest('[data-copy]'), r = e.target.closest('[data-rm]');
    if (c) { e.preventDefault(); await navigator.clipboard.writeText(location.origin + c.dataset.copy); toast('URL copied'); }
    if (r) { e.preventDefault(); if (confirm('Delete this file? Pages that use it will show a broken image.')) { await api('uploads/' + r.dataset.rm.split('/').pop(), { method: 'DELETE' }); mediaView(pane); } }
  };
}

async function previewView(pane) {
  const posts = await api('posts');
  const pages = [['/', 'Home (3D room)'], ['/#about', '3D room: opens the wall'], ['/-jakir-portfolio-website/about/', 'About'], ['/about#wall', 'About: the wall'], ['/-jakir-portfolio-website/research/', 'Research'], ['/-jakir-portfolio-website/projects/', 'Projects'], ['/-jakir-portfolio-website/blog/', 'Blog'], ['/-jakir-portfolio-website/contact/', 'Contact'], ['/cv.pdf', 'CV (PDF)']];
  const opts = pages.map(([p, l]) => `<option value="${p}">${l}</option>`).join('') +
    (posts.length ? `<optgroup label="Blog posts">${posts.map((p) => `<option value=/-jakir-portfolio-website/post/?p=${esc(encodeURIComponent(p.slug || p.id))}">${esc(p.title)}${p.published ? '' : ' (draft)'}</option>`).join('')}</optgroup>` : '');
  pane.innerHTML = `<div class="bar"><h2>Site preview</h2><a class="btn ghost sm" id="pvopen" href="${esc(previewPath)}" target="_blank" rel="noopener">Open in new tab</a></div>
    <div class="pvbar">
      <select id="pvsel" aria-label="Page to preview">${opts}</select>
      <div class="pills" id="pvdev"><button class="pill" aria-pressed="true" data-w="100%">Desktop</button><button class="pill" aria-pressed="false" data-w="820px">Tablet</button><button class="pill" aria-pressed="false" data-w="390px">Phone</button></div>
      <button class="btn ghost sm" id="pvreload" type="button">Reload</button>
    </div>
    <div class="pvwrap"><iframe id="pv" title="Page preview"></iframe></div>
    <p class="muted small" style="margin-top:10px">This shows the live pages exactly as visitors see them, including draft posts, which only you can open. Save your changes, then press Reload.</p>`;
  const sel = $('#pvsel'), fr = $('#pv');
  const load = () => { previewPath = sel.value; fr.src = previewPath; $('#pvopen').href = previewPath; };
  sel.value = [...sel.options].some((o) => o.value === previewPath) ? previewPath : '/';
  sel.onchange = load; $('#pvreload').onclick = () => fr.contentWindow.location.reload();
  $('#pvdev').onclick = (e) => { const b = e.target.closest('.pill'); if (!b) return; $$('#pvdev .pill').forEach((x) => x.setAttribute('aria-pressed', x === b)); fr.style.width = b.dataset.w; };
  load();
}


/* ---------- CV editor: one form for every section, PDF preview beside it ---------- */
const HEADER_FIELDS = [['name', 'Name'], ['location', 'Location'], ['email', 'Email'], ['website', 'Website URL'], ['linkedin', 'LinkedIn URL'], ['orcid', 'ORCID URL'], ['github', 'GitHub URL']];
const ENTRY = [
  { k: 'role', l: 'Role or title', t: 'text' }, { k: 'period', l: 'Dates or place (shown on the right)', t: 'text', hint: 'e.g. Jan 2023 – Feb 2026' },
  { k: 'org', l: 'Organization (shown in italics)', t: 'text' }, { k: 'details', l: 'Bullet points, one per line', t: 'textarea', rows: 5 },
];
const PUB = [
  { k: 'authors', l: 'Authors', t: 'text', hint: 'Put **two asterisks** around your own name to make it bold.' }, { k: 'year', l: 'Year', t: 'text' },
  { k: 'title', l: 'Title', t: 'textarea', rows: 2 }, { k: 'venue', l: 'Journal, conference or status', t: 'text', hint: 'Put *single asterisks* around the journal name to italicise it.' }, { k: 'link', l: 'Link (DOI)', t: 'text' },
];
const CV_SECTIONS = [
  { key: 'interests', title: 'Research interests', add: 'Add interest', fields: [{ k: 'text', l: 'Interest', t: 'text' }], label: (r) => r.text },
  { key: 'education', title: 'Education', add: 'Add degree', label: (r) => r.degree, fields: [
    { k: 'degree', l: 'Degree', t: 'text' }, { k: 'period', l: 'Dates', t: 'text' }, { k: 'institution', l: 'Institution (shown in italics)', t: 'text' },
    { k: 'cgpa', l: 'CGPA', t: 'text', hint: 'The PDF prints “CGPA: …” in bold.' }, { k: 'coursework', l: 'Relevant coursework', t: 'textarea', rows: 4 }, { k: 'details', l: 'Other lines (optional)', t: 'textarea', rows: 2 }] },
  { key: 'experience', kind: 'research', title: 'Research experience', add: 'Add position', label: (r) => r.role, fields: ENTRY },
  { key: 'projects', title: 'Projects', add: 'Add project', label: (r) => r.title, fields: [
    { k: 'title', l: 'Project title', t: 'text' }, { k: 'year', l: 'Year', t: 'text' }, { k: 'event', l: 'Context (event, course or type)', t: 'text' },
    { k: 'tech', l: 'Technologies, separated by commas', t: 'text' }, { k: 'repo', l: 'GitHub link (printed as “GitHub”)', t: 'text' },
    { k: 'details', l: 'Bullet points, one per line', t: 'textarea', rows: 6 }, { k: 'summary', l: 'Short summary for the website card (not in the PDF)', t: 'textarea', rows: 2 }] },
  { key: 'research', kind: 'publication', title: 'Publications', add: 'Add publication', label: (r) => stripMd(r.title), fields: PUB },
  { key: 'research', kind: 'submitted', title: 'Manuscripts under review', add: 'Add manuscript', label: (r) => stripMd(r.title), fields: PUB },
  { key: 'experience', kind: 'leadership', title: 'Awards & leadership', add: 'Add entry', label: (r) => r.role, fields: ENTRY },
  { key: 'skillGroups', title: 'Technical & research skills', add: 'Add skill group', label: (r) => r.group, fields: [
    { k: 'group', l: 'Group label', t: 'text' }, { k: 'names', l: 'Skills, separated by commas', t: 'textarea', rows: 2, hint: 'Icons for the website are kept for skills you already have; new ones get a default icon you can change in the Skills tab.' }] },
  { key: 'references', title: 'References', add: 'Add reference', label: (r) => r.name, fields: [
    { k: 'name', l: 'Name', t: 'text' }, { k: 'role', l: 'Position and institution', t: 'text' }, { k: 'email', l: 'Email', t: 'text' }, { k: 'phone', l: 'Phone', t: 'text' }] },
];
const secId = (s) => s.key + (s.kind ? ':' + s.kind : '');
function cvField(f, val) {
  const id = 'cv_' + Math.random().toString(36).slice(2, 8);
  const input = f.t === 'textarea' ? `<textarea id="${id}" data-k="${f.k}" rows="${f.rows || 3}">${esc(val)}</textarea>` : `<input id="${id}" data-k="${f.k}" value="${esc(val)}">`;
  return `<div class="field"><label for="${id}">${f.l}</label>${input}${f.hint ? `<p class="muted small" style="margin-top:4px">${esc(f.hint)}</p>` : ''}</div>`;
}
function cvRow(sec, item = {}) {
  return `<div class="cvrow" data-id="${esc(item.id || '')}"><div class="cvrow-h"><b class="cvlabel">${esc(sec.label(item) || 'New item')}</b>
    <div class="acts"><button type="button" class="btn ghost sm" data-r="up" aria-label="Move up">↑</button><button type="button" class="btn ghost sm" data-r="down" aria-label="Move down">↓</button><button type="button" class="btn danger sm" data-r="del">Remove</button></div></div>
    ${sec.fields.map((f) => cvField(f, item[f.k])).join('')}</div>`;
}
function cvItems(d, sec) {
  if (sec.key === 'references') return d.cv.references || [];
  const list = d[sec.key] || [];
  if (sec.key === 'experience') return list.filter((x) => (x.kind || 'research') === sec.kind);
  if (sec.key === 'research') return list.filter((x) => x.kind === sec.kind);
  return list;
}
function collectCv(form) {
  const rowsOf = (id) => [...form.querySelectorAll(`[data-sec="${id}"] .cvrow`)].map((r) => {
    const o = {}; if (r.dataset.id) o.id = r.dataset.id;
    r.querySelectorAll('[data-k]').forEach((el) => { o[el.dataset.k] = el.value.trim(); });
    return o;
  });
  const profile = {}; form.querySelectorAll('[data-p]').forEach((el) => { profile[el.dataset.p] = el.value.trim(); });
  const tag = (list, kind) => list.map((r) => ({ ...r, kind }));
  return {
    profile, cv: { profile: form.querySelector('#cvprofile').value.trim(), references: rowsOf('references') },
    interests: rowsOf('interests'), education: rowsOf('education'), projects: rowsOf('projects'), skillGroups: rowsOf('skillGroups'),
    experience: [...tag(rowsOf('experience:research'), 'research'), ...tag(rowsOf('experience:leadership'), 'leadership')],
    research: [...tag(rowsOf('research:publication'), 'publication'), ...tag(rowsOf('research:submitted'), 'submitted')],
  };
}
async function cvView(pane, keepScroll) {
  const d = await api('cvdata'), y = window.scrollY;
  const sections = CV_SECTIONS.map((s) => `<fieldset class="cvsec" data-sec="${secId(s)}"><legend>${s.title}</legend>
      <div class="cvrows">${cvItems(d, s).map((it) => cvRow(s, it)).join('')}</div>
      <button type="button" class="btn ghost sm" data-add="${secId(s)}">+ ${s.add}</button></fieldset>`).join('');
  pane.innerHTML = `<div class="bar"><h2>CV (PDF)</h2><div class="acts"><span id="dirty" class="muted small" hidden>Unsaved changes</span>
      <button class="btn" id="cvsave" type="button">Save and update PDF</button><a class="btn ghost" href="/cv.pdf?download=1">Download PDF</a></div></div>
    <p class="muted small" style="margin-bottom:16px;max-width:70ch">Edit your CV here. Add or remove items, change any value, then press Save. The PDF on the right is rebuilt from this form in the same layout as your original CV, and the website pages (education, projects, research, skills) update too.</p>
    <div class="cvwrap"><form id="cvform" autocomplete="off">
      <fieldset class="cvsec"><legend>Header</legend><div class="row2">${HEADER_FIELDS.map(([k, l]) => `<div class="field"><label>${l}</label><input data-p="${k}" value="${esc(d.profile[k])}"></div>`).join('')}</div></fieldset>
      <fieldset class="cvsec"><legend>Research profile</legend><div class="field"><textarea id="cvprofile" rows="9">${esc(d.cv.profile)}</textarea></div></fieldset>
      ${sections}
      <fieldset class="cvsec"><legend>Start over</legend><p class="muted small" style="margin-bottom:10px">Replace the CV content (not your blog posts or messages) with the text from the CV you supplied. A copy of the current content is kept in <code>data/pre-restore</code>.</p>
        <button type="button" class="btn danger sm" id="cvreset">Load content from my supplied CV</button></fieldset></form>
      <aside class="cvprev"><div class="pvbar"><b>PDF preview</b><a class="btn ghost sm" href="/cv.pdf" target="_blank" rel="noopener">Open in new tab</a></div><iframe id="cvpdf" title="CV PDF preview" src="/cv.pdf?t=${Date.now()}"></iframe></aside></div>`;
  const form = $('#cvform');
  if (keepScroll) window.scrollTo(0, y);
  const mark = () => { cvDirty = true; $('#dirty').hidden = false; };
  form.addEventListener('input', (e) => {
    mark();
    const row = e.target.closest('.cvrow');
    if (row) { const first = row.querySelector('[data-k]'); row.querySelector('.cvlabel').textContent = stripMd(first.value) || 'New item'; }
  });
  form.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]'), r = e.target.closest('[data-r]');
    if (add) {
      const sec = CV_SECTIONS.find((s) => secId(s) === add.dataset.add);
      const box = form.querySelector(`[data-sec="${add.dataset.add}"] .cvrows`);
      box.insertAdjacentHTML('beforeend', cvRow(sec)); box.lastElementChild.querySelector('[data-k]').focus(); mark();
    }
    if (r) {
      const row = r.closest('.cvrow');
      if (r.dataset.r === 'del') { if (confirm('Remove this item from the CV?')) { row.remove(); mark(); } }
      if (r.dataset.r === 'up' && row.previousElementSibling) { row.parentNode.insertBefore(row, row.previousElementSibling); mark(); }
      if (r.dataset.r === 'down' && row.nextElementSibling) { row.parentNode.insertBefore(row.nextElementSibling, row); mark(); }
    }
  });
  $('#cvsave').onclick = async () => {
    const btn = $('#cvsave'); btn.disabled = true; btn.textContent = 'Saving…';
    try { await api('cvdata', { method: 'PUT', body: collectCv(form) }); cvDirty = false; toast('Saved. PDF updated.'); await cvView(pane, true); }
    catch (er) { toast(er.message, false); btn.disabled = false; btn.textContent = 'Save and update PDF'; }
  };
  $('#cvreset').onclick = async () => {
    if (!confirm('Replace your CV content with the text from the supplied CV?')) return;
    try { await api('cvdata/reset', { method: 'POST' }); cvDirty = false; toast('Loaded'); cvView(pane); } catch (er) { toast(er.message, false); }
  };
}

function accountView(pane) {
  pane.innerHTML = `<div class="bar"><h2>Account</h2></div>
    <form id="f" style="max-width:380px"><h3 style="margin-bottom:14px">Change password</h3>
      <div class="field"><label for="c">Current password</label><input id="c" type="password" autocomplete="current-password" required></div>
      <div class="field"><label for="n">New password (at least 10 characters)</label><input id="n" type="password" autocomplete="new-password" minlength="10" required></div>
      <button class="btn" type="submit">Change password</button></form>
    <div class="section" style="margin-top:36px;max-width:560px"><h3 style="margin-bottom:8px">Backup and restore</h3>
      <p class="muted small" style="margin-bottom:14px">The backup file contains all your text content (profile, posts, projects, research, messages…). Images and videos live in the <code>public/uploads</code> folder, so copy that folder too.</p>
      <div class="acts"><a class="btn" href="/api/backup" download>Download backup</a><button class="btn ghost" id="restore" type="button">Restore from backup</button></div></div>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    try { await api('password', { method: 'POST', body: { current: $('#c').value, next: $('#n').value } }); e.target.reset(); toast('Password changed'); }
    catch (er) { toast(er.message, false); }
  };
  $('#restore').onclick = async () => {
    const f = await pickFile('application/json,.json'); if (!f) return;
    if (!confirm('Replace the current content with this backup? A copy of the current content is kept in data/pre-restore.')) return;
    try { const r = await api('restore', { method: 'POST', body: JSON.parse(await f.text()) }); toast(`Restored ${r.restored} sections`); refreshBadge(); }
    catch (er) { toast(er.message || 'Not a valid backup file', false); }
  };
}

/* ---------- shell ---------- */
async function refreshBadge() {
  try {
    const n = (await api('messages')).filter((m) => !m.read).length, b = $('.side button[data-t=messages]');
    if (b) b.innerHTML = 'Messages' + (n ? `<span class="count">${n}</span>` : '');
  } catch {}
}
async function go(t) {
  if (cvDirty && tab === 'cv' && t !== 'cv' && !confirm('You have unsaved CV changes. Leave without saving?')) return;
  cvDirty = false;
  tab = t;
  $$('.side button').forEach((b) => b.setAttribute('aria-current', b.dataset.t === t));
  const pane = $('#pane'); pane.onclick = null;
  try {
    if (t === 'overview') await overviewView(pane);
    else if (t === 'profile') await profileView(pane);
    else if (S[t]) await listView(pane, t);
    else if (t === 'messages') await messagesView(pane);
    else if (t === 'media') await mediaView(pane);
    else if (t === 'preview') await previewView(pane);
    else if (t === 'cv') await cvView(pane);
    else accountView(pane);
  } catch (e) { if (e.status === 401) showLogin(); else pane.innerHTML = `<p class="notice err">${esc(e.message)}</p>`; }
}
function showShell() {
  app.innerHTML = `<header class="site-head"><div class="wrap"><span class="brand">Admin</span><nav class="nav"><a href="/" target="_blank" rel="noopener">View site</a><a href="#" id="out">Sign out</a></nav></div></header>
    <div class="wrap admin"><nav class="side" aria-label="Admin sections">${TABS.map(([k, l]) => `<button data-t="${k}">${l}</button>`).join('')}</nav><div id="pane"></div></div>`;
  $('.side').onclick = (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.t); };
  $('#out').onclick = async (e) => { e.preventDefault(); await api('logout', { method: 'POST' }); showLogin(); };
  go(tab); refreshBadge();
}
function showLogin(msg) {
  app.innerHTML = `<div class="login"><h1 style="font-size:1.9rem;margin-bottom:6px">Admin sign in</h1><p class="muted" style="margin-bottom:24px">Only the site owner can edit content.</p>
    <form id="f"><div id="m">${msg ? `<div class="notice err">${esc(msg)}</div>` : ''}</div>
      <div class="field"><label for="p">Password</label><input id="p" type="password" autocomplete="current-password" autofocus required></div>
      <button class="btn" type="submit">Sign in</button></form><p style="margin-top:24px"><a href="/">Back to the site</a></p></div>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    try { await api('login', { method: 'POST', body: { password: $('#p').value } }); showShell(); }
    catch (er) { showLogin(er.message); }
  };
}
addEventListener('beforeunload', (e) => { if (cvDirty) { e.preventDefault(); e.returnValue = ''; } });
(async () => { const me = await api('me').catch(() => ({})); me.admin ? showShell() : showLogin(); })();
