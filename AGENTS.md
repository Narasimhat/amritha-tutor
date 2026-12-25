# AGENTS.md — amritha-tutor

Shared instructions for **Gemini/Antigravity**, **Claude (Code)**, **ChatGPT/Codex**,
and **Grok Build / Cursor**.

## Project Overview

- **Purpose:** An adaptive, offline-first local web tutoring app for an 11-year-old learner (Amritha, Grade 5/6) covering **Math**, **Science**, **English**, **German**, and **Coding & Logic**. Adapts difficulty to her current knowledge via a diagnostic check, per-skill mastery tracking, spaced repetition, progressive hints, and an optional BYOK AI Tutor.
- **Stack:** Vite + React (JavaScript/JSX, clean CSS without heavy UI framework bloat), Vitest for unit/engine tests, and 1-click launcher scripts (`Start_Amritha_Tutor.bat` for Windows, `start_amritha_tutor.sh` for macOS/Linux).
- **Primary Architecture:**
  - `src/engine/adaptiveEngine.js` — Pure, deterministic skill mastery, Elo-lite difficulty stepping, spaced-repetition scheduling, and diagnostic placement logic.
  - `src/curriculum/` — 5 subject modules (`math.js`, `science.js`, `english.js`, `german.js`, `coding.js`) with parametric generators (Math, Coding) and rich curated banks across Tiers 1–3, each item providing 2 progressive hints + worked explanation.
  - `src/storage/profileStore.js` — Local-only `localStorage` persistence + schema-validated JSON export/import backup.
  - `src/services/aiTutor.js` — Optional BYOK AI Coach client (direct user-supplied API key stored only in `localStorage`, strictly opt-in; app works 100% offline without it).
  - `src/components/` — Kid-friendly Learning Studio UI (Home/Skill Map, Diagnostic Quiz, Practice Session with Hint Ladder, Parent Progress Dashboard, Settings).

## Commands

```powershell
# Install dependencies
npm install

# Run unit tests (adaptive engine, curriculum generators, storage)
npm test

# Start local dev server
npm run dev

# Production build check
npm run build
```

## Multi-Agent Workflow

Follow the 5-stage sequential handoff tracked in `PLAN.md`:
1. **Explore & Spec (`Gemini / Antigravity`)** — Define curriculum scope, adaptive engine contract, and UX spec in `PLAN.md`.
2. **Architect & Edge Cases (`Claude`)** — Audit adaptive mastery math, spaced-repetition edge cases, parametric generator correctness, and child-privacy safeguards.
3. **Implement & Test (`ChatGPT / Codex`)** — Build Vite + React app, adaptive engine, 5-subject curriculum, tests, and 1-click launcher scripts.
4. **Edit & Polish (`Grok Build / Cursor`)** — Inline UI polish, visual/layout checks, and interactive smoke test.
5. **Cross-Review & Verify (`Claude` or `Antigravity`)** — Independent diff review, `npm test` + `npm run build` verification, and privacy/secret audit before pushing to GitHub.

## Privacy & Child Safety (PUBLIC REPO)

- This repository is **PUBLIC** on GitHub.
- **Never commit** personal/identifiable learner data (last names, school, email, addresses, real learning history JSONs) or any API keys / `.env` files.
- Keep all learner progress strictly in browser `localStorage` (and `.gitignore`'d local backup exports).
- Keep all prompts, hints, and feedback warm, encouraging, and age-appropriate for an 11-year-old.
