// First-run content. The CV-related data lives in seed-cv.js (copied from the supplied CV).
const cv = require('./seed-cv');
module.exports = {
  profile: {
    name: 'Md. Jakir Hussain', location: 'Sylhet, Bangladesh', email: 'mdjakirhussainsust@gmail.com', photo: '/images/jakir.png',
    linkedin: 'https://www.linkedin.com/in/md-jakir-hussain-aa06351b1/', github: 'https://github.com/Jakir-Jannat', orcid: 'https://orcid.org/0009-0007-4762-3749',
    cv: '', ...cv.profile,
  },
  cv: cv.cv,
  interests: cv.interests, education: cv.education, experience: cv.experience,
  projects: cv.projects, research: cv.research, skills: cv.skills,
  posts: [
    {
      id: 'welcome', slug: 'welcome-to-the-blog-welcome', title: 'Welcome: what a post can contain',
      excerpt: 'A sample post showing text, code, math, images and embedded visualizations. Edit or delete it from the admin panel.',
      category: 'Notes', tags: 'markdown, example', cover: '', published: true, date: new Date().toISOString(),
      content: `This is a sample post. Write in Markdown, and use the buttons above the editor to insert images and videos.

## Code

\`\`\`python
import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

print(sigmoid(np.array([-2, 0, 2])))
\`\`\`

## Math

Inline math looks like $\\sigma(z) = \\frac{1}{1 + e^{-z}}$, and display math gets its own line:

$$
\\mathcal{L}(\\theta) = -\\frac{1}{N}\\sum_{i=1}^{N}\\left[y_i \\log \\hat{y}_i + (1-y_i)\\log(1-\\hat{y}_i)\\right]
$$

## Images, GIFs and video

Upload a file and it is inserted as \`![caption](/uploads/file.png)\`. GIFs and MP4 or WebM clips work too, which is handy for animations.

## Charts

A fenced block named \`chart\` draws an animated chart from JSON (Chart.js format):

\`\`\`chart
{
  "type": "bar",
  "title": "Model accuracy by method",
  "data": {
    "labels": ["Logistic regression", "Random forest", "XGBoost"],
    "datasets": [{ "label": "Accuracy", "data": [0.81, 0.88, 0.91] }]
  }
}
\`\`\`

## Diagrams

A block named \`mermaid\` draws flowcharts and pipelines:

\`\`\`mermaid
flowchart LR
  A[Raw data] --> B[Clean and engineer features]
  B --> C[Train ensemble]
  C --> D[Explain with SHAP]
\`\`\`

## Interactive visualizations

Export a chart from Plotly, Altair or Bokeh as HTML, upload it somewhere you control, and embed it:

\`\`\`html
<iframe src="https://example.com/my-chart.html" width="100%" height="420"></iframe>
\`\`\`

> Tip: tables, lists, quotes and links all work as in any Markdown editor.
`,
    },
  ],
  wall: [
    { id: 'w1', kind: 'photo', title: 'Hi, I am Jakir', caption: 'Data science and AI researcher based in Sylhet, Bangladesh.', image: '/images/jakir.png', video: '', link: '' },
    { id: 'w2', kind: 'project', title: 'EARTHPULSE AI', caption: 'Seasonal climate trend detection for Sylhet, built for the NASA Space Apps Challenge.', image: '', video: '', link: '/projects' },
    { id: 'w3', kind: 'blog', title: 'What a post can contain', caption: 'Code, math, charts and diagrams in one place.', image: '', video: '', link: '/post?p=welcome-to-the-blog-welcome' },
    { id: 'w4', kind: 'note', title: 'Trust and calibrated reliance', caption: 'How much should people lean on an AI explanation? That is the question I keep coming back to.', image: '', video: '', link: '' },
    { id: 'w5', kind: 'note', title: 'Explainable by design', caption: 'A model is only useful if the person using it can understand why it said what it said.', image: '', video: '', link: '' },
  ],
  messages: [],
};
