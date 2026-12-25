# PLAN.md — amritha-tutor

Active multi-agent task board and handoff log across
**Gemini/Antigravity → Claude → Codex → Grok Build/Cursor → Cross-Review**.

## Current Objective

- **Goal:** Build **Amritha's Adaptive Learning Studio** — a 1-click-launch local web tutoring app (Vite + React) covering **Math, Science, English, German, and Coding & Logic** for an 11-year-old, with diagnostic placement, adaptive skill mastery, spaced repetition, Socratic hints, parent dashboard, and optional BYOK AI tutor, ready to push to a public GitHub repo and install on her PC.
- **Branch:** `main` (bootstrap) → `feat/v1-adaptive-tutor` (implementation)
- **Success Criteria:**
  - [ ] All 5 subjects (`math`, `science`, `english`, `german`, `coding`) have >= 4 skills each (20+ skills total) across Difficulty Tiers 1, 2, and 3
  - [ ] Every question has 2 progressive hints + clear worked explanation + deterministic answer checking
  - [ ] Adaptive engine supports: diagnostic placement, mastery score (0–100), auto tier step-up/step-down, spaced-repetition review queue, and streak tracking
  - [ ] Works 100% offline in browser with `localStorage` persistence + JSON export/import backup
  - [ ] Optional BYOK AI Coach (OpenAI/Anthropic/Gemini key in `localStorage` only, never committed)
  - [ ] 1-click launchers (`Start_Amritha_Tutor.bat` & `start_amritha_tutor.sh`) + clear `README.md` install guide for her computer
  - [ ] Unit tests (`npm test`) and production build (`npm run build`) pass with 0 errors and 0 secrets/PII in repo

## Stage 1 — Explore & Spec (`Gemini / Antigravity`)

- **Proposed Curriculum Map (Age 11 / Grade 5–6, Tiers 1–3 per skill):**
  1. **Math:** Fractions & Decimals, Pre-Algebra & Equations, Word Problems & Ratios, Geometry (Area/Perimeter/Angles) — *parametric generators + curated word problems*
  2. **Science:** Cells & Human Body (Biology), Forces & Energy (Physics), Earth & Space, Scientific Method & Experiments
  3. **English:** Reading Comprehension, Grammar & Punctuation, Vocabulary & Roots, Creative Writing Prompts (self-check rubric + optional AI feedback)
  4. **German:** Everyday Vocabulary, Articles (`der/die/das`) & Cases, Verb Conjugation & Tenses, Short Reading & Sentence Building
  5. **Coding & Logic:** Sequences & Loops (Scratch/Python concepts), Conditionals & Booleans, Debugging & Trace Output, Logic Puzzles & Patterns
- **Adaptive Engine Contract (`src/engine/adaptiveEngine.js`):**
  - Per-skill state: `{ skillId, mastery: 0..100, tier: 1|2|3, streak: int, attempts: int, correct: int, hintsUsed: int, lastPracticedAt: ISO|null, nextReviewAt: ISO|null }`
  - **Diagnostic Mode:** 10 questions (2 per subject, starting at Tier 2; correct → sets subject skills to Tier 2 / mastery 55, wrong → Tier 1 / mastery 25; both correct → Tier 3 / mastery 75).
  - **Practice Update Rule:**
    - Correct (0 hints): `+12` mastery, `streak += 1`; if `streak >= 3` and `tier < 3`, promote `tier += 1`, reset streak.
    - Correct (with hints): `+6` mastery, `streak = 0`.
    - Incorrect: `-8` mastery (floor `0`), `streak = 0`; if 2 consecutive misses at `tier > 1`, demote `tier -= 1`.
    - Spaced repetition interval: based on mastery band (`<40`: 1 day, `40–69`: 3 days, `70–89`: 7 days, `>=90`: 14 days).
  - **Next-Skill Recommender:** prioritizes due spaced-repetition reviews first, then lowest-mastery active skill, then unstarted skills.
- **UI & Visual Direction:**
  - Warm, bright, playful-yet-clean studio aesthetic (soft cream canvas, distinct subject accent colors, clear readable sans-serif typography, large click targets, zero clutter).
  - 5 top-level views: **Home / Today's Quest**, **Diagnostic Check**, **Practice Session**, **Skill Map**, **Parent Dashboard & Settings**.

## Stage 2 — Architecture & Edge Cases (`Claude`)

- **Design Decisions:**
  - Pending Stage 2 audit by Claude (`invoke-stage.ps1 -Stage 2`).
- **Edge Cases / Risks to Watch:**
  - Fractional/equivalent answers in Math (e.g. `1/2` vs `0.5` vs `2/4`), case/whitespace/umlaut tolerance in German (`ä/ae`, `ß/ss`), deterministic seeding for tests, corrupted `localStorage` recovery, safe browser-side BYOK CORS/error handling.

## Stage 3 — Implementation Checklist (`ChatGPT / Codex`)

- [ ] Scaffold Vite + React + Vitest project (`package.json`, `vite.config.js`, `index.html`, `src/`)
- [ ] Implement `src/engine/adaptiveEngine.js` + `src/storage/profileStore.js` + unit tests
- [ ] Implement all 5 curriculum modules (`src/curriculum/{math,science,english,german,coding}.js`) + answer normalizer + unit tests
- [ ] Implement UI (`App.jsx` + views/components + optional `aiTutor.js` + responsive clean CSS)
- [ ] Add `Start_Amritha_Tutor.bat`, `start_amritha_tutor.sh`, and clear `README.md`
- [ ] Verify `npm test` and `npm run build` pass

## Stage 4 — Interactive Review & Polish (`Grok Build / Cursor`)

- [ ] Visual layout & responsiveness check
- [ ] Smoke test diagnostic, practice, hints, parent dashboard, export/import

## Stage 5 — Cross-Model Audit & Final Verification (`Claude` or `Antigravity`)

- [ ] Independent review of git diff (`npm test` + `npm run build`)
- [ ] Privacy & secret scan (0 PII, 0 API keys)
- [ ] Create public GitHub repo and push `main`

## Stage Handoff Log

| Date | Stage | Tool | Scope / Files | Summary | Next Tool |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-26 | Stage 1 (Spec) | Antigravity | `AGENTS.md`, `CLAUDE.md`, `PLAN.md`, `.gitignore` | Bootstrapped `amritha-tutor` repo and drafted 5-subject adaptive tutoring spec, engine contract, and public-repo privacy rules. | Claude (Stage 2 architecture & edge-case audit) |
