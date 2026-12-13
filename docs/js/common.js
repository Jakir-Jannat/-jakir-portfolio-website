
/* Shared helpers for every page */
const BASE = '/-jakir-portfolio-website';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const safeUrl = (u) => (/^(https?:|mailto:|\/)/i.test(u || '') ? u : '');

async function api(path, opts = {}) {
  if (opts.method && opts.method !== 'GET') {
    throw new Error('This action requires the original server.');
  }

  const clean = String(path).split('?')[0].replace(/^\/+|\/+$/g, '');
  const file = clean.startsWith('posts/') ? 'posts' : clean;

  const response = await fetch(`${BASE}/data/${file}.json`);

  if (!response.ok) {
    throw new Error('Could not load portfolio data: ' + clean);
  }

  const data = await response.json();

  if (clean.startsWith('posts/')) {
    const key = decodeURIComponent(clean.slice(6));
    const post = data.find(p => p.id === key || p.slug === key);
    if (!post || !post.published) throw new Error('Post not found');
    return post;
  }

  return data;
}

function loadCSS(href) {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = href;
  document.head.appendChild(l);
}

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = res;
    s.onerror = rej;
    document.head.appendChild(s);
  });
}

const LIBS = {
  fonts: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400&family=IBM+Plex+Sans:wght@400;500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap',
  fa: 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  devicon: 'https://cdn.jsdelivr.net/npm/devicon@2.16.0/devicon.min.css',
  katexCss: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css',
  katex: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js',
  marked: 'https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js',
  hljs: 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js',
  chart: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js',
  mermaid: 'https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js',
};

/* Theme */
try {
  const t = localStorage.getItem('theme');
  if (t) document.documentElement.dataset.theme = t;
} catch {}

const isDark = () => (
  document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches
);

const cssVar = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const slugify = (t) => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/g, '-').replace(/^-+|-+$/g, '');

loadCSS(LIBS.fonts);
loadCSS(LIBS.fa);
loadCSS(LIBS.devicon);

/* Markdown */
let mdReady;

function ensureMarkdown() {
  if (!mdReady) {
    loadCSS(LIBS.katexCss);
    mdReady = Promise.all([
      loadScript(LIBS.marked),
      loadScript(LIBS.katex),
      loadScript(LIBS.hljs)
    ]);
  }
  return mdReady;
}

function renderMarkdown(src) {
  const stash = [];
  const keep = (v) => `@@S${stash.push(v) - 1}@@`;

  let t = String(src || '')
    .replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => keep({ code: m }))
    .replace(/\$\$([\s\S]+?)\$\$/g, (m, x) => keep({ x, d: true }))
    .replace(/(?<![\\$\w])\$(?!\s)([^\n$]+?)(?<!\s)\$(?![\d\w])/g,
      (m, x) => keep({ x, d: false }));

  t = t.replace(/@@S(\d+)@@/g, (m, i) =>
    (stash[i].code ? stash[i].code : m));

  let html = marked.parse(t, { gfm: true });

  html = html.replace(/@@S(\d+)@@/g, (m, i) => {
    const s = stash[i];
    if (s.code) return s.code;

    try {
      return katex.renderToString(s.x, {
        displayMode: s.d,
        throwOnError: false
      });
    } catch {
      return esc(s.x);
    }
  });

  return html;
}

async function enhanceDiagrams(root) {
  const charts = $$('code.language-chart', root);
  const maps = $$('code.language-mermaid', root);

  if (charts.length) {
    await loadScript(LIBS.chart);

    const pal = [
      cssVar('--accent'),
      cssVar('--ink'),
      cssVar('--muted'),
      '#8b9bb4',
      '#a3c9bd'
    ];

    Chart.defaults.color = cssVar('--muted');
    Chart.defaults.borderColor = cssVar('--line');
    Chart.defaults.font.family = cssVar('--sans');

    charts.forEach((code) => {
      const pre = code.closest('pre');
      let cfg;

      try {
        cfg = JSON.parse(code.textContent);
      } catch (e) {
        pre.insertAdjacentHTML(
          'beforebegin',
          `<p class="notice err">Chart JSON problem: ${esc(e.message)}</p>`
        );
        return;
      }

      const circular = ['pie', 'doughnut', 'polarArea'].includes(cfg.type);

      ((cfg.data && cfg.data.datasets) || []).forEach((d, i) => {
        const c = pal[i % pal.length];

        if (!d.backgroundColor) {
          d.backgroundColor = circular
            ? (cfg.data.labels || []).map((_, j) => pal[j % pal.length])
            : (cfg.type === 'line' || cfg.type === 'radar' ? c + '33' : c + 'cc');
        }

        if (!d.borderColor && !circular) d.borderColor = c;
      });

      cfg.options = {
        responsive: true,
        aspectRatio: 2,
        ...(cfg.options || {})
      };

      const fig = document.createElement('figure');
      fig.className = 'chart-wrap';

      const cv = document.createElement('canvas');
      fig.appendChild(cv);

      if (cfg.title) {
        fig.insertAdjacentHTML('beforeend', `<figcaption>${esc(cfg.title)}</figcaption>`);
      }

      pre.replaceWith(fig);

      const draw = () => new Chart(cv, cfg);

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((en) => {
          if (en[0].isIntersecting) {
            io.disconnect();
            draw();
          }
        }, { threshold: 0.25 });

        io.observe(fig);
      } else {
        draw();
      }
    });
  }

  if (maps.length) {
    await loadScript(LIBS.mermaid);

    mermaid.initialize({
      startOnLoad: false,
      theme: isDark() ? 'dark' : 'neutral',
      securityLevel: 'strict'
    });

    maps.forEach((code) => {
      const d = document.createElement('pre');
      d.className = 'mermaid';
      d.textContent = code.textContent;
      code.closest('pre').replaceWith(d);
    });

    try {
      await mermaid.run({ nodes: $$('pre.mermaid', root) });
    } catch (e) {
      $$('pre.mermaid', root).forEach((n) => {
        if (!n.querySelector('svg')) {
          n.innerHTML = `<span class="muted">Diagram syntax problem: ${esc(e.message || e)}</span>`;
        }
      });
    }
  }
}

