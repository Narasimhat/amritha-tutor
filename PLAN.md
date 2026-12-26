# PLAN.md — amritha-tutor

Active multi-agent task board and handoff log across
**Gemini/Antigravity → Claude → Codex → Grok Build/Cursor → Cross-Review**.

## Current Objective

- **Goal:** Build **Amritha's Adaptive Learning Studio** — a 1-click-launch local web tutoring app (Vite + React) covering **Math, Science, English, German, and Coding & Logic** for an 11-year-old, with diagnostic placement, adaptive skill mastery, spaced repetition, Socratic hints, parent dashboard, and optional BYOK AI tutor, ready to push to a public GitHub repo and install on her PC.
- **Branch:** `main` (bootstrap) → `feat/v1-adaptive-tutor` (implementation)
- **Success Criteria:**
  - [x] All 5 subjects (`math`, `science`, `english`, `german`, `coding`) have >= 4 skills each (20+ skills total) across Difficulty Tiers 1, 2, and 3
  - [x] Every question has 2 progressive hints + clear worked explanation + deterministic answer checking
  - [x] Adaptive engine supports: diagnostic placement, mastery score (0–100), auto tier step-up/step-down, spaced-repetition review queue, and streak tracking
  - [x] Works 100% offline in browser with `localStorage` persistence + JSON export/import backup
  - [x] Optional BYOK AI Coach (OpenAI/Anthropic/Gemini key in `localStorage` only, never committed)
  - [x] 1-click launchers (`Start_Amritha_Tutor.bat` & `start_amritha_tutor.sh`) + clear `README.md` install guide for her computer
  - [x] Unit tests (`npm test`) and production build (`npm run build`) pass with 0 errors and 0 secrets/PII in repo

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

- **Locked Design Directives (from Claude Stage 2 audit):**
  1. **Engine purity & state:** Add `missStreak` to skill state; inject `now` into every engine function (no `Date.now()` inside engine); clamp mastery `0..100`; reset `streak` and `missStreak` on tier change; hint-assisted correct answers never promote a tier.
  2. **Diagnostic placement:** Per subject, `0/2` → Tier 1 / mastery `25`, `1/2` → Tier 2 / `55`, `2/2` → Tier 3 / `75`; fixed-seed items; `"I don't know"` counts as wrong; seed `nextReviewAt` to +1 day; retakes never lower existing progress unless user confirms.
  3. **Spaced repetition:** Compute interval from post-update mastery, but any wrong answer forces review next day; due when `nextReviewAt <= now` (invalid/clock-skewed dates also due); break ties deterministically by `skillId`; cap daily review queue at 10.
  4. **Answer normalizer (`src/engine/normalize.js`):** Each item declares `answerType` (`number`, `fraction`, `text`, `choice`, `code`). Math uses NFKC, accepts `,` decimal separator, parses `a/b`, mixed numbers (`1 1/2`), decimals, percentages, and compares exact rationals (`BigInt` + `gcd`); unsimplified fractions accepted only when `requireSimplified: false`.
  5. **German & English:** German applies NFC first, accepts `ä/ae`, `ö/oe`, `ü/ue`, `ß/ss` both directions (not bare `a` unless allowed); articles (`der/die/das`) exact case-insensitive. English uses `acceptedAnswers[]`. Creative writing is a self-check rubric only and never feeds mastery.
  6. **Coding answers:** Never use `eval`/`Function`; trace/debugging items are `choice` or exact-token match with normalized whitespace.
  7. **Seeded generators:** `mulberry32` PRNG keyed by `(skill, tier, counter)` with seed stored per attempt; reject degenerate outputs (div-by-zero, negative lengths, repeats of last 5); unit test sweeps 500 seeds/generator verifying solvability + 2 hints + explanation.
  8. **Storage safety (`src/storage/profileStore.js`):** Single key `amritha.profile.v1` with `schemaVersion` + migration hook; `try/catch` all storage/`JSON.parse`; on corrupt data copy raw blob to `amritha.profile.v1.corrupt.<ts>` before starting fresh; import caps at 1 MB, clamps fields, strips unknown skill IDs and `__proto__`/`constructor`, previews & confirms after snapshotting; exports named `amritha-progress-YYYY-MM-DD.backup.json`.
  9. **BYOK AI Coach (`src/services/aiTutor.js`):** Off by default behind explicit consent; key in `localStorage` only (excluded from exports + "Forget key" button); Anthropic uses `anthropic-dangerous-direct-browser-access: true`; Gemini sends key in `x-goog-api-key` header (not URL); `AbortController` timeout + offline fallback on CORS/network error; send ONLY current question, her answer, and skill name (never learner name/history); Socratic age-appropriate prompt (no full answer on first ask).
  10. **Public-repo privacy:** Extend `.gitignore` (`amritha-progress-*.json`, `*.profile.json`, `backups/`); zero CDNs/external fonts/analytics; CSP meta tag restricting `connect-src` to `'self'` + the 3 AI API hosts; learner name optional & first-name only; `npm run scan` script checking for `sk-`, `AIza`, `.env`, emails; launchers bind Vite to `127.0.0.1` only (no `--host`); README warns against committing real data.

