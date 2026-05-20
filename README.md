# 📊 SSC Mock Analyzer — CGL 2026 Pre Tracker

A **mobile-first, offline-capable Progressive Web App** to track, analyze and improve your SSC CGL mock test performance.

---

## 🚀 Features

| Feature | Details |
|---|---|
| Mock Analysis Table | Attempts · Right · Wrong · Auto-marks per subject |
| Auto Score Calculation | `Marks = (Right × 2) − (Wrong × 0.5)` |
| Percentile Estimator | Based on score ranges for SSC CGL Pre |
| 4 Chart Types | Trend, Subject-wise, Accuracy %, Radar |
| Insights Dashboard | Best score · Weakest subject · Accuracy |
| Weakness Warnings | Alerts when subject performance drops |
| Study Timer | Daily study time tracker |
| Pomodoro Timer | 25-min focus sessions with break |
| Notes per Mock | Per-mock text notes |
| Goal Tracker | Target score + progress bar |
| Streak Counter | Daily study streak |
| Dark Mode | Full dark theme |
| Export CSV | Download all data |
| Print / PDF | Print-ready sheet |
| LocalStorage | All data persists |
| PWA / Offline | Install to home screen, works offline |

---

## 📁 File Structure

```
ssc-tracker/
├── index.html       ← Main app shell
├── style.css        ← All styles (CSS variables, responsive)
├── script.js        ← Full app logic + charts + timers
├── manifest.json    ← PWA manifest
├── sw.js            ← Service Worker for offline
└── assets/
    ├── icon-192.png
    └── icon-512.png
```

---

## 🌐 GitHub Pages Deployment

### Step 1 – Create repository
```bash
git init
git add .
git commit -m "Initial commit – SSC Mock Analyzer"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/ssc-mock-analyzer.git
git push -u origin main
```

### Step 2 – Enable GitHub Pages
1. Go to your repo → **Settings** → **Pages**
2. Source: **Deploy from a branch**
3. Branch: `main` → `/ (root)`
4. Save → Wait ~1 minute

### Step 3 – Access your app
```
https://YOUR_USERNAME.github.io/ssc-mock-analyzer/
```

### Step 4 – Install as PWA (optional)
- On Android: Open in Chrome → Menu → **Add to Home Screen**
- On Desktop: Click the install icon in Chrome's address bar

---

## 📖 How to Use

1. Click **+ Add Mock** (FAB button or navbar button)
2. Enter mock name and date
3. Fill in **Attempts**, **Right**, **Wrong** for each subject
4. **Marks** auto-calculate per subject
5. **Total Marks** and **Percentile** update automatically
6. View **Charts** and **Insights** for analysis
7. Set a **Target Score** to track your goal
8. Add **Notes** per mock for revision reminders

---

## 🎨 Tech Stack

- **HTML5** – Semantic markup
- **CSS3** – Custom properties, Grid, Flexbox, animations
- **Vanilla JS** – No dependencies (except Chart.js for graphs)
- **Chart.js 4.4** – CDN, 4 chart types
- **LocalStorage** – Client-side persistence
- **Service Worker** – Offline PWA support

---

## 📱 Screenshots

| Light Mode | Dark Mode |
|---|---|
| Dashboard with cards | Full dark theme |
| Mock table grid | Charts section |

---

## 🤝 Contributing

PRs welcome! Built for the SSC aspirant community 🇮🇳

---

*Built with ❤️ for SSC Aspirants · CGL 2026*
