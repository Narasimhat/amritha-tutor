# Amritha's Adaptive Learning Studio

An **offline-first, adaptive local web tutoring app** built for an 11-year-old learner (Grade 5/6) covering **5 core subjects**:

- **Math** — Fractions & Decimals, Pre-Algebra & Equations, Word Problems & Ratios, Geometry & Measurement *(seeded parametric generators)*
- **Science** — Cells & Human Body, Forces & Energy, Earth & Space, Scientific Method
- **English** — Reading Comprehension, Grammar & Punctuation, Vocabulary & Roots, Creative Writing Studio *(self-check rubric)*
- **German** — Everyday Vocabulary, Articles (`der / die / das`), Verb Conjugation & Tenses, Short Reading & Sentences *(NFC + `ä/ae`, `ö/oe`, `ü/ue`, `ß/ss` tolerant)*
- **Coding & Logic** — Sequences & Loops, Conditionals & Booleans, Debugging & Trace Output, Logic Puzzles & Patterns *(seeded parametric generators, zero `eval`)*

## How It Adapts to Her Current Knowledge

1. **10-Question Diagnostic Check:** Quickly finds her starting comfort level per subject (`Tier 1 Explorer`, `Tier 2 Builder`, or `Tier 3 Challenger`) — never boring, never overwhelming.
2. **Adaptive Skill Mastery & Spaced Repetition:** Tracks mastery (`0–100%`), streaks, and review dates per skill. Three unassisted correct answers level a skill up; two consecutive misses gently step it down with worked explanations.
3. **2-Step Socratic Hint Ladder:** Every question includes two progressive hints and a clear worked explanation so mistakes turn into learning moments.
4. **Parent Dashboard & Portable Backups:** Track mastery across all 20 skills and export/import progress as `amritha-progress-YYYY-MM-DD.backup.json` when moving between computers.
5. **100% Offline + Optional BYOK AI Coach:** Works completely offline with no accounts or API keys. Parents can optionally enable a Socratic AI Coach (OpenAI, Anthropic, or Gemini) using their own key stored only in browser `localStorage`.

## Installing on Amritha's Computer (3 Minutes)

1. Install **Node.js LTS** (v18+ or v22+) from [nodejs.org](https://nodejs.org) (one-time setup).
2. Clone or download this repository onto her computer:
   ```bash
   git clone https://github.com/<your-username>/amritha-tutor.git
   cd amritha-tutor
   ```
3. **Windows:** Double-click **`Start_Amritha_Tutor.bat`**.  
   **macOS / Linux:** Run `./start_amritha_tutor.sh`.
   - On the first run, it automatically installs dependencies (`npm install`), builds the offline bundle, starts the local server on **`http://127.0.0.1:4173`** (localhost-only), and opens the app in her browser.

## Privacy & Safety Notice (Public Repository)

- **Never commit real learner backups** (`*.backup.json`, `amritha-progress-*.json`), `.env` files, API keys, or personal information (last name, school, email) to GitHub.
- All learner progress stays strictly inside the local browser (`localStorage`).
- Run `npm run scan` before committing to verify zero secrets, emails, or backup files are present.

## Developer Commands

```bash
npm install     # Install dependencies
npm test        # Run Vitest unit tests (including 500-seed generator sweeps)
npm run build   # Verify production build
npm run scan    # Privacy & secret scanner
npm run dev     # Start localhost-only dev server (127.0.0.1:5173)
```
