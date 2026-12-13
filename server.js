const express = require('express');
const session = require('express-session');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const UPLOADS = path.join(ROOT, 'public', 'uploads');
const PORT = process.env.PORT || 3000;
fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });

/* ---------- tiny JSON store ---------- */
const file = (n) => path.join(DATA, n + '.json');
function read(n, fallback) {
  try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return fallback; }
}
function write(n, v) {
  const tmp = file(n) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(v, null, 2));
  fs.renameSync(tmp, file(n));
}
const uid = () => crypto.randomBytes(4).toString('hex');
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'post';

/* ---------- first-run seed ---------- */
const seed = require('./seed');
for (const [name, value] of Object.entries(seed)) {
  if (!fs.existsSync(file(name))) write(name, value);
}

/* ---------- admin credentials & session secret ---------- */
if (!fs.existsSync(file('admin'))) {
  const pw = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
  write('admin', { hash: bcrypt.hashSync(pw, 12) });
  console.log('\n  First run: admin password is  ' + pw);
  console.log('  Sign in at /admin and change it under Account.\n');
}
let secret;
try { secret = fs.readFileSync(file('secret'), 'utf8'); } catch {
  secret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(file('secret'), secret, { mode: 0o600 });
}

/* ---------- collections ---------- */
const SCHEMA = {
  interests: ['text'],
  education: ['degree', 'institution', 'period', 'cgpa', 'coursework', 'details'],
  experience: ['kind', 'role', 'org', 'period', 'details'],
  skills: ['group', 'name', 'icon'],
  research: ['kind', 'title', 'authors', 'venue', 'year', 'link', 'abstract'],
  projects: ['title', 'summary', 'event', 'details', 'tech', 'link', 'repo', 'image', 'status', 'year'],
  posts: ['title', 'excerpt', 'category', 'tags', 'cover', 'content', 'published'],
  wall: ['kind', 'title', 'caption', 'image', 'video', 'link'],
};
const PROFILE_FIELDS = ['name', 'title', 'typed', 'bio', 'location', 'email', 'photo', 'website', 'linkedin', 'github', 'orcid', 'cv'];

const pick = (obj, keys) => {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = typeof obj[k] === 'string' ? obj[k].slice(0, 200000) : obj[k];
  return out;
};

/* ---------- app ---------- */
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});
const smallJson = express.json({ limit: '2mb' });
app.use((req, res, next) => (req.path === '/api/restore' ? next() : smallJson(req, res, next)));
app.use(session({
  name: 'sid', secret, resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: 'auto', maxAge: 1000 * 60 * 60 * 8 },
}));

const needAdmin = (req, res, next) => (req.session.admin ? next() : res.status(401).json({ error: 'Sign in required' }));
const jsonOnly = (req, res, next) => (req.is('json') ? next() : res.status(415).json({ error: 'JSON required' }));

/* simple in-memory rate limiter */
const hits = new Map();
const limit = (key, max, windowMs) => (req, res, next) => {
  const k = key + ':' + req.ip, now = Date.now();
  const h = hits.get(k);
  if (!h || h.reset < now) { hits.set(k, { n: 1, reset: now + windowMs }); return next(); }
  if (++h.n > max) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  next();
};

/* ---------- auth ---------- */
app.post('/api/login', jsonOnly, limit('login', 8, 15 * 60 * 1000), (req, res) => {
  const { password } = req.body || {};
  const ok = typeof password === 'string' && bcrypt.compareSync(password, read('admin').hash);
  if (!ok) return res.status(401).json({ error: 'Wrong password' });
  req.session.regenerate(() => { req.session.admin = true; res.json({ ok: true }); });
});
app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/me', (req, res) => res.json({ admin: !!req.session.admin }));
app.post('/api/password', needAdmin, jsonOnly, (req, res) => {
  const { current, next } = req.body || {};
  if (!bcrypt.compareSync(String(current || ''), read('admin').hash)) return res.status(400).json({ error: 'Current password is wrong' });
  if (typeof next !== 'string' || next.length < 10) return res.status(400).json({ error: 'Use at least 10 characters' });
  write('admin', { hash: bcrypt.hashSync(next, 12) });
  res.json({ ok: true });
});

/* ---------- profile ---------- */
app.get('/api/profile', (req, res) => res.json(read('profile', {})));
app.put('/api/profile', needAdmin, jsonOnly, (req, res) => {
  write('profile', { ...read('profile', {}), ...pick(req.body, PROFILE_FIELDS) });
  res.json(read('profile'));
});