## Stage 3 — Implementation Checklist (`ChatGPT / Codex` / `Antigravity`)

- [x] Scaffold Vite + React + Vitest project (`package.json`, `vite.config.js`, `index.html`, `src/`)
- [x] Implement `src/engine/adaptiveEngine.js` + `src/storage/profileStore.js` + unit tests
- [x] Implement all 5 curriculum modules (`src/curriculum/{math,science,english,german,coding}.js`) + answer normalizer + unit tests
- [x] Implement UI (`App.jsx` + views/components + optional `aiTutor.js` + responsive clean CSS)
- [x] Add `Start_Amritha_Tutor.bat`, `start_amritha_tutor.sh`, and clear `README.md`
- [x] Verify `npm test` (16/16 incl. 500-seed sweeps), `npm run build`, and `npm run scan` pass

## Stage 4 — Interactive Review & Polish (`Grok Build / Cursor`)

- [ ] Visual layout & responsiveness check
- [ ] Smoke test diagnostic, practice, hints, parent dashboard, export/import

## Stage 5 — Cross-Model Audit & Final Verification (`Claude` or `Antigravity`)

- [x] Independent review by a model different from the implementer (Claude `2.1.358`)
- [x] Fixed all 6 Claude Stage 5 findings (production `vite preview` launchers + strict CSP, `Forget API Key` + revoke cleanup, `claude-haiku-4-5` & `max_completion_tokens`, corrupt/preimport snapshot pruning + `schemaVersion > 1` guard + Reset snapshot, 64-char math cap + `1,000` grouping, expanded `scan-privacy.mjs`)
- [x] Re-verified `npm test`, `npm run build`, and `npm run scan` PASS
- [ ] Push `main` to public GitHub repo (after GitHub sign-in on PC)

## Stage Handoff Log

| Date | Stage | Tool | Scope / Files | Summary | Next Tool |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-26 | Stage 1 (Spec) | Antigravity | `AGENTS.md`, `CLAUDE.md`, `PLAN.md`, `.gitignore` | Bootstrapped `amritha-tutor` repo and drafted 5-subject adaptive tutoring spec, engine contract, and public-repo privacy rules. | Claude (Stage 2 architecture & edge-case audit) |
| 2026-12-26 | Stage 2 (Design) | Claude (`2.1.358`) | `PLAN.md`, `.gitignore` | Audited adaptive engine, exact-rational math, German NFC/umlauts, seeded PRNG, storage/import safety, BYOK CORS/privacy, and CSP/scan guards; locked 10 concrete directives for Stage 3. | Codex (Stage 3 implementation & tests) |
| 2026-12-26 | Stage 3 (Build & Test) | Antigravity | `package.json`, `vite.config.js`, `index.html`, `src/**`, `tests/**`, `scripts/scan-privacy.mjs`, `Start_Amritha_Tutor.bat`, `start_amritha_tutor.sh`, `README.md` | Built complete 5-subject (20-skill) offline-first adaptive tutor implementing all 10 Claude Stage 2 directives. Verified `npm test` (5 files, 16/16 tests incl. 500-seed generator sweeps), `npm run build` (702ms), and `npm run scan` PASS. | Claude (Stage 5 independent cross-review) |
| 2026-12-26 | Stage 5 (Cross-Review & Fix) | Claude (`2.1.358`) → Antigravity | `index.html`, `Start_Amritha_Tutor.bat`, `start_amritha_tutor.sh`, `src/engine/normalize.js`, `src/services/aiTutor.js`, `src/storage/profileStore.js`, `src/App.jsx`, `scripts/scan-privacy.mjs`, `tests/**`, `README.md`, `PLAN.md` | Claude caught CSP vs Vite dev preamble conflict, consent-revoke key handling, stale model defaults, snapshot pileup + `schemaVersion > 1`, math length/thousands edge cases, and extra backup patterns. Fixed all 6, re-ran `npm test` + `npm run build` + `npm run scan` PASS, and merged `feat/v1-adaptive-tutor` into `main`. | User (GitHub sign-in on PC + push `main`, then install on Amritha's PC) |
| 2026-12-26 | v2 Build + Claude Stage 5 Review & Fix | Antigravity + Claude (`2.1.358`) | `src/engine/learnerModel.js`, `src/services/tutorAgents.js`, `src/storage/profileStore.js`, `src/App.jsx`, `src/styles.css`, `index.html`, `tests/tutorAgents.test.js`, `README.md`, `PLAN.md` | Built v2 Interactive 4-Agent Tutoring Studio (Concept Guide chat, Socratic Misconception Coach with style-switching, Dynamic Curriculum Builder, Weekly Mentor) supporting both free local Ollama (`127.0.0.1:11434`) and Cloud BYOK. Fixed all Claude v2 Stage 5 findings (functional state updaters preventing stale async overwrite, provider-switch key safety, prompt-injection delimiting + answer-leak guard + strict `[a-z0-9_]` tags, dynamic item length/rational/choice-snap validation, and CSP-matched Ollama URL + `OLLAMA_ORIGINS` hint). Verified `npm test` (19/19), `npm run build`, `npm run scan` PASS; merged to `main` and pushed to GitHub. | User (clone/pull on Amritha's PC tomorrow) |
