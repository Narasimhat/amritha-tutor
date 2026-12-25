import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(['.git', 'node_modules', 'dist', '.vite', 'backups', 'learner_data', 'progress_exports']);

const PATTERNS = [
  { name: 'OpenAI/Anthropic key prefix (sk-)', regex: /\bsk-[A-Za-z0-9_-]{12,}\b/g },
  { name: 'Google/Gemini API key prefix (AIza)', regex: /\bAIza[0-9A-Za-z_-]{16,}\b/g },
  { name: 'Email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g }
];

const findings = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full);

    if (entry.isFile() && (/^\.env(\..+)?$/i.test(entry.name) && entry.name !== '.env.example')) {
      findings.push({ file: rel, reason: 'Committed .env file' });
      continue;
    }
    if (entry.isFile() && (/\.backup\.json$/i.test(entry.name) || /\.profile\.json$/i.test(entry.name) || /^amritha-progress-.*\.json$/i.test(entry.name))) {
      findings.push({ file: rel, reason: 'Committed learner backup/profile JSON' });
      continue;
    }

    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.isFile()) {
      // Skip scanning this scanner script's own regex definitions
      if (rel.replace(/\\/g, '/') === 'scripts/scan-privacy.mjs') continue;
      const content = fs.readFileSync(full, 'utf8');
      for (const p of PATTERNS) {
        p.regex.lastIndex = 0;
        const match = p.regex.exec(content);
        if (match) {
          findings.push({ file: rel, reason: `${p.name} matched` });
        }
      }
    }
  }
}

walk(ROOT);

if (findings.length > 0) {
  console.error('PRIVACY/SECRET SCAN FAILED:');
  for (const f of findings) {
    console.error(`  - ${f.file}: ${f.reason}`);
  }
  process.exit(1);
}

console.log('PRIVACY/SECRET SCAN PASSED: 0 secrets, 0 emails, 0 .env or backup files found.');