/* ---------- uploads ---------- */
const ALLOWED = { '.png': 1, '.jpg': 1, '.jpeg': 1, '.gif': 1, '.webp': 1, '.mp4': 1, '.webm': 1 };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS,
    filename: (req, f, cb) => cb(null, Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex') + path.extname(f.originalname).toLowerCase()),
  }),
  limits: { fileSize: 40 * 1024 * 1024 },
  fileFilter: (req, f, cb) => cb(null, !!ALLOWED[path.extname(f.originalname).toLowerCase()] && /^(image|video)\//.test(f.mimetype)),
});
app.post('/api/upload', needAdmin, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'Use a PNG, JPG, GIF, WebP, MP4 or WebM file under 40 MB' });
    res.json({ url: '/uploads/' + req.file.filename });
  });
});
app.get('/api/uploads', needAdmin, (req, res) => {
  const files = fs.readdirSync(UPLOADS).filter((f) => ALLOWED[path.extname(f).toLowerCase()])
    .map((f) => ({ url: '/uploads/' + f, t: fs.statSync(path.join(UPLOADS, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  res.json(files);
});
app.delete('/api/uploads/:name', needAdmin, (req, res) => {
  const name = path.basename(req.params.name);
  if (ALLOWED[path.extname(name).toLowerCase()]) fs.rmSync(path.join(UPLOADS, name), { force: true });
  res.json({ ok: true });
});

/* ---------- optional email alerts (set SMTP_HOST to enable) ---------- */
let mailer = null;
function getMailer() {
  if (mailer !== null) return mailer;
  mailer = false;
  if (process.env.SMTP_HOST) {
    try {
      const port = +process.env.SMTP_PORT || 587;
      mailer = require('nodemailer').createTransport({
        host: process.env.SMTP_HOST, port, secure: port === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      });
    } catch (e) { console.log('  Email disabled:', e.message); }
  }
  return mailer;
}
function notifyByEmail(m) {
  const mt = getMailer(), to = process.env.MAIL_TO || read('profile', {}).email;
  if (!mt || !to) return;
  mt.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER, to, replyTo: m.email,
    subject: '[Portfolio] ' + (m.subject || 'New message').replace(/[\r\n]+/g, ' '),
    text: `From: ${m.name} <${m.email}>\n\n${m.message}`,
  }).catch((e) => console.log('  Email failed:', e.message));
}

/* ---------- contact & messages ---------- */
app.post('/api/contact', jsonOnly, limit('contact', 5, 60 * 60 * 1000), (req, res) => {
  const { name, email, subject, message, website } = req.body || {};
  if (website) return res.json({ ok: true }); // honeypot
  const s = (v, n) => String(v || '').trim().slice(0, n);
  const m = { id: uid(), name: s(name, 100), email: s(email, 200), subject: s(subject, 200), message: s(message, 5000), date: new Date().toISOString(), read: false };
  if (!m.name || !/^\S+@\S+\.\S+$/.test(m.email) || m.message.length < 5) return res.status(400).json({ error: 'Please enter your name, a valid email and a message.' });
  const all = read('messages', []);
  all.unshift(m);
  write('messages', all.slice(0, 500));
  notifyByEmail(m);
  res.json({ ok: true });
});
app.get('/api/messages', needAdmin, (req, res) => res.json(read('messages', [])));
app.put('/api/messages/:id', needAdmin, jsonOnly, (req, res) => {
  const all = read('messages', []);
  const m = all.find((x) => x.id === req.params.id);
  if (m) { m.read = !!req.body.read; write('messages', all); }
  res.json({ ok: true });
});
app.delete('/api/messages/:id', needAdmin, (req, res) => {
  write('messages', read('messages', []).filter((x) => x.id !== req.params.id));
  res.json({ ok: true });
});

/* ---------- collections CRUD ---------- */
app.param('col', (req, res, next, col) => (SCHEMA[col] ? next() : next('route')));

app.get('/api/:col', (req, res) => {
  let items = read(req.params.col, []);
  if (req.params.col === 'posts') {
    if (!req.session.admin) items = items.filter((p) => p.published);
    if (!req.query.full) items = items.map(({ content, ...rest }) => rest); // lists stay light
    items = items.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }
  res.json(items);
});
app.get('/api/posts/:key', (req, res) => {
  const p = read('posts', []).find((x) => x.id === req.params.key || x.slug === req.params.key);
  if (!p || (!p.published && !req.session.admin)) return res.status(404).json({ error: 'Post not found' });
  res.json(p);
});
app.post('/api/:col', needAdmin, jsonOnly, (req, res) => {
  const col = req.params.col, items = read(col, []);
  const item = { id: uid(), ...pick(req.body, SCHEMA[col]) };
  if (col === 'posts') {
    item.slug = slugify(item.title) + '-' + item.id;
    item.date = new Date().toISOString();
    item.published = !!item.published;
  }
  if (col === 'projects' || col === 'research') items.unshift(item); else items.push(item);
  write(col, items);
  res.json(item);
});
app.put('/api/:col/order', needAdmin, jsonOnly, (req, res) => {
  const col = req.params.col;
  if (col === 'posts') return res.status(400).json({ error: 'Posts are ordered by date' });
  const items = read(col, []), ids = Array.isArray(req.body.ids) ? req.body.ids.map(String) : [];
  const byId = new Map(items.map((i) => [i.id, i]));
  const sorted = ids.map((id) => byId.get(id)).filter(Boolean);
  write(col, [...sorted, ...items.filter((i) => !ids.includes(i.id))]);
  res.json({ ok: true });
});
app.put('/api/:col/:id', needAdmin, jsonOnly, (req, res) => {
  const col = req.params.col, items = read(col, []);
  const i = items.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Not found' });
  items[i] = { ...items[i], ...pick(req.body, SCHEMA[col]) };
  if (col === 'posts') items[i].updated = new Date().toISOString();
  write(col, items);
  res.json(items[i]);
});
app.delete('/api/:col/:id', needAdmin, (req, res) => {
  write(req.params.col, read(req.params.col, []).filter((x) => x.id !== req.params.id));
  res.json({ ok: true });
});

const origin = (req) => `${req.protocol}://${req.get('host')}`;
/* ---------- CV: editable form data + generated PDF ---------- */
const renderCv = require('./cvpdf');
const SKILL_ICONS = { python: 'devicon-python-plain', r: 'devicon-r-original', javascript: 'devicon-javascript-plain', sql: 'devicon-mysql-plain', tensorflow: 'devicon-tensorflow-original', pytorch: 'devicon-pytorch-original', 'scikit-learn': 'devicon-scikitlearn-plain', pandas: 'devicon-pandas-original', numpy: 'devicon-numpy-original', matplotlib: 'devicon-matplotlib-plain', docker: 'devicon-docker-plain', git: 'devicon-git-plain' };
const guessIcon = (name) => SKILL_ICONS[String(name).toLowerCase()] || 'fa-solid fa-code';
const listOf = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const cleanId = (id) => (typeof id === 'string' && /^[\w-]{1,40}$/.test(id) ? id : uid());
function cleanCv(c) {
  return { profile: String(c.profile || '').slice(0, 20000), references: listOf(c.references).map((r) => ({ id: cleanId(r.id), ...pick(r, ['name', 'role', 'email', 'phone']) })) };
}
function cvData() {
  return {
    profile: read('profile', {}), cv: read('cv', { profile: '', references: [] }),
    interests: read('interests', []), education: read('education', []), experience: read('experience', []),
    projects: read('projects', []), research: read('research', []), skills: read('skills', []),
  };
}
const skillGroups = (skills) => [...new Set(skills.map((s) => s.group || 'Other'))].map((g) => ({ group: g, names: skills.filter((s) => (s.group || 'Other') === g).map((s) => s.name).join(', ') }));

app.get('/api/cvdata', needAdmin, (req, res) => {
  const d = cvData();
  res.json({ profile: pick(d.profile, PROFILE_FIELDS), cv: d.cv, interests: d.interests, education: d.education, experience: d.experience, projects: d.projects, research: d.research.filter((r) => r.kind === 'publication' || r.kind === 'submitted'), skillGroups: skillGroups(d.skills) });
});
app.put('/api/cvdata', needAdmin, jsonOnly, (req, res) => {
  const b = req.body || {};
  const rows = (col, v) => listOf(v).map((r) => ({ id: cleanId(r.id), ...pick(r, SCHEMA[col]) }));
  if (b.profile && typeof b.profile === 'object') write('profile', { ...read('profile', {}), ...pick(b.profile, PROFILE_FIELDS) });
  if (b.cv && typeof b.cv === 'object') write('cv', cleanCv(b.cv));
  for (const col of ['interests', 'education', 'projects']) if (Array.isArray(b[col])) write(col, rows(col, b[col]));
  if (Array.isArray(b.experience)) write('experience', rows('experience', b.experience).map((r) => ({ ...r, kind: r.kind === 'leadership' ? 'leadership' : 'research' })));
  if (Array.isArray(b.research)) {
    const others = read('research', []).filter((r) => r.kind !== 'publication' && r.kind !== 'submitted');
    write('research', [...rows('research', b.research).map((r) => ({ ...r, kind: r.kind === 'submitted' ? 'submitted' : 'publication' })), ...others]);
  }
  if (Array.isArray(b.skillGroups)) {
    const old = read('skills', []), byName = new Map(old.map((s) => [s.name.toLowerCase(), s]));
    const out = [];
    for (const g of listOf(b.skillGroups)) {
      const group = String(g.group || '').trim().slice(0, 100);
      String(g.names || '').split(',').map((x) => x.trim()).filter(Boolean).forEach((name) => {
        const prev = byName.get(name.toLowerCase());
        out.push({ id: prev ? prev.id : uid(), group, name: name.slice(0, 100), icon: prev && prev.icon ? prev.icon : guessIcon(name) });
      });
    }
    write('skills', out);
  }
  res.json({ ok: true });
});
app.post('/api/cvdata/reset', needAdmin, (req, res) => {
  const keep = path.join(DATA, 'pre-restore');
  fs.mkdirSync(keep, { recursive: true });
  for (const k of ['profile', 'cv', 'interests', 'education', 'experience', 'projects', 'research', 'skills']) if (fs.existsSync(file(k))) fs.copyFileSync(file(k), path.join(keep, k + '.json'));
  const sd = require('./seed-cv');
  write('profile', { ...read('profile', {}), ...pick(sd.profile, PROFILE_FIELDS), cv: '' });
  write('cv', sd.cv);
  for (const col of ['interests', 'education', 'experience', 'projects', 'research', 'skills']) write(col, sd[col]);
  res.json({ ok: true });
});

function cvBuffer(origin) {
  return new Promise((resolve, reject) => {
    const chunks = [], sink = new (require('stream').PassThrough)();
    sink.on('data', (c) => chunks.push(c)); sink.on('end', () => resolve(Buffer.concat(chunks))); sink.on('error', reject);
    try { renderCv(cvData(), sink, { origin }); } catch (e) { reject(e); }
  });
}
app.get('/cv.pdf', limit('cv', 120, 60 * 1000), async (req, res) => {
  try {
    const buf = await cvBuffer(origin(req));
    const name = String(read('profile', {}).name || 'CV').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') + '_CV.pdf';
    res.set({ 'Content-Type': 'application/pdf', 'Content-Length': buf.length, 'Cache-Control': 'no-store', 'Content-Disposition': `${req.query.download ? 'attachment' : 'inline'}; filename="${name}"` });
    res.end(buf);
  } catch (e) { console.log('  CV PDF failed:', e.message); res.status(500).type('text').send('Could not build the CV PDF.'); }
});

/* ---------- backup & restore ---------- */
const BACKUP_KEYS = ['profile', 'cv', ...Object.keys(SCHEMA), 'messages'];
app.get('/api/backup', needAdmin, (req, res) => {
  const data = {};
  for (const k of BACKUP_KEYS) data[k] = read(k, k === 'profile' || k === 'cv' ? {} : []);
  res.setHeader('Content-Disposition', `attachment; filename="portfolio-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json({ app: 'jakir-portfolio', version: 1, exported: new Date().toISOString(), data });
});
app.post('/api/restore', needAdmin, express.json({ limit: '25mb' }), jsonOnly, (req, res) => {
  const d = req.body && req.body.data;
  if (!d || typeof d !== 'object' || req.body.app !== 'jakir-portfolio') return res.status(400).json({ error: 'This is not a backup file from this site' });
  const keep = path.join(DATA, 'pre-restore');
  fs.mkdirSync(keep, { recursive: true });
  for (const k of BACKUP_KEYS) if (fs.existsSync(file(k))) fs.copyFileSync(file(k), path.join(keep, k + '.json'));
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  let n = 0;
  if (d.profile && typeof d.profile === 'object') { write('profile', pick(d.profile, PROFILE_FIELDS)); n++; }
  if (d.cv && typeof d.cv === 'object') { write('cv', cleanCv(d.cv)); n++; }
  for (const col of Object.keys(SCHEMA)) {
    if (d[col] === undefined) continue;
    write(col, list(d[col]).map((i) => ({ id: String(i.id || uid()), ...pick(i, [...SCHEMA[col], 'slug', 'date', 'updated']) }))); n++;
  }
  if (d.messages !== undefined) { write('messages', list(d.messages).map((m) => pick(m, ['id', 'name', 'email', 'subject', 'message', 'date', 'read']))); n++; }
  res.json({ ok: true, restored: n });
});

/* ---------- pages, SEO, feeds ---------- */
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const plain = (md) => String(md || '').replace(/```[\s\S]*?```/g, ' ').replace(/\$\$[\s\S]*?\$\$/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/<[^>]+>/g, ' ').replace(/[#>*_`\[\]()]/g, '').replace(/\s+/g, ' ').trim();

function metaFor(req, page) {
  const profile = read('profile', {}), base = origin(req);
  const names = { desk: '', index: 'About', research: 'Research', projects: 'Projects', blog: 'Blog', contact: 'Contact', post: 'Blog' };
  let title = names[page] ? `${names[page]} · ${profile.name || 'Portfolio'}` : (profile.name || 'Portfolio');
  let desc = String(profile.bio || '').slice(0, 200), image = profile.photo, type = 'website', url = base + req.path;
  if (page === 'post') {
    const key = req.query.p, p = read('posts', []).find((x) => (x.id === key || x.slug === key) && x.published);
    if (p) {
      title = `${p.title} · ${profile.name || ''}`.replace(/ · $/, '');
      desc = (p.excerpt || plain(p.content)).slice(0, 200); image = p.cover || image; type = 'article';
      url = `${base}/post?p=${encodeURIComponent(p.slug || p.id)}`;
    }
  }
  const abs = (u) => (u && u.startsWith('/') ? base + u : u);
  return [
    `<title>${esc(title)}</title>`, `<meta name="description" content="${esc(desc)}">`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`, `<link rel="canonical" href="${esc(url)}">`,
    `<link rel="alternate" type="application/rss+xml" title="Blog feed" href="/rss.xml">`,
    `<meta property="og:type" content="${type}">`, `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`, `<meta property="og:url" content="${esc(url)}">`,
    image ? `<meta property="og:image" content="${esc(abs(image))}">` : '', `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
  ].filter(Boolean).join('\n');
}
const PAGES = { '/': 'desk', '/about': 'index', '/research': 'research', '/projects': 'projects', '/blog': 'blog', '/contact': 'contact', '/post': 'post' };
for (const [route, page] of Object.entries(PAGES)) {
  app.get(route, (req, res) => {
    const html = fs.readFileSync(path.join(ROOT, 'public', page + '.html'), 'utf8').replace('<!--META-->', metaFor(req, page));
    res.type('html').send(html);
  });
}
app.get('/admin', (req, res) => { res.setHeader('X-Robots-Tag', 'noindex'); res.sendFile(path.join(ROOT, 'public', 'admin.html')); });

app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin(req)}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => {
  const b = origin(req), posts = read('posts', []).filter((p) => p.published);
  const urls = Object.keys(PAGES).filter((r) => r !== '/post').map((r) => `<url><loc>${b}${r}</loc></url>`)
    .concat(posts.map((p) => `<url><loc>${esc(`${b}/post?p=${encodeURIComponent(p.slug || p.id)}`)}</loc><lastmod>${(p.updated || p.date || '').slice(0, 10)}</lastmod></url>`));
  res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
});
app.get('/rss.xml', (req, res) => {
  const b = origin(req), profile = read('profile', {});
  const posts = read('posts', []).filter((p) => p.published).sort((a, c) => (c.date || '').localeCompare(a.date || '')).slice(0, 30);
  const items = posts.map((p) => `<item><title>${esc(p.title)}</title><link>${esc(`${b}/post?p=${encodeURIComponent(p.slug || p.id)}`)}</link><guid isPermaLink="false">${esc(p.id)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.excerpt || plain(p.content).slice(0, 280))}</description></item>`).join('');
  res.type('application/rss+xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(profile.name || 'Blog')}</title><link>${b}/blog</link><description>${esc(profile.bio || '')}</description>${items}</channel></rss>`);
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use('/uploads', express.static(UPLOADS, { maxAge: '30d' }));
app.use(express.static(path.join(ROOT, 'public'), { index: false, extensions: [] }));
app.use((req, res) => res.status(404).sendFile(path.join(ROOT, 'public', '404.html')));

app.listen(PORT, () => console.log(`  Portfolio running at http://localhost:${PORT}`));
