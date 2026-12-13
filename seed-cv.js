// Content copied from Md_Jakir_Hussain_CV.pdf. Everything here is editable in /admin → CV.
// Inline markup supported in text fields: **bold**, *italic*, [text](https://link)
module.exports = {
  profile: {
    title: 'Data Science and Management Information Systems researcher',
    typed: 'Human–AI interaction and decision-making|Explainable and trustworthy AI|Trust and calibrated reliance|Interpretable machine learning',
    bio: 'I study how people understand, evaluate and rely on AI-generated information when making decisions. My work combines predictive machine learning, explainability methods, technology adoption and organisational research.',
    website: 'https://jakir-jannat.github.io/mdjakirhussain/',
  },
  cv: {
    profile: 'Data Science and Management Information Systems researcher interested in how people understand, evaluate, and rely on AI-generated information when making decisions. My research interests lie at the intersection of Human–AI Interaction, Explainable AI, and Information Science, with a particular focus on human understanding of AI explanations, trust and calibrated reliance, and the role of explanation quality in decision-making. My academic and research experience combines predictive machine learning, explainability methods, technology adoption, and organisational research. I aim to investigate how AI systems can become more understandable, reliable, and useful in human decision-making.',
    references: [
      { id: 'ref1', name: 'Dr. Mohammad Mizenur Rahaman', role: 'Professor, Department of Business Administration, SUST', email: 'mizen-ban@sust.edu', phone: '+880 1716 258962' },
      { id: 'ref2', name: 'Dr. Md. Azizul Baten', role: 'Professor & Head, Department of Statistics, SUST', email: 'baten-sta@sust.edu', phone: '+8801716262947' },
    ],
  },
  interests: [
    { id: 'i1', text: 'Human–AI Interaction and Decision-Making' },
    { id: 'i2', text: 'Human Cognition, Mental Models, and Behaviour' },
    { id: 'i3', text: 'Explainable and Trustworthy AI' },
    { id: 'i4', text: 'AI Explanation Design, Quality, and Evaluation' },
    { id: 'i5', text: 'Trust, Calibrated Reliance, and Human–AI Collaboration' },
  ],
  education: [
    {
      id: 'e1', degree: 'MSc in Data Science', period: 'Oct 2025 – Sep 2026',
      institution: 'Shahjalal University of Science and Technology (SUST), Sylhet, Bangladesh', cgpa: '3.53 / 4.00',
      coursework: 'Artificial Intelligence and Machine Learning; Deep Learning; Statistical Inference and Modeling; Probability and Statistical Methods; Optimization and Numerical Analysis; High-Dimensional Data Learning and Visualization; Advanced Data Structures and Algorithms; Advanced Programming with Python; Database Management for Data Science; Big Data and Cloud Computing; Mathematics for Data Science.',
      details: '',
    },
    {
      id: 'e2', degree: 'Bachelor of Business Administration (BBA), Management and Information Systems', period: 'Jan 2020 – Jul 2025',
      institution: 'Shahjalal University of Science and Technology (SUST), Sylhet, Bangladesh', cgpa: '3.58 / 4.00', coursework: '', details: '',
    },
  ],
  experience: [
    {
      id: 'x1', kind: 'research', role: 'Research Assistant', period: 'Jan 2023 – Feb 2026',
      org: 'Department of Business Administration, Shahjalal University of Science and Technology (SUST)',
      details: [
        'Collaborated with faculty on research on green supply chain sustainability and organisational practices, contributing to literature reviews, data collection, and analysis.',
        'Designed qualitative and quantitative survey instruments, conducted interviews, and maintained research databases.',
        'Analysed data using SPSS, Python, and NVivo to develop findings for peer-reviewed publication.',
        'Prepared research reports, presentations, and data visualisations; coordinated with participants, supervisors, and industry stakeholders while upholding research ethics, confidentiality, and accurate documentation.',
      ].join('\n'),
    },
    {
      id: 'x2', kind: 'leadership', role: 'United People Global Sustainability Leader of 2024', period: '2024',
      org: 'United People Global (UPG), Geneva, Switzerland',
      details: [
        'Selected as a youth leader for the UPG Sustainability Leadership Program; facilitated sessions on the UN Sustainable Development Goals, collaboration, and community empowerment.',
        'Mobilised youth and local communities on climate action, sustainability, and inclusive development through workshops, digital storytelling, and social engagement campaigns.',
      ].join('\n'),
    },
    {
      id: 'x3', kind: 'leadership', role: 'Conference Delegate, 10th International Youth Conference (IYC10)', period: 'New York City, USA', org: '',
      details: 'Represented Bangladesh in discussions on the UN Summit of the Future and priorities of the Global South.',
    },
  ],
  projects: [
    {
      id: 'p1', title: 'EARTHPULSE AI: Seasonal Climate Trend Detection for Sylhet, Bangladesh', year: '2026', status: 'NASA Space Apps Challenge',
      event: 'NASA Space Apps Challenge 2026', tech: 'Python, Streamlit, Plotly, pytest',
      repo: 'https://github.com/Jakir-Jannat/Earthpulse-ai', link: '', image: '',
      summary: 'A reproducible pipeline on NASA POWER MERRA-2 data that tests whether warming in Sylhet is uniform across the year, with trend tests, change-point checks and an interactive dashboard.',
      details: [
        'Built a reproducible pipeline on NASA POWER MERRA-2 monthly 2 m air temperature (2001–2025, one Sylhet grid cell) to test whether warming is uniform across the year, with a data audit (missing-value handling, QC flags, SHA-256 provenance) and 46 automated tests.',
        'Applied Mann–Kendall and Sen’s slope trend tests with Hamed–Rao autocorrelation correction, Benjamini–Hochberg false-discovery control, and paired-year bootstrap comparisons of monthly and seasonal warming rates; used Pettitt change-point detection as a secondary check.',
        'Developed a Streamlit dashboard with interactive Plotly figures and an auto-generated findings report, and documented limitations (single reanalysis cell, short 25-year record, low statistical power).',
      ].join('\n'),
    },
    {
      id: 'p2', title: 'Explainable AI for Telecom Customer Churn Prediction', year: '2026', status: 'MSc research project',
      event: 'MSc research project', tech: 'Python, scikit-learn, XGBoost, LightGBM, SHAP, Optuna, Streamlit',
      repo: 'https://github.com/Jakir-Jannat/explainable-churn-predictor', link: '', image: '',
      summary: 'A leakage-free churn pipeline with Bayesian-optimised XGBoost, calibrated probabilities and SHAP explanations, turned into a Streamlit app that suggests retention actions.',
      details: [
        'Built a leakage-free pipeline on the IBM Telco dataset (7,043 customers): feature engineering, SMOTE applied to training data only, and comparison of Logistic Regression, Random Forest, XGBoost, and LightGBM.',
        'Tuned XGBoost with Bayesian optimisation (Optuna, 30 trials; CV ROC-AUC 0.941), isotonic probability calibration, and an F1-optimised decision threshold. Held-out test performance: ROC-AUC 0.839, recall 0.70, PR-AUC 0.64.',
        'Used SHAP for global and per-customer explanations, and built a Streamlit application that turns model drivers (e.g., month-to-month contracts, short tenure) into risk tiers and retention actions for non-technical users.',
      ].join('\n'),
    },
    {
      id: 'p3', title: 'Predicting HSC Academic Performance from Socio-Demographic and Prior Attainment Data', year: '2026', status: 'Machine learning project',
      event: 'Machine learning project', tech: 'Python, scikit-learn, Random Forest, Gradio',
      repo: 'https://github.com/Jakir-Jannat/HSC-GPA-Prediction', link: '', image: '',
      summary: 'A Random Forest regression model (R² 0.95) that predicts HSC GPA from prior attainment and socio-demographic factors, with an interactive Gradio interface.',
      details: [
        'Trained a Random Forest regression pipeline (median/mode imputation, scaling, one-hot encoding) on 2,018 student records with 14 predictors, including SSC GPA, parental education and occupation, and tuition expenditure.',
        'Achieved RMSE 0.136 and R² 0.95 on a held-out 20% test set (5-point GPA scale), and deployed an interactive Gradio interface for individual predictions.',
      ].join('\n'),
    },
  ],
  research: [
    {
      id: 'r1', kind: 'publication',
      authors: 'Rahaman, M. M., Hossain, Md. A., Rahman, Md. Z., & **Hussain, Md. J.**', year: '2025',
      title: 'Interrelations between practices and performances of green supply chain management in modern retailing stores',
      venue: '*International Journal of Integrated Supply Management*, 18(1), 87–111',
      link: 'https://doi.org/10.1504/ijism.2025.147731', abstract: '',
    },
    {
      id: 'r2', kind: 'submitted',
      authors: 'Rahaman, M. M., & **Hussain, M. J.**', year: '2026',
      title: 'From Human to AI: Measuring Chatbot Adoption Among Telecom Users in Bangladesh',
      venue: 'Manuscript submitted for publication', link: '', abstract: '',
    },
  ],
  skills: [
    ['Programming & databases', 'Python|devicon-python-plain', 'JavaScript|devicon-javascript-plain', 'SQL|devicon-mysql-plain'],
    ['Machine learning', 'scikit-learn|devicon-scikitlearn-plain', 'XGBoost|fa-solid fa-tree', 'LightGBM|fa-solid fa-bolt', 'TensorFlow|devicon-tensorflow-original', 'PyTorch|devicon-pytorch-original', 'Optuna|fa-solid fa-sliders', 'deep learning|fa-solid fa-brain'],
    ['Explainability & modelling', 'SHAP|fa-solid fa-magnifying-glass-chart', 'predictive modelling|fa-solid fa-chart-line', 'model calibration and evaluation|fa-solid fa-scale-balanced', 'statistical analysis|fa-solid fa-square-root-variable'],
    ['Analytics & visualisation', 'Power BI|fa-solid fa-chart-pie', 'Tableau|fa-solid fa-chart-column', 'Excel|fa-solid fa-table', 'SPSS|fa-solid fa-square-poll-vertical', 'NVivo|fa-solid fa-comments', 'Matplotlib|devicon-matplotlib-plain', 'Seaborn|fa-solid fa-chart-area', 'Streamlit|fa-solid fa-display', 'Gradio|fa-solid fa-gauge'],
    ['Research methods', 'Literature review|fa-solid fa-book-open', 'survey design|fa-solid fa-clipboard-list', 'interviews|fa-solid fa-microphone', 'qualitative and quantitative analysis|fa-solid fa-chart-simple', 'research reporting|fa-solid fa-file-lines'],
  ].flatMap(([group, ...items], gi) => items.map((it, i) => {
    const [name, icon] = it.split('|');
    return { id: `s${gi}_${i}`, group, name, icon };
  })),
};
