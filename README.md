# CC Field Guide — ISC2 Certified in Cybersecurity (CC) Prep

An interactive, frontend-only study and exam preparation web application for the **ISC2 Certified in Cybersecurity (CC)** certification, covering all 5 official exam domains plus an **Artificial Intelligence Security** chapter.

**Live site:** https://alhassan-self-learning.github.io/ISC2-CC-Prep-Learning-Website/

Built with **React 19**, **TypeScript**, **Vite 6**, and **Lucide React**. No backend, database, or account is required — all study progress, quiz history, mock exam drafts, bookmarks, and preferences are stored locally in the browser via `localStorage`.

---

## Study Modes & Features

- **Reels-Style Study Viewer (86 reels)** — Swipe/keyboard-navigable concept cards combining concise explanations, comparison tables, **18 custom SVG diagrams**, exam traps, memory hooks, self-checks, and inline knowledge checks, with automatic per-domain resume.
- **Domain Practice Quizzes (90 MCQs)** — 15 targeted multiple-choice questions per module with selectable immediate or end-of-quiz feedback, plus one-click jump links from missed questions straight to the matching study reel.
- **Weighted Mock Exam Simulator** — Timed **25-, 50-, or 90-question** mock exams stratified by ISC2 CC domain weights, complete with question flagging, auto-saved in-progress sessions, scaled scoring, and full post-exam review.
- **Flashcards (49 cards)** — Domain-filterable active-recall deck with mastery tracking.
- **Exam Cram & Cheat Sheets** — Quick-reference hub collecting exam traps & memory hooks, *Things to Know Cold*, Ports / OSI / IPv4 / Cryptography cheat sheets, and a Frameworks & Models comparison matrix.
- **Saved & Weak Spots** — Dedicated review queue for bookmarked reels and previously missed practice or mock questions.
- **Learning Path & Controls** — A preview of the next reel, a map of all 86 reels by domain and chapter, weighted exam readiness, daily goal with a seven-day streak view, global search (`Ctrl/Cmd + K`), Light / Dark / System themes, adjustable font scale, reduced-motion support, and JSON progress export/import.

---

## Design System

The look comes from studying on paper, and is defined in `src/styles/tokens.css`:

- **Ink** carries text and the main action on each screen.
- **Highlighter yellow** marks what has been studied, key terms and memory hooks.
- **Pen blue** marks the learner's own choices, saved items, links and keyboard focus. The diagrams use it too.
- **Green and red** are reserved for right and wrong answers, always paired with an icon or a label.
- **One cell per item.** Reels, quiz questions, flashcards and the daily goal are drawn as countable cells instead of percentage bars.
- **Instrument Sans** is the only typeface. It is served from `public/fonts` with its Open Font License, so the site makes no font requests to other servers.
- Light and dark themes, and motion respects the system's reduced-motion setting.

Every view has its own URL (for example `#/learn/d1/7` or `#/practice/d3`), so browser Back, refresh and bookmarks work.

---

## Curriculum Coverage

| Module | Topic | Exam Weight | Study Reels | Practice MCQs |
| ------ | ----- | ----------- | ----------- | ------------- |
| Domain 1 | Security Principles | ~24% | 25 | 15 |
| Domain 2 | Security Governance | ~17% | 17 | 15 |
| Domain 3 | Identity & Access Management (IAM) | ~20% | 10 | 15 |
| Domain 4 | Networking & Cloud Security | ~21% | 13 | 15 |
| Domain 5 | Security Operations & IR | ~17% | 13 | 15 |
| AI Chapter | Artificial Intelligence Security | Across all 5 domains | 8 | 15 |
| **Total** | **6 Modules** | **100%** | **86** | **90** |

---

## Quick Start

Requires **Node.js 20+** (built on Node 24 in CI).

```bash
npm install
npm run dev        # Start local dev server (http://localhost:5173)
```

| Command | Description |
| ------- | ----------- |
| `npm run dev` | Start Vite development server with hot module replacement |
| `npm run build` | Run TypeScript type-checking (`tsc -b`) and build production assets to `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Project Structure

```text
.
├── .github/workflows/deploy.yml   # Build & deploy pipeline for GitHub Pages
├── public/                        # Favicon & self-hosted font
├── index.html                     # App entry HTML
├── vite.config.ts                 # Vite configuration (relative base path for static hosting)
└── src/
    ├── App.tsx                    # App shell, view switching & global dialogs
    ├── types.ts                   # Shared TypeScript interfaces for content and progress
    ├── hooks/
    │   └── useHashView.ts         # Keeps the current view in the URL
    ├── components/
    │   ├── HubView.tsx            # Next reel, daily goal, readiness & mock exam score
    │   ├── ReelMap.tsx            # Every reel as a cell, by domain and chapter
    │   ├── Navigation.tsx         # Top bar & mobile bottom tabs
    │   ├── ui.tsx                 # Shared dialog, progress strip, score scale, question & filter components
    │   ├── ReelsViewer.tsx        # Vertical/keyboard-driven study reels experience
    │   ├── ReelBody.tsx           # The content of one reel
    │   ├── DiagramRenderer.tsx    # 18 custom inline SVG technical diagrams
    │   ├── PracticeQuizView.tsx   # Per-domain MCQ practice quizzes
    │   ├── MockExamView.tsx       # Stratified timed mock exam simulator
    │   ├── FlashcardsView.tsx     # Filterable flashcard study mode
    │   ├── CramHubView.tsx        # High-yield cram sheets & matrices
    │   ├── SavedAndWeakSpotsView.tsx # Bookmarks & missed-question remediation queue
    │   └── Modals.tsx             # Global search (Ctrl/Cmd+K) & settings/data modal
    ├── data/
    │   ├── domain1.ts … domain5.ts, domainAI.ts  # Curriculum reels & practice MCQs
    │   └── index.ts               # Domain registry, reel matching & flashcards
    ├── store/
    │   └── useStudyStore.ts       # LocalStorage persistence, streaks & settings state
    └── styles/
        ├── tokens.css             # Design tokens (light/dark themes, typography, spacing)
        └── app.css                # Layout and component styles
```

---

## Deployment

Every push to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which installs dependencies with `npm ci`, builds `dist/` via `npm run build`, and publishes the artifact to **GitHub Pages** (`Settings → Pages → Source: GitHub Actions`). You can also trigger a deployment manually from **Actions → Deploy ISC2 CC Prep Website to GitHub Pages → Run workflow**.