async function enhanceCode(root) {
  try {
    await enhanceDiagrams(root);
  } catch (e) {
    console.warn('Diagram libraries failed to load', e);
  }

  $$('pre', root).forEach((pre) => {
    if (pre.classList.contains('mermaid')) return;

    const code = $('code', pre);
    if (code && window.hljs) hljs.highlightElement(code);
    if ($('.copy', pre)) return;

    const b = document.createElement('button');
    b.className = 'copy';
    b.type = 'button';
    b.textContent = 'Copy';

    b.onclick = async () => {
      await navigator.clipboard.writeText(code ? code.innerText : pre.innerText);
      b.textContent = 'Copied';
      setTimeout(() => (b.textContent = 'Copy'), 1500);
    };

    pre.appendChild(b);
  });
}

if (!$('link[data-hl]')) {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.dataset.hl = 1;
  l.href = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css';
  document.head.appendChild(l);
}

/* Header and footer */
const PAGES = [
  ['index', 'About', `${BASE}/about/`],
  ['research', 'Research', `${BASE}/research/`],
  ['projects', 'Projects', `${BASE}/projects/`],
  ['blog', 'Blog', `${BASE}/blog/`],
  ['contact', 'Contact', `${BASE}/contact/`]
];

function renderChrome(profile) {
  const cur = document.body.dataset.page;

  if (EMBED) {
    const m = $('main');
    if (m) m.id = 'main';
    return;
  }

  document.body.insertAdjacentHTML('afterbegin', `
    <a class="skip" href="#main">Skip to content</a>
    <header class="site-head">
      <div class="wrap">
        <a class="brand" href="${BASE}/">${esc(profile.name || 'Portfolio')}</a>
        <nav class="nav" aria-label="Main">
          ${PAGES.map(([k, l, h]) =>
            `<a href="${h}" ${k === cur || (k === 'blog' && cur === 'post') ? 'aria-current="page"' : ''}>${l}</a>`
          ).join('')}
          <button class="theme" type="button" aria-label="Switch light or dark theme">
            <i class="fa-solid ${isDark() ? 'fa-sun' : 'fa-moon'}"></i>
          </button>
        </nav>
      </div>
    </header>
  `);

  const main = $('main');
  if (main) main.id = 'main';

  $('.theme').onclick = (e) => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;

    try {
      localStorage.setItem('theme', next);
    } catch {}

    e.currentTarget.innerHTML =
      `<i class="fa-solid ${next === 'dark' ? 'fa-sun' : 'fa-moon'}"></i>`;
  };

  const soc = [
    ['linkedin', 'fa-brands fa-linkedin', 'LinkedIn'],
    ['github', 'fa-brands fa-github', 'GitHub'],
    ['orcid', 'fa-brands fa-orcid', 'ORCID']
  ]
    .filter(([k]) => safeUrl(profile[k]))
    .map(([k, i, l]) =>
      `<a href="${esc(profile[k])}" target="_blank" rel="noopener" aria-label="${l}"><i class="${i}"></i></a>`
    );

  if (profile.email) {
    soc.push(`<a href="mailto:${esc(profile.email)}" aria-label="Email"><i class="fa-solid fa-envelope"></i></a>`);
  }

  document.body.insertAdjacentHTML('beforeend', `
    <footer class="site-foot">
      <div class="wrap">
        <span>© ${new Date().getFullYear()} ${esc(profile.name || '')}</span>
        <div class="social">${soc.join('')}</div>
      </div>
    </footer>
  `);
}

async function boot(render) {
  let profile = {};

  try {
    profile = await api('profile');
  } catch (e) {
    console.warn('Profile data could not be loaded:', e);
  }

  renderChrome(profile);

  try {
    await render(profile);
  } catch (e) {
    const m = $('main');
    if (m) {
      m.innerHTML = `<div class="wrap"><p class="empty">${esc(e.message || 'Something went wrong.')}</p></div>`;
    }
  }
}

/* Inline markup used in CV fields */
const inline = (s) => esc(s)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener">$1</a>');

const stripMd = (s) => String(s ?? '')
  .replace(/\*\*([^*]+)\*\*/g, '$1')
  .replace(/\*([^*\n]+)\*/g, '$1')
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

const EMBED = new URLSearchParams(location.search).has('embed');

if (EMBED) {
  document.documentElement.dataset.theme = 'dark';
  document.addEventListener('DOMContentLoaded', () => {
    document.body.dataset.embed = '1';
  });
}

const fmtDate = (d) => (
  d
    ? new Date(d).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
    : ''
);

const readTime = (t) =>
  Math.max(1, Math.round(String(t || '').split(/\s+/).length / 220)) + ' min read';
