/* Builds the CV PDF from the site's data. The layout constants below were measured
   from the supplied CV (US Letter, Times New Roman 11 pt, navy headings, thin rules). */
const PDFDocument = require('pdfkit');
const path = require('path');

const FONTS = { r: 'LiberationSerif-Regular.ttf', b: 'LiberationSerif-Bold.ttf', i: 'LiberationSerif-Italic.ttf', bi: 'LiberationSerif-BoldItalic.ttf' };
const NAVY = '#1F3864', LINK = '#0563C1', BLACK = '#000000';

const PAGE_W = 612, PAGE_H = 792;
const LEFT = 56.5, RIGHT = 555.7, TOP = 50.4, BOTTOM = 50.4;
const SIZE = 11, LINE = 12.635, ASC = 0.891, DESC = 0.216;
const MAX_BASE = PAGE_H - BOTTOM - DESC * SIZE;     // last baseline that still fits
const SECTION_GAP = 21.6, HEAD_TO_BODY = 17.6;
const NO_KERN = { kern: false };                    // Word does not kern by default
const SHRINK = +(process.env.CV_SHRINK || 0.27);   // Word squeezes spaces by up to this fraction in justified lines

/* ---------- inline markup: **bold**, *italic*, [text](url) ---------- */
function parseInline(str, base = {}) {
  const out = [], re = /\*\*([\s\S]+?)\*\*|\*([^*\n]+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0, m;
  str = String(str ?? '');
  while ((m = re.exec(str))) {
    if (m.index > last) out.push({ t: str.slice(last, m.index), ...base });
    if (m[1] !== undefined) out.push(...parseInline(m[1], { ...base, b: true }));
    else if (m[2] !== undefined) out.push(...parseInline(m[2], { ...base, i: true }));
    else out.push(...parseInline(m[3], { ...base, link: m[4] }));
    last = re.lastIndex;
  }
  if (last < str.length) out.push({ t: str.slice(last), ...base });
  return out;
}
const plainText = (s) => parseInline(s).map((r) => r.t).join('');
const fontKey = (s) => (s.b && s.i ? 'bi' : s.b ? 'b' : s.i ? 'i' : 'r');

module.exports = function renderCv(data, stream, opts = {}) {
  const { profile = {}, cv = {} } = data;
  const doc = new PDFDocument({
    size: [PAGE_W, PAGE_H], margins: { top: 0, bottom: 0, left: 0, right: 0 }, autoFirstPage: true, compress: !opts.debug,
    info: { Title: `${profile.name || 'CV'} – Curriculum Vitae`, Author: profile.name || '', Subject: 'Curriculum Vitae', Creator: 'Portfolio site CV builder' },
  });
  for (const [k, f] of Object.entries(FONTS)) doc.registerFont(k, path.join(__dirname, 'fonts', f));
  doc.pipe(stream);

  const measure = (text, style, size = SIZE) => doc.font(fontKey(style)).fontSize(size).widthOfString(text, { features: NO_KERN });
  const asc = (style, size) => { doc.font(fontKey(style)).fontSize(size); return (doc._font.ascender / 1000) * size; };

  /* ---------- text layout ---------- */
  function toUnits(runs, size) {
    const units = []; let cur = null, gap = null;
    const flush = () => { if (cur) { units.push(cur); cur = null; } };
    const add = (text, style, fresh) => {
      if (fresh || !cur) { flush(); cur = { atoms: [], w: 0, gap, gw: gap ? gap.n * measure(' ', gap.style, size) : 0 }; gap = null; }
      const w = measure(text, style, size);
      cur.atoms.push({ text, style, w }); cur.w += w;
    };
    for (const run of runs) {
      for (const part of String(run.t).split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { flush(); if (units.length) gap = { n: part.length, style: run }; continue; }
        const frags = /@|:\/\//.test(part) ? [part] : part.split(/(?<=[–—-])(?=[A-Za-z0-9])/);
        frags.forEach((f, k) => add(f, run, k > 0));
      }
    }
    flush();
    return units;
  }

  function breakLines(units, widthFor, justify) {
    const lines = []; let line = { units: [], w: 0, sp: 0 };
    const sw = units.length ? measure(' ', {}) : 0;
    for (const u of units) {
      const gw = line.units.length ? u.gw : 0;
      const allow = justify ? (line.sp + (u.gap ? u.gap.n : 0)) * sw * SHRINK : 0;
      if (line.units.length && line.w + gw + u.w - allow > widthFor(lines.length) + 0.01) { lines.push(line); line = { units: [], w: 0, sp: 0 }; }
      const g = line.units.length ? u.gw : 0;
      line.units.push({ u, g }); line.w += g + u.w; line.sp += line.units.length > 1 && u.gap ? u.gap.n : 0;
    }
    if (line.units.length) lines.push(line);
    return lines.length ? lines : [{ units: [], w: 0 }];
  }

  /* paragraph spec -> lines ready to place */
  function makePara(spec) {
    const size = spec.size || SIZE;
    const runs = spec.runs || parseInline(spec.text, spec.base);
    const x0 = spec.x ?? LEFT, x1 = spec.xEnd ?? RIGHT;
    const first = spec.firstX ?? x0, rest = spec.restX ?? x0;
    const reserve = spec.reserveFirst || 0;
    const units = toUnits(runs, size);
    const lines = breakLines(units, (i) => (x1 - (i === 0 ? first : rest)) - (i === 0 ? reserve : 0), !!spec.justify);
    return {
      ...spec, size, lines: lines.map((l, i) => ({ ...l, x: i === 0 ? first : rest, avail: (x1 - (i === 0 ? first : rest)) - (i === 0 ? reserve : 0), isLast: i === lines.length - 1 })),
      stepBefore: spec.stepBefore ?? LINE,
    };
  }

  function drawLine(para, line, b) {
    const { size } = para;
    const spaces = line.units.slice(1).reduce((s, x) => s + (x.u.gap ? x.u.gap.n : 0), 0);
    const justify = para.justify && spaces > 0 && (!line.isLast || line.w > line.avail + 0.01);
    const extra = justify ? (line.avail - line.w) / spaces : 0;
    let x = line.x;
    if (para.align === 'center') x = (LEFT + RIGHT) / 2 - line.w / 2;
    line.units.forEach(({ u, g }, idx) => {
      if (idx > 0) x += g + (justify ? extra * (u.gap ? u.gap.n : 0) : 0);
      for (const a of u.atoms) {
        const s = a.style, color = s.link ? LINK : para.color || BLACK;
        const top = b - asc(s, size);
        doc.fillColor(color).font(fontKey(s)).fontSize(size).text(a.text, x, top, { lineBreak: false, features: NO_KERN });
        if (s.link) {
          doc.link(x, top, a.w, size * 1.15, s.link);
          doc.save().lineWidth(0.5).strokeColor(LINK).moveTo(x, b + 1.4).lineTo(x + a.w, b + 1.4).stroke().restore();
        }
        x += a.w;
      }
    });
    if (para.right && line === para.lines[0]) {
      const rw = measure(plainText(para.right), para.rightStyle || {}, size);
      doc.fillColor(BLACK).font(fontKey(para.rightStyle || {})).fontSize(size).text(plainText(para.right), RIGHT - rw, b - asc(para.rightStyle || {}, size), { lineBreak: false, features: NO_KERN });
    }
    if (para.bullet && line === para.lines[0]) {
      doc.fillColor(BLACK).font('r').fontSize(size).text('•', para.bullet, b - asc({}, size), { lineBreak: false, features: NO_KERN });
    }
    if (para.rule) {
      doc.save().fillColor(BLACK).rect(55.1, b + 3.6, 501.9, 0.7).fill().restore();
    }
  }

  /* ---------- flow with page breaks, keep-with-next and widow/orphan control ---------- */
  const paras = [];
  const push = (spec) => { const p = makePara(spec); paras.push(p); return p; };

  function flow() {
    let b = null, first = true;
    const topBase = (p) => (first && p.firstPageBase ? p.firstPageBase : TOP + asc({}, p.size));
    const newPage = () => { doc.addPage(); b = null; first = false; };
    const baseFor = (p) => (b === null ? topBase(p) : b + p.stepBefore);
    const stepOf = (p) => (p.lineStep || LINE);

    for (let i = 0; i < paras.length; i++) {
      let p = paras[i];

      // keep-with-next chain: this paragraph plus the first lines of what follows must share a page
      if (p.keepNext && b !== null) {
        let ext = baseFor(p) + (p.lines.length - 1) * stepOf(p);
        for (let j = i + 1; j < paras.length; j++) {
          const q = paras[j];
          const take = q.keepNext ? q.lines.length : Math.min(2, q.lines.length);
          ext += q.stepBefore + (take - 1) * stepOf(q);
          if (!q.keepNext) break;
        }
        if (ext > MAX_BASE) newPage();
      }

      const start = baseFor(p), step = stepOf(p), total = p.lines.length;
      let fit = Math.floor((MAX_BASE - start) / step) + 1;
      if (fit < 0) fit = 0;
      if (fit < total) {
        if (total - fit === 1) fit -= 1;           // avoid a single orphan line on the next page
        if (fit < 2 && total > 1) fit = 0;         // avoid a single line at the page bottom
        if (total === 1) fit = 0;
        if (fit === 0 && b !== null) { newPage(); i--; continue; }
      }
      const count = fit < total && fit > 0 ? fit : total;
      let base = start;
      for (let k = 0; k < count; k++) { if (k) base += step; drawLine(p, p.lines[k], base); }
      b = base;
      if (count < total) {
        newPage();
        let base2 = topBase(p);
        for (let k = count; k < total; k++) { if (k > count) base2 += step; drawLine(p, p.lines[k], base2); }
        b = base2;
      }
    }
  }

  /* ---------- build the document model ---------- */
  const has = (v) => String(v ?? '').trim().length > 0;
  const lines = (v) => String(v ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
  const SEP = '  |  ';
  const link = (label, url) => (has(url) ? `[${label}](${url})` : label);

  // header
  const name = String(profile.name || '').toUpperCase();
  push({ text: name, size: 20, base: { b: true }, color: NAVY, align: 'center', stepBefore: 0, firstPageBase: 68.8, keepNext: true });
  const contact = [profile.location, has(profile.email) && link(profile.email, 'mailto:' + profile.email)].filter(Boolean).join(SEP);
  if (contact) push({ text: contact, align: 'center', stepBefore: 16.42, keepNext: true });
  const site = has(profile.website) ? profile.website : opts.origin ? opts.origin + '/' : '';
  const links = [site && link('Website', site), has(profile.linkedin) && link('LinkedIn', profile.linkedin), has(profile.orcid) && link('ORCID', profile.orcid), has(profile.github) && link('GitHub', profile.github)].filter(Boolean).join(SEP);
  if (links) push({ text: links, align: 'center', stepBefore: 12.7 });

  let afterHeading = false;
  const heading = (title) => { push({ text: title, size: 12, base: { b: true }, color: NAVY, rule: true, stepBefore: SECTION_GAP, keepNext: true }); afterHeading = true; };
  const body = (spec) => { const p = push({ justify: true, ...spec, stepBefore: afterHeading ? HEAD_TO_BODY : (spec.stepBefore ?? LINE) }); afterHeading = false; return p; };
  const bullets = (txt, bx, tx) => lines(txt).forEach((l) => body({ text: l, bullet: bx, x: tx, firstX: tx, restX: tx }));

  const entryTitle = (left, right, stepBefore) => {
    const rt = plainText(right || '');
    const reserve = rt ? measure(rt, {}) + 10 : 0;
    return body({ text: left, base: { b: true }, right: rt, reserveFirst: reserve, justify: false, stepBefore, keepNext: true });
  };

  // research profile
  if (has(cv.profile)) { heading('RESEARCH PROFILE'); body({ text: cv.profile }); }

  // research interests
  const interests = (data.interests || []).map((x) => x.text).filter(has);
  if (interests.length) { heading('RESEARCH INTERESTS'); interests.forEach((t) => body({ text: t, bullet: 74.5, x: 92.5, firstX: 92.5, restX: 92.5 })); }

  // education
  const edu = data.education || [];
  if (edu.length) {
    heading('EDUCATION');
    edu.forEach((e, i) => {
      entryTitle(e.degree, e.period, i ? 20.5 : undefined);
      if (has(e.institution)) body({ text: e.institution, base: { i: true }, justify: false, keepNext: true });
      if (has(e.cgpa)) body({ text: `**CGPA: ${e.cgpa}**`, justify: false });
      if (has(e.coursework)) body({ text: `**Relevant coursework:** ${e.coursework}` });
      lines(e.details).forEach((l) => body({ text: l }));
    });
  }

  // entries with a bold title, right-aligned date, italic line and bullets
  const entries = (items, titleOf, rightOf, metaOf, bulletText) => items.forEach((it, i) => {
    entryTitle(titleOf(it), rightOf(it), i ? 14.75 : undefined);
    const meta = metaOf(it);
    if (has(meta)) body({ text: meta, base: { i: true }, justify: false, keepNext: true });
    bullets(bulletText(it), 62.5, 74.5);
  });

  const exp = data.experience || [];
  const research = exp.filter((x) => (x.kind || 'research') === 'research');
  const leadership = exp.filter((x) => x.kind === 'leadership');
  if (research.length) { heading('RESEARCH EXPERIENCE'); entries(research, (x) => x.role, (x) => x.period, (x) => x.org, (x) => x.details); }

  const projects = data.projects || [];
  if (projects.length) {
    heading('PROJECTS');
    entries(projects, (p) => p.title, (p) => p.year, (p) => [p.event, p.tech, has(p.repo) && link('GitHub', p.repo)].filter(has).join(SEP), (p) => p.details);
  }

  // publications
  const cite = (r) => {
    const dot = (s) => (/[.?!][*\]]*$/.test(String(s).trim()) ? String(s).trim() : String(s).trim() + '.');
    let s = [has(r.authors) && r.authors.trim(), has(r.year) && `(${r.year}).`].filter(Boolean).join(' ');
    if (has(r.title)) s += ' ' + dot(r.title);
    if (has(r.venue)) s += ' ' + dot(r.venue);
    if (has(r.link)) s += ` [${r.link}](${r.link})`;
    return s.trim();
  };
  const pubs = (data.research || []).filter((r) => r.kind === 'publication');
  const subs = (data.research || []).filter((r) => r.kind === 'submitted');
  if (pubs.length || subs.length) {
    heading('PUBLICATIONS');
    pubs.forEach((r, i) => body({ text: cite(r), x: LEFT, firstX: LEFT, restX: LEFT + 18, stepBefore: i ? 15.6 : undefined }));
    if (subs.length) {
      body({ text: 'Manuscript Under Review', base: { b: true, i: true }, justify: false, stepBefore: pubs.length ? 15.6 : undefined, keepNext: true });
      subs.forEach((r, i) => body({ text: cite(r), x: LEFT, firstX: LEFT, restX: LEFT + 18, stepBefore: i ? 15.6 : undefined }));
    }
  }

  if (leadership.length) { heading('AWARDS & LEADERSHIP'); entries(leadership, (x) => x.role, (x) => x.period, (x) => x.org, (x) => x.details); }

  // skills
  const groups = [...new Set((data.skills || []).map((s) => s.group || 'Other'))];
  if (groups.length) {
    heading('TECHNICAL & RESEARCH SKILLS');
    groups.forEach((g) => body({ text: `**${g}:** ${data.skills.filter((s) => (s.group || 'Other') === g).map((s) => s.name).join(', ')}` }));
  }

  // references
  const refs = (cv.references || []).filter((r) => has(r.name));
  if (refs.length) {
    heading('REFERENCES');
    refs.forEach((r, i) => {
      body({ text: [`**${r.name}**`, has(r.role) && r.role].filter(Boolean).join(SEP), justify: false, stepBefore: i ? 16.4 : undefined, keepNext: true });
      const c = [has(r.email) && link(r.email, 'mailto:' + r.email), has(r.phone) && r.phone].filter(Boolean).join(SEP);
      if (c) body({ text: c, justify: false, stepBefore: 12.8 });
    });
  }

  flow();
  doc.end();
  return doc;
};
module.exports.parseInline = parseInline;
