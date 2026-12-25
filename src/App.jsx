import React, { useMemo, useState } from 'react';
import {
  ALL_SKILLS,
  ALL_SKILL_IDS,
  SKILL_MAP,
  SUBJECTS,
  SUBJECT_SKILL_MAP,
  getDiagnosticItems,
  getItemForSkill
} from './curriculum/index.js';
import {
  applyDiagnosticResults,
  createInitialProfile,
  getDueReviewQueue,
  recommendNextSkills,
  recordAttempt
} from './engine/adaptiveEngine.js';
import { checkAnswer } from './engine/normalize.js';
import {
  buildExportBackup,
  forgetAiKey,
  loadAiSettings,
  loadProfile,
  parseImportBackup,
  saveAiSettings,
  saveProfile,
  snapshotCurrentProfile
} from './storage/profileStore.js';
import { askAiCoach } from './services/aiTutor.js';

const TIER_LABELS = { 1: 'Tier 1 · Explorer', 2: 'Tier 2 · Builder', 3: 'Tier 3 · Challenger' };

export default function App() {
  const initialLoad = useMemo(() => loadProfile(ALL_SKILL_IDS), []);
  const [profile, setProfile] = useState(initialLoad.profile);
  const [corruptNotice, setCorruptNotice] = useState(initialLoad.recoveredFromCorrupt);
  const [aiSettings, setAiSettings] = useState(() => loadAiSettings());
  const [tab, setTab] = useState('home'); // home | diagnostic | practice | skills | parent

  // Practice session state
  const [activeSkillId, setActiveSkillId] = useState('math.fractions');
  const [recentPrompts, setRecentPrompts] = useState([]);
  const [currentItem, setCurrentItem] = useState(null);
  const [userInput, setUserInput] = useState('');
  const [hintsShown, setHintsShown] = useState(0);
  const [attemptResult, setAttemptResult] = useState(null);
  const [rubricChecks, setRubricChecks] = useState({});
  const [aiReply, setAiReply] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Diagnostic state
  const diagnosticItems = useMemo(() => getDiagnosticItems(), []);
  const [diagIdx, setDiagIdx] = useState(0);
  const [diagInput, setDiagInput] = useState('');
  const [diagResults, setDiagResults] = useState([]);
  const [diagOverwriteConfirm, setDiagOverwriteConfirm] = useState(false);

  // Parent import preview state
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState('');
  const [statusBanner, setStatusBanner] = useState('');

  const now = new Date();
  const dueReviews = useMemo(() => getDueReviewQueue(profile, now), [profile]);
  const recommendedSkills = useMemo(() => recommendNextSkills(profile, now, 3), [profile]);

  function commitProfile(nextProfile) {
    setProfile(nextProfile);
    saveProfile(nextProfile);
  }

  function startPractice(skillId, sourceProfile = profile) {
    const state = sourceProfile.skills[skillId];
    const item = getItemForSkill(skillId, state.tier, state.counter, recentPrompts);
    setActiveSkillId(skillId);
    setCurrentItem(item);
    setRecentPrompts((prev) => [...prev.slice(-4), item.prompt]);
    setUserInput('');
    setHintsShown(0);
    setAttemptResult(null);
    setRubricChecks({});
    setAiReply(null);
    setTab('practice');
  }

  function submitPracticeAnswer(e) {
    if (e) e.preventDefault();
    if (!currentItem || attemptResult) return;

    if (currentItem.isRubricOnly) {
      const next = recordAttempt(
        profile,
        { skillId: activeSkillId, isCorrect: true, hintsUsed: 0, seed: currentItem.seed, isRubricOnly: true },
        new Date()
      );
      commitProfile(next);
      setAttemptResult({
        isCorrect: true,
        feedbackCode: 'rubric_complete',
        explanation: currentItem.explanation
      });
      return;
    }

    const graded = checkAnswer(currentItem, userInput);
    if (graded.feedbackCode === 'needs_simplification') {
      setAttemptResult({
        isCorrect: false,
        needsSimplification: true,
        feedbackCode: 'needs_simplification',
        explanation: 'Your value is equivalent! Try simplifying the fraction to lowest terms and submit again.'
      });
      return;
    }

    const next = recordAttempt(
      profile,
      {
        skillId: activeSkillId,
        isCorrect: graded.isCorrect,
        hintsUsed: hintsShown,
        seed: currentItem.seed
      },
      new Date()
    );
    commitProfile(next);
    setAttemptResult({
      ...graded,
      explanation: currentItem.explanation,
      expectedAnswer: currentItem.answer
    });
  }

  async function requestAiHint() {
    if (!currentItem || !aiSettings.enabled || !aiSettings.apiKey) return;
    setAiLoading(true);
    setAiReply(null);
    const res = await askAiCoach({
      provider: aiSettings.provider,
      apiKey: aiSettings.apiKey,
      model: aiSettings.model,
      skillTitle: SKILL_MAP[activeSkillId]?.title || activeSkillId,
      questionPrompt: currentItem.prompt,
      learnerAnswer: userInput
    });
    setAiLoading(false);
    setAiReply(res.ok ? res.text : res.message);
  }

  function startDiagnostic() {
    setDiagIdx(0);
    setDiagInput('');
    setDiagResults([]);
    setDiagOverwriteConfirm(false);
    setTab('diagnostic');
  }

  function submitDiagnosticStep({ dontKnow = false } = {}) {
    const item = diagnosticItems[diagIdx];
    const graded = dontKnow ? { isCorrect: false } : checkAnswer(item, diagInput);
    const updated = [
      ...diagResults,
      {
        subjectId: item.subjectId,
        skillId: item.skillId,
        isCorrect: graded.isCorrect,
        dontKnow
      }
    ];
    setDiagResults(updated);
    setDiagInput('');

    if (diagIdx + 1 < diagnosticItems.length) {
      setDiagIdx(diagIdx + 1);
    } else {
      const next = applyDiagnosticResults(profile, SUBJECT_SKILL_MAP, updated, new Date(), {
        confirmOverwrite: diagOverwriteConfirm
      });
      commitProfile(next);
      setStatusBanner('Diagnostic complete! Your skill tiers are now personalized.');
      setTab('home');
    }
  }

  function handleExport() {
    const { filename, json } = buildExportBackup(profile, new Date());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setStatusBanner(`Exported backup: ${filename}`);
  }

  function handleImportFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    setImportPreview(null);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportBackup(String(reader.result || ''), ALL_SKILL_IDS);
      if (!parsed.ok) {
        setImportError(parsed.error);
      } else {
        setImportPreview(parsed);
      }
    };
    reader.readAsText(file);
  }

  function confirmImportReplace() {
    if (!importPreview?.ok) return;
    snapshotCurrentProfile();
    commitProfile(importPreview.profile);
    setImportPreview(null);
    setStatusBanner('Progress backup restored (previous profile snapshotted safely in localStorage).');
  }

  function updateAiConfig(patch) {
    const next = { ...aiSettings, ...patch };
    if (!next.consentAccepted) {
      next.enabled = false;
      next.apiKey = '';
      forgetAiKey();
      setAiSettings(next);
      return;
    }
    setAiSettings(next);
    saveAiSettings(next);
  }

  const displayName = profile.learnerName || 'Explorer';
  const activeSkillMeta = SKILL_MAP[activeSkillId];
  const activeSkillState = profile.skills[activeSkillId];
  const activeSubjectMeta = SUBJECTS.find((s) => s.id === activeSkillMeta?.subjectId);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-badge">★</span>
          <div>
            <h1>{displayName}&apos;s Learning Studio</h1>
            <p className="subtitle">Adaptive Practice · Math · Science · English · German · Coding</p>
          </div>
        </div>
        <div className="stars-pill" aria-label="Total stars earned">
          <span>⭐ {profile.totalStars} Stars</span>
        </div>
      </header>

      <nav className="nav-tabs" aria-label="Main navigation">
        <button className={tab === 'home' ? 'active' : ''} onClick={() => setTab('home')}>🏠 Today&apos;s Quest</button>
        <button className={tab === 'diagnostic' ? 'active' : ''} onClick={startDiagnostic}>🧭 Skill Check</button>
        <button className={tab === 'practice' ? 'active' : ''} onClick={() => currentItem ? setTab('practice') : startPractice(recommendedSkills[0]?.skillId || 'math.fractions')}>🎯 Practice</button>
        <button className={tab === 'skills' ? 'active' : ''} onClick={() => setTab('skills')}>🗺️ Skill Map</button>
        <button className={tab === 'parent' ? 'active' : ''} onClick={() => setTab('parent')}>⚙️ Parent &amp; Settings</button>
      </nav>

      {corruptNotice && (
        <div className="banner warn">
          Previous browser data looked corrupted, so we backed it up safely in localStorage and started a clean profile.
          <button className="link-btn" onClick={() => setCorruptNotice(false)}>Dismiss</button>
        </div>
      )}

      {statusBanner && (
        <div className="banner info">
          {statusBanner}
          <button className="link-btn" onClick={() => setStatusBanner('')}>Dismiss</button>
        </div>
      )}

      <main className="main-content">
        {tab === 'home' && (
          <section className="stack">
            {!profile.diagnosticCompleted && (
              <div className="card hero-card">
                <h2>Welcome, {displayName}! Ready for a quick 10-question Skill Check?</h2>
                <p>
                  This 3-minute check finds your comfort level across Math, Science, English, German, and Coding so
                  every practice quest is just the right challenge.
                </p>
                <button className="btn primary" onClick={startDiagnostic}>Start 10-Question Skill Check</button>
              </div>
            )}

            <div className="card">
              <div className="section-head">
                <h2>Recommended Next Quests</h2>
                <span className="pill">{dueReviews.length} review{dueReviews.length === 1 ? '' : 's'} due</span>
              </div>
              <div className="grid-3">
                {recommendedSkills.map((sk) => {
                  const meta = SKILL_MAP[sk.skillId];
                  const subj = SUBJECTS.find((s) => s.id === meta.subjectId);
                  return (
                    <div key={sk.skillId} className="quest-card" style={{ borderTopColor: subj.accent }}>
                      <div className="quest-subj">{subj.icon} {subj.title}</div>
                      <h3>{meta.title}</h3>
                      <p className="muted">{meta.summary}</p>
                      <div className="meta-row">
                        <span className="tier-tag">{TIER_LABELS[sk.tier]}</span>
                        <span>{sk.mastery}% mastery</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${sk.mastery}%`, background: subj.accent }} />
                      </div>
                      <button className="btn primary full" onClick={() => startPractice(sk.skillId)}>Practice Now</button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <h2>Explore by Subject</h2>
              <div className="grid-5">
                {SUBJECTS.map((subj) => {
                  const ids = SUBJECT_SKILL_MAP[subj.id];
                  const avg = Math.round(ids.reduce((acc, id) => acc + profile.skills[id].mastery, 0) / ids.length);
                  return (
                    <button
                      key={subj.id}
                      className="subject-tile"
                      style={{ background: subj.soft, borderColor: subj.accent }}
                      onClick={() => startPractice(ids[0])}
                    >
                      <span className="subj-icon">{subj.icon}</span>
                      <strong>{subj.title}</strong>
                      <span className="muted small">{avg}% avg mastery</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {tab === 'diagnostic' && (
          <section className="card practice-card">
            <div className="section-head">
              <h2>🧭 10-Question Skill Check ({diagIdx + 1} / {diagnosticItems.length})</h2>
              <span className="pill">{SUBJECTS.find((s) => s.id === diagnosticItems[diagIdx].subjectId)?.title}</span>
            </div>

            {profile.diagnosticCompleted && diagIdx === 0 && (
              <label className="checkbox-row warn-box">
                <input
                  type="checkbox"
                  checked={diagOverwriteConfirm}
                  onChange={(e) => setDiagOverwriteConfirm(e.target.checked)}
                />
                Allow this retake to lower my existing mastery scores (leave unchecked to keep higher progress).
              </label>
            )}

            <pre className="question-prompt">{diagnosticItems[diagIdx].prompt}</pre>

            {diagnosticItems[diagIdx].choices ? (
              <div className="choices-list">
                {diagnosticItems[diagIdx].choices.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className={`choice-btn ${diagInput === ch ? 'selected' : ''}`}
                    onClick={() => setDiagInput(ch)}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            ) : (
              <input
                className="answer-input"
                type="text"
                value={diagInput}
                onChange={(e) => setDiagInput(e.target.value)}
                placeholder="Type your answer..."
              />
            )}

            <div className="action-row">
              <button className="btn primary" disabled={!diagInput.trim()} onClick={() => submitDiagnosticStep({ dontKnow: false })}>
                Submit &amp; Next
              </button>
              <button className="btn ghost" onClick={() => submitDiagnosticStep({ dontKnow: true })}>
                I don&apos;t know yet
              </button>
            </div>
          </section>
        )}

        {tab === 'practice' && currentItem && (
          <section className="card practice-card">
            <div className="section-head">
              <div>
                <span className="quest-subj">{activeSubjectMeta?.icon} {activeSubjectMeta?.title}</span>
                <h2>{activeSkillMeta?.title}</h2>
              </div>
              <div className="meta-badges">
                <span className="tier-tag">{TIER_LABELS[activeSkillState.tier]}</span>
                <span className="pill">Mastery: {activeSkillState.mastery}%</span>
                <span className="pill">Streak: {activeSkillState.streak}</span>
              </div>
            </div>

            <pre className="question-prompt">{currentItem.prompt}</pre>

            {currentItem.isRubricOnly ? (
              <div className="stack">
                <textarea
                  className="writing-box"
                  rows={5}
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="Write your paragraph here..."
                />
                <div className="rubric-box">
                  <strong>Self-Check Rubric (practice only — earns 1 star, never lowers mastery):</strong>
                  {currentItem.rubricChecklist.map((line, i) => (
                    <label key={i} className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={Boolean(rubricChecks[i])}
                        onChange={(e) => setRubricChecks((prev) => ({ ...prev, [i]: e.target.checked }))}
                      />
                      {line}
                    </label>
                  ))}
                </div>
                {!attemptResult && (
                  <button className="btn primary" disabled={!userInput.trim()} onClick={submitPracticeAnswer}>
                    Complete Writing Studio (+1 ⭐)
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={submitPracticeAnswer} className="stack">
                {currentItem.choices ? (
                  <div className="choices-list">
                    {currentItem.choices.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        disabled={Boolean(attemptResult && !attemptResult.needsSimplification)}
                        className={`choice-btn ${userInput === ch ? 'selected' : ''}`}
                        onClick={() => setUserInput(ch)}
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    className="answer-input"
                    type="text"
                    disabled={Boolean(attemptResult && !attemptResult.needsSimplification)}
                    value={userInput}
                    onChange={(e) => {
                      setUserInput(e.target.value);
                      if (attemptResult?.needsSimplification) setAttemptResult(null);
                    }}
                    placeholder="Type your answer..."
                  />
                )}

                <div className="action-row">
                  {(!attemptResult || attemptResult.needsSimplification) && (
                    <button type="submit" className="btn primary" disabled={!userInput.trim()}>
                      Check Answer
                    </button>
                  )}
                  {hintsShown < currentItem.hints.length && !attemptResult && (
                    <button type="button" className="btn secondary" onClick={() => setHintsShown((h) => h + 1)}>
                      💡 Show Hint {hintsShown + 1} of {currentItem.hints.length}
                    </button>
                  )}
                  {aiSettings.enabled && aiSettings.apiKey && (
                    <button type="button" className="btn ghost" disabled={aiLoading} onClick={requestAiHint}>
                      {aiLoading ? 'Asking AI Coach...' : '🤖 Ask AI Coach (Socratic Hint)'}
                    </button>
                  )}
                </div>
              </form>
            )}

            {hintsShown > 0 && (
              <div className="hint-ladder">
                {currentItem.hints.slice(0, hintsShown).map((hint, idx) => (
                  <div key={idx} className="hint-box">
                    <strong>Hint {idx + 1}:</strong> {hint}
                  </div>
                ))}
              </div>
            )}

            {aiReply && (
              <div className="ai-box">
                <strong>🤖 AI Coach:</strong> {aiReply}
              </div>
            )}

            {attemptResult && (
              <div className={`feedback-box ${attemptResult.isCorrect ? 'ok' : 'retry'}`}>
                <strong>
                  {attemptResult.isCorrect
                    ? '🌟 Awesome work!'
                    : attemptResult.needsSimplification
                      ? '✨ Almost there — simplify your fraction!'
                      : `💭 Good try! Expected answer: ${attemptResult.expectedAnswer}`}
                </strong>
                <p>{attemptResult.explanation}</p>
                {!attemptResult.needsSimplification && (
                  <button className="btn primary" onClick={() => startPractice(activeSkillId, profile)}>
                    Next Question →
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {tab === 'skills' && (
          <section className="stack">
            {SUBJECTS.map((subj) => (
              <div key={subj.id} className="card">
                <h2>{subj.icon} {subj.title}</h2>
                <div className="grid-2">
                  {SUBJECT_SKILL_MAP[subj.id].map((skillId) => {
                    const meta = SKILL_MAP[skillId];
                    const sk = profile.skills[skillId];
                    return (
                      <div key={skillId} className="skill-row">
                        <div>
                          <strong>{meta.title}</strong>
                          <p className="muted small">{meta.summary}</p>
                          <span className="tier-tag">{TIER_LABELS[sk.tier]}</span>
                          <span className="muted small"> · {sk.mastery}% · {sk.attempts} tries</span>
                        </div>
                        <button className="btn secondary" onClick={() => startPractice(skillId)}>Practice</button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        )}

        {tab === 'parent' && (
          <section className="stack">
            <div className="card">
              <h2>📊 Parent Progress Summary</h2>
              <p className="muted">
                All progress is stored locally in this browser (<code>amritha.profile.v1</code>). Nothing is sent to any server.
              </p>
              <div className="form-inline">
                <label>
                  First Name (optional):
                  <input
                    type="text"
                    maxLength={24}
                    value={profile.learnerName}
                    onChange={(e) => commitProfile({ ...profile, learnerName: e.target.value.split(/\s+/)[0] })}
                    placeholder="Amritha"
                  />
                </label>
              </div>
              <div className="grid-5">
                {SUBJECTS.map((subj) => {
                  const ids = SUBJECT_SKILL_MAP[subj.id];
                  const avg = Math.round(ids.reduce((a, id) => a + profile.skills[id].mastery, 0) / ids.length);
                  const attempts = ids.reduce((a, id) => a + profile.skills[id].attempts, 0);
                  return (
                    <div key={subj.id} className="stat-box">
                      <div>{subj.icon} {subj.title}</div>
                      <strong>{avg}%</strong>
                      <span className="muted small">{attempts} attempts</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <h2>💾 Backup &amp; Move Between Computers</h2>
              <div className="action-row">
                <button className="btn primary" onClick={handleExport}>Export Progress Backup (.json)</button>
                <label className="btn secondary file-btn">
                  Import Backup (.json)
                  <input type="file" accept=".json,application/json" onChange={handleImportFile} hidden />
                </label>
                <button
                  className="btn ghost"
                  onClick={() => {
                    if (window.confirm('Reset all local progress? Export a backup first if you want to keep it.')) {
                      snapshotCurrentProfile();
                      commitProfile(createInitialProfile(ALL_SKILL_IDS, profile.learnerName));
                      setStatusBanner('Progress reset (previous state snapshotted in localStorage).');
                    }
                  }}
                >
                  Reset Progress
                </button>
              </div>
              {importError && <p className="error-text">{importError}</p>}
              {importPreview?.ok && (
                <div className="warn-box">
                  <strong>Import Preview:</strong> Name: {importPreview.summary.learnerName} · Practiced skills:{' '}
                  {importPreview.summary.practicedSkills} · Stars: {importPreview.summary.totalStars}
                  <div className="action-row">
                    <button className="btn primary" onClick={confirmImportReplace}>Confirm &amp; Restore Backup</button>
                    <button className="btn ghost" onClick={() => setImportPreview(null)}>Cancel</button>
                  </div>
                </div>
              )}
            </div>

            <div className="card">
              <h2>🤖 Optional BYOK AI Coach (Off by Default)</h2>
              <p className="muted small">
                The app works 100% offline without any API key. If enabled, your key stays strictly in this browser&apos;s
                localStorage (never included in backups) and only sends the current question, attempt, and skill title—never
                the learner&apos;s name or history.
              </p>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={aiSettings.consentAccepted}
                  onChange={(e) => updateAiConfig({ consentAccepted: e.target.checked, enabled: e.target.checked })}
                />
                Parent consent: I understand questions will be sent directly from this browser to my chosen AI provider.
              </label>

              {aiSettings.consentAccepted && (
                <div className="stack">
                  <div className="grid-3">
                    <label>
                      Provider
                      <select value={aiSettings.provider} onChange={(e) => updateAiConfig({ provider: e.target.value })}>
                        <option value="openai">OpenAI</option>
                        <option value="anthropic">Anthropic (Claude)</option>
                        <option value="gemini">Google Gemini</option>
                      </select>
                    </label>
                    <label>
                      API Key (localStorage only)
                      <input
                        type="password"
                        value={aiSettings.apiKey}
                        onChange={(e) => updateAiConfig({ apiKey: e.target.value })}
                        placeholder="Paste key..."
                      />
                    </label>
                    <label>
                      Model (optional)
                      <input
                        type="text"
                        value={aiSettings.model}
                        onChange={(e) => updateAiConfig({ model: e.target.value })}
                        placeholder="Default fast model"
                      />
                    </label>
                  </div>
                </div>
              )}
              {(aiSettings.consentAccepted || aiSettings.apiKey) && (
                <div className="action-row">
                  <button
                    className="btn ghost"
                    onClick={() => {
                      forgetAiKey();
                      setAiSettings({ enabled: false, consentAccepted: false, provider: 'openai', apiKey: '', model: '' });
                      setStatusBanner('AI API key forgotten and removed from localStorage.');
                    }}
                  >
                    🗑️ Forget API Key
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
