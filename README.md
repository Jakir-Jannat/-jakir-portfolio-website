# Jakir Hussain – desk portfolio with admin panel and CV builder

## What visitors see
| Address | What it is |
|---|---|
| `/` | **A 3D room.** You are sitting in a chair at your desk (seen over your shoulder). Move the mouse to look around, press **Look through my eyes** for a first-person view, and click what glows: the monitor (projects), the side screen (research and CV), the photos on the wall (About me), the notebook (blog), the phone (contact), the sticky note (CV PDF), the lamp (light on/off). Phones get a simple menu list; browsers without WebGL get the same menu. |
| `/about` `/research` `/projects` `/blog` `/contact` | The same content as plain pages (also shown inside the screens). |
| `/cv.pdf` | Your CV as a PDF, rebuilt from the admin form every time it is opened. |

## Run it (Windows PowerShell)
    npm install
    npm start

Open http://localhost:3000. The admin is at http://localhost:3000/admin.
To choose the admin password before the first start:

    $env:ADMIN_PASSWORD='your-long-password'
    npm start

## Upgrading from the earlier version
1. Stop the old server (Ctrl + C) and unzip this version.
2. Copy your old `data` folder and `public\uploads` folder into the new folder (optional).
3. Run `npm install` (new packages: pdfkit, nodemailer), then `npm start`.
4. Sign in, open **CV (PDF)** and press **Load content from my supplied CV**. This replaces profile text, education, experience, projects, research and skills with the content of your new CV (a copy of the old content is kept in `data\pre-restore`). Your blog posts and messages are untouched.

## The wall (About me)
Admin → **Wall (About me)** controls the pictures hanging from the string lights in the room and the "On my wall" gallery on the About page. Each item can be a **photo, video, project, blog post, link or note**. Add, edit, delete and reorder them, and watch the live preview while you type. Upload a video file (MP4 or WebM) or paste a YouTube link. "Fill from something I already have" copies a project or blog post into a wall item. Up to nine items hang in the room; all of them appear on the About page. Clicking a picture opens it (photo large, video playing, or a link to the project or post).

## The CV builder
Admin → **CV (PDF)** is one form for the whole CV: header, research profile, interests, education, research experience, projects, publications, manuscripts, awards, skills and references. Add, remove, reorder or edit anything and press **Save and update PDF**. The PDF is rebuilt in the layout of your original CV (US Letter, Times-style serif, navy headings with rules, justified text, blue underlined links) and the website pages update from the same data.

Text fields accept `**bold**`, `*italic*` and `[text](https://link)`. Example: put `**Hussain, Md. J.**` around your own name in an author list.

## Writing blog posts
Admin → Blog posts. Markdown with buttons for images, video, code, math (`$x^2$`, `$$ … $$`), animated charts (a `chart` block with Chart.js JSON) and diagrams (a `mermaid` block). You can paste or drag images straight into the editor. Drafts are visible only to you.

## Email alerts (optional)
Contact messages always appear in Admin → Messages. To also get them by email, set these before `npm start`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (and optionally `MAIL_TO`, `MAIL_FROM`).

## Backup
Admin → Account → Download backup (all text content). Also copy `public/uploads` (images and videos).

## Publishing online
Needs a host that runs Node.js and keeps files on disk (a small VPS, Render, Railway or Fly.io with a persistent volume for `data/` and `public/uploads/`). GitHub Pages cannot run the admin or the PDF builder. Use HTTPS and set `ADMIN_PASSWORD` before the first start.

Libraries: the 3D room uses three.js (MIT licence, bundled in `public/vendor`, no internet needed for it).

Fonts: the CV PDF embeds Liberation Serif (SIL Open Font License), which has the same character widths as Times New Roman.
