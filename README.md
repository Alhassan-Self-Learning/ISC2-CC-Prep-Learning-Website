# CC Field Guide — ISC2 Certified in Cybersecurity (CC) Prep

A free, frontend-only course and practice site for the **ISC2 Certified in Cybersecurity (CC)** exam. It covers the five exam domains and an **Artificial Intelligence Security** chapter.

**Live site:** https://alhassan-self-learning.github.io/ISC2-CC-Prep-Learning-Website/

Built with **React 19**, **TypeScript**, **Vite 6**, and **Lucide React**. No backend, database, or account is required — all study progress, quiz history, mock exam drafts, bookmarks, and preferences are stored locally in the browser via `localStorage`.

---

## What is in it

**Learn**

- **Course:** 86 short lessons with 18 diagrams, tables, exam traps, memory hooks and checks. Lessons are completed explicitly and have a notes box.
- **Study plan:** spreads the remaining lessons and quizzes over your study days up to the exam date, and keeps the last days for mock exams.
- **Dashboard:** next lesson, exam readiness by domain, recommended next steps and recent results.

**Practice**

- **Diagnostic test:** 18 questions with a suggested study order.
- **Domain quizzes:** 15 questions for each domain.
- **Mock exams:** 25, 50 or 100 timed questions, weighted like the exam and scored out of 1000.
- **Case studies:** 6 situations with logs, account lists and firewall rules, 4 questions each.
- **Exercises:** 23 order, match and sort tasks.
- **True or false:** 44 statements about points that are easy to mix up.
- **Custom test:** choose domains, length, timing and unseen or missed questions from a bank of 138.
- **Flashcards:** 188 cards with spaced repetition.
- **Mistakes:** every missed question, with a retest.

Every question has an explanation and a link to the lesson behind it. Choices are shuffled on each attempt, and unfinished assessments can be resumed.

**Reference:** a glossary of 139 terms, cheat sheets, a notebook that exports to Markdown, and progress reports.

Light and dark themes, text size, reduced motion, keyboard shortcuts, and backup and restore as JSON are in Settings.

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
├── public/                        # Favicon and self-hosted font
├── index.html
├── vite.config.ts                 # Relative base path for static hosting
└── src/
    ├── App.tsx                    # App shell, view switching and global dialogs
    ├── types.ts                   # Content, progress and view types
    ├── hooks/useHashView.ts       # Keeps the current view in the URL
    ├── store/useStudyStore.ts     # Settings and progress in localStorage
    ├── lib/
    │   ├── progress.ts            # Readiness, topic accuracy and the study plan
    │   ├── session.ts             # Assessments in progress, saved and resumed
    │   ├── cards.ts               # Which flashcards are due
    │   └── chapters.ts, focusMode.ts
    ├── components/
    │   ├── AssessmentRunner.tsx   # Runs every question-based assessment, from first answer to review
    │   ├── AssessmentViews.tsx    # Quiz, mock exam, diagnostic, custom test, true or false, case studies
    │   ├── ExercisesView.tsx      # Order, match and sort tasks
    │   ├── LessonView.tsx, LessonBody.tsx, DiagramRenderer.tsx
    │   ├── DashboardView, CourseView, PlanView, ProgressView, MistakesView,
    │   │   FlashcardsView, GlossaryView, CramHubView, NotebookView, AssessmentsView
    │   ├── charts.tsx             # Score trend and weekly activity
    │   ├── ui.tsx                 # Shared building blocks
    │   └── Navigation.tsx, Modals.tsx
    ├── data/
    │   ├── domain1.ts … domain5.ts, domainAI.ts   # Lessons and quiz questions
    │   └── assess/                # Explanations, cases, exercises, statements, glossary
    └── styles/                    # tokens.css (light and dark), app.css
```

---

## Deployment

Every push to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which installs dependencies with `npm ci`, builds `dist/` via `npm run build`, and publishes the artifact to **GitHub Pages** (`Settings → Pages → Source: GitHub Actions`). You can also trigger a deployment manually from **Actions → Deploy ISC2 CC Prep Website to GitHub Pages → Run workflow**.
