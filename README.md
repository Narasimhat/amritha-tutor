# Amritha's Adaptive Learning Studio

An **offline-first, adaptive local web tutoring app** built for an 11-year-old learner (Grade 5/6) covering **5 core subjects**:

- **Math** — Fractions & Decimals, Pre-Algebra & Equations, Word Problems & Ratios, Geometry & Measurement *(seeded parametric generators)*
- **Science** — Cells & Human Body, Forces & Energy, Earth & Space, Scientific Method
- **English** — Reading Comprehension, Grammar & Punctuation, Vocabulary & Roots, Creative Writing Studio *(self-check rubric)*
- **German** — Everyday Vocabulary, Articles (`der / die / das`), Verb Conjugation & Tenses, Short Reading & Sentences *(NFC + `ä/ae`, `ö/oe`, `ü/ue`, `ß/ss` tolerant)*
- **Coding & Logic** — Sequences & Loops, Conditionals & Booleans, Debugging & Trace Output, Logic Puzzles & Patterns *(seeded parametric generators, zero `eval`)*

## Mira learning and career mentor

Open **Mira → Roadmap** to enter interests, goals, a school topic, a practice focus and an assessment date. The grade bands are editable planning aids using the existing Grade 5/6 practice banks. Later stages are exploration prompts, not accredited curricula. **My week** suggests lessons from the adaptive engine. Pin a different skill using the day selector. Monthly project steps follow the selected project.

- **Careers** offers 30 offline role challenges. Choose Yes under Explore again to influence future suggestions.
- **Projects** includes five four-step projects. Save work at each milestone, then publish to the local portfolio.
- **Workshops** includes ten short activities with hints and self-checks. **Future** compares opportunities and deadlines entered by the family. Verify requirements with official sources.
- **Portfolio** stores text, certificates and attachments. Presentation mode displays all portfolio notes, including saved career reflections. Review before sharing the screen.
- **Journal** stays out of AI prompts and family reports. Anyone with access to this browser profile can read it. Local records are not encrypted at rest.
- **Parent & Settings** shows cumulative monthly snapshots. Download a passphrase-protected .mira archive here to move progress and the entire notebook to another device. Restore replaces both. Keep the passphrase separately. Existing JSON and QR transfers cover tutoring only and leave the notebook in place.

Mira uses local rules offline. Optional AI hints send the activity topic and prompt via Tutor Chat routing. Opting into AI in My week sends the typed question and up to three prior exchanges with that provider. Chat is temporary. Keep personal information out of messages.

## How It Adapts to Her Current Knowledge

1. **10-Question Diagnostic Check:** Quickly finds her starting comfort level per subject (`Tier 1 Explorer`, `Tier 2 Builder`, or `Tier 3 Challenger`) — never boring, never overwhelming.
2. **Adaptive Skill Mastery & Spaced Repetition:** Tracks mastery (`0–100%`), streaks, and review dates per skill. Three unassisted correct answers level a skill up; two consecutive misses gently step it down with worked explanations.
3. **2-Step Socratic Hint Ladder:** Every question includes two progressive hints and a clear worked explanation so mistakes turn into learning moments.
4. **Parent Dashboard & Portable Backups:** Track mastery across all 20 skills and export/import progress as `amritha-progress-YYYY-MM-DD.backup.json` when moving between computers.
5. **Interactive 4-Agent Learning Studio (v2 — Offline, Free Local Ollama, OR Cloud BYOK):**
   - **🧭 Concept Guide (`✨ Tutor Chat`) → Google Gemini (`gemini-2.5-flash`):** Explains any skill in her preferred style (`Visual & Diagrams`, `Stories & Analogies`, `Guided Steps`, or `Puzzles`) and automatically learns which style clicks best for her.
   - **💡 Socratic Misconception Coach (`🎯 Practice`) → Anthropic Claude (`claude-haiku-4-5`):** Diagnoses *why* she missed a question, logs recurring misconceptions locally, and lets her tap **"Try another teaching style"** without giving away the answer.
   - **🎯 Dynamic Curriculum Builder (`✨ Custom AI Quest`) → OpenAI (`gpt-4o-mini`):** Generates fresh, schema-validated practice questions woven around her interests and misconceptions.
   - **📊 Weekly Mentor (`⚙️ Parent & Settings`) → Grok / xAI (`grok-3-mini`):** Summarizes strengths, best teaching style, and fun next-week focus ideas.
   - **Smart Fallback:** Paste 1 to 4 keys once in Parent Settings (or enable **Free Local Ollama** on `127.0.0.1:11434`). Any unconfigured slot automatically falls back to another configured key, Ollama, or offline mode.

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
- Practice progress is saved in localStorage. Mira uses IndexedDB on the same browser origin. Clearing site data removes both. Keep encrypted backups outside the repository.
- Run `npm run scan` before committing to verify zero secrets, emails, or backup files are present.

## Developer Commands

```bash
npm install     # Install dependencies
npm test        # Run Vitest unit tests (including 500-seed generator sweeps)
npm run build   # Verify production build
npm run scan    # Privacy & secret scanner
npm run dev     # Start localhost-only dev server (127.0.0.1:5173)
```
