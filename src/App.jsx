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
import {
  TEACHING_STYLES,
  createInitialLearnerModel,
  getAlternativeStyle,
  recordMisconception,
  recordStyleFeedback
} from './engine/learnerModel.js';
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
import {
  OLLAMA_DEFAULT_MODEL,
  OLLAMA_DEFAULT_URL,
  runConceptGuide,
  runCurriculumBuilder,
  runMentorSummary,
  runSocraticCoach
} from './services/tutorAgents.js';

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
  const [activeCoachStyle, setActiveCoachStyle] = useState(null);
  const [builderLoading, setBuilderLoading] = useState(false);

  // Interactive Concept Guide (Agent 1) state
  const [guideSkillId, setGuideSkillId] = useState('math.fractions');
  const [guideStyleId, setGuideStyleId] = useState(null);
  const [guideMessages, setGuideMessages] = useState([]);
  const [guideInput, setGuideInput] = useState('');
  const [guideLoading, setGuideLoading] = useState(false);

  // Parent Mentor Brief (Agent 4) state
  const [mentorBrief, setMentorBrief] = useState(null);
  const [mentorLoading, setMentorLoading] = useState(false);
  const [interestsDraft, setInterestsDraft] = useState('');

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

  function commitProfile(nextOrUpdater) {
    setProfile((prev) => {
      const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
      saveProfile(next);
      return next;
    });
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

  const learnerModel = profile.learnerModel || createInitialLearnerModel();
  const effectiveStyle = guideStyleId || learnerModel.preferredStyle || 'visual';

  function updateLearnerModel(nextOrUpdater) {
    commitProfile((prev) => {
      const curModel = prev.learnerModel || createInitialLearnerModel();
      const nextModel = typeof nextOrUpdater === 'function' ? nextOrUpdater(curModel) : nextOrUpdater;
      return { ...prev, learnerModel: nextModel };
    });
  }

  async function requestAiHint(overrideStyle = null) {
    if (!currentItem) return;
    const styleToUse = overrideStyle || activeCoachStyle || learnerModel.preferredStyle || 'visual';
    setActiveCoachStyle(styleToUse);
    setAiLoading(true);
    setAiReply(null);
    const res = await runSocraticCoach({
      aiConfig: aiSettings,
      skillId: activeSkillId,
      questionPrompt: currentItem.prompt,
      learnerAnswer: userInput,
      expectedAnswer: currentItem.answer,
      styleId: styleToUse,
      interests: learnerModel.interests
    });
    setAiLoading(false);
    setAiReply({ text: res.coaching, styleUsed: res.styleUsed, source: res.source });
    if (res.misconceptionTag && res.misconceptionNote) {
      const nowIso = new Date().toISOString();
      updateLearnerModel((cur) =>
        recordMisconception(
          cur,
          { skillId: activeSkillId, tag: res.misconceptionTag, note: res.misconceptionNote },
          nowIso
        )
      );
    }
  }

  async function handleGenerateCustomQuest() {
    setBuilderLoading(true);
    const skState = profile.skills[activeSkillId];
    const res = await runCurriculumBuilder({
      aiConfig: aiSettings,
      skillId: activeSkillId,
      tier: skState.tier,
      styleId: learnerModel.preferredStyle,
      interests: learnerModel.interests,
      misconceptions: learnerModel.misconceptions,
      validSkillIds: ALL_SKILL_IDS
    });
    setBuilderLoading(false);
    if (!res.ok) {
      setStatusBanner(res.error);
      return;
    }
    updateLearnerModel((cur) => ({
      ...cur,
      customItems: [res.item, ...(cur.customItems || [])].slice(0, 40)
    }));
    setCurrentItem(res.item);
    setUserInput('');
    setHintsShown(0);
    setAttemptResult(null);
    setAiReply(null);
    setStatusBanner(`✨ Created a personalized ${res.source} quest tailored to her interests & focus areas!`);
  }

  async function handleGuideSend(e, overrideStyle = null, customPrompt = '') {
    if (e) e.preventDefault();
    const styleToUse = overrideStyle || effectiveStyle;
    setGuideStyleId(styleToUse);
    const msg = (customPrompt || guideInput).trim();
    const nextHistory = msg ? [...guideMessages, { role: 'user', content: msg }] : guideMessages;
    setGuideMessages(nextHistory);
    setGuideInput('');
    setGuideLoading(true);
    const res = await runConceptGuide({
      aiConfig: aiSettings,
      skillId: guideSkillId,
      tier: profile.skills[guideSkillId]?.tier || 1,
      styleId: styleToUse,
      interests: learnerModel.interests,
      chatHistory: guideMessages,
      userQuestion: msg
    });
    setGuideLoading(false);
    setGuideMessages([...nextHistory, { role: 'assistant', content: res.text, styleUsed: res.styleUsed, source: res.source }]);
  }

  function handleRateStyle(styleId, wasHelpful) {
    const next = recordStyleFeedback(learnerModel, styleId, wasHelpful);
    updateLearnerModel(next);
    if (!wasHelpful) {
      const alt = getAlternativeStyle(styleId);
      setStatusBanner(`Got it! Switching to "${TEACHING_STYLES.find((s) => s.id === alt)?.label}" next.`);
      return alt;
    }
    setStatusBanner(`Awesome! Noted that "${TEACHING_STYLES.find((s) => s.id === styleId)?.label}" works well for you.`);
    return styleId;
  }

  async function handleRunMentorBrief() {
    setMentorLoading(true);
    const res = await runMentorSummary({ aiConfig: aiSettings, profile, learnerModel });
    setMentorLoading(false);
    setMentorBrief(res);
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
    const isOllama = next.provider === 'ollama';
    if (patch.consentAccepted === false) {
      next.enabled = false;
      next.apiKey = '';
      forgetAiKey();
      setAiSettings(next);
      return;
    }
    if (!isOllama && !next.consentAccepted) {
      next.enabled = false;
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
        <button className={tab === 'tutor' ? 'active' : ''} onClick={() => setTab('tutor')}>✨ Tutor Chat</button>
        <button className={tab === 'diagnostic' ? 'active' : ''} onClick={startDiagnostic}>🧭 Skill Check</button>
        <button className={tab === 'practice' ? 'active' : ''} onClick={() => currentItem ? setTab('practice') : startPractice(recommendedSkills[0]?.skillId || 'math.fractions')}>🎯 Practice</button>
        <button className={tab === 'skills' ? 'active' : ''} onClick={() => setTab('skills')}>🗺️ Skill Map</button>
        <button className={tab === 'parent' ? 'active' : ''} onClick={() => { setInterestsDraft((learnerModel.interests || []).join(', ')); setTab('parent'); }}>⚙️ Parent &amp; Settings</button>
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
                  <button type="button" className="btn ghost" disabled={aiLoading} onClick={() => requestAiHint()}>
                    {aiLoading ? 'Coach is thinking...' : '🤖 Socratic Coach'}
                  </button>
                  <button type="button" className="btn ghost" disabled={builderLoading} onClick={handleGenerateCustomQuest}>
                    {builderLoading ? 'Building quest...' : '✨ Custom AI Quest'}
                  </button>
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
                <strong>🤖 Socratic Coach ({aiReply.source} · {TEACHING_STYLES.find((s) => s.id === aiReply.styleUsed)?.label}):</strong>
                <p style={{ margin: '6px 0' }}>{aiReply.text}</p>
                <div className="action-row">
                  <button type="button" className="btn secondary" onClick={() => handleRateStyle(aiReply.styleUsed, true)}>
                    👍 That clicked!
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => {
                      const alt = handleRateStyle(aiReply.styleUsed, false);
                      requestAiHint(alt);
                    }}
                  >
                    🔄 Try another teaching style
                  </button>
                </div>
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

        {tab === 'tutor' && (
          <section className="card stack">
            <div className="section-head">
              <div>
                <h2>✨ Interactive Concept Guide (Adapts to How You Learn)</h2>
                <p className="muted small">
                  Pick any topic and chat! Tell the tutor whether an explanation clicked — it automatically adapts its teaching method to you.
                </p>
              </div>
              <span className="pill">
                Best style: {TEACHING_STYLES.find((s) => s.id === learnerModel.preferredStyle)?.icon}{' '}
                {TEACHING_STYLES.find((s) => s.id === learnerModel.preferredStyle)?.label}
              </span>
            </div>

            <div className="grid-2">
              <label>
                Topic to Explore
                <select
                  value={guideSkillId}
                  onChange={(e) => {
                    setGuideSkillId(e.target.value);
                    setGuideMessages([]);
                  }}
                >
                  {ALL_SKILLS.map((sk) => (
                    <option key={sk.id} value={sk.id}>
                      {SUBJECTS.find((s) => s.id === sk.subjectId)?.title} — {sk.title} (Tier {profile.skills[sk.id]?.tier})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Teaching Method
                <select value={effectiveStyle} onChange={(e) => setGuideStyleId(e.target.value)}>
                  {TEACHING_STYLES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.icon} {st.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="action-row">
              <button type="button" className="btn primary" disabled={guideLoading} onClick={() => handleGuideSend(null, effectiveStyle, `Teach me ${SKILL_MAP[guideSkillId]?.title} in the ${effectiveStyle} style!`)}>
                {guideLoading ? 'Preparing lesson...' : '🧭 Start Interactive Lesson'}
              </button>
              <button type="button" className="btn secondary" onClick={() => startPractice(guideSkillId)}>
                🎯 Practice This Skill
              </button>
            </div>

            <div className="chat-thread">
              {guideMessages.length === 0 && (
                <p className="muted">Tap &ldquo;Start Interactive Lesson&rdquo; or ask any question below!</p>
              )}
              {guideMessages.map((m, idx) => (
                <div key={idx} className={`chat-bubble ${m.role}`}>
                  <div className="small muted">
                    {m.role === 'user' ? displayName : `Concept Guide (${m.source || 'offline'})`}
                  </div>
                  <pre className="chat-text">{m.content}</pre>
                  {m.role === 'assistant' && m.styleUsed && (
                    <div className="action-row">
                      <button type="button" className="btn secondary" onClick={() => handleRateStyle(m.styleUsed, true)}>
                        👍 That clicked!
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() => {
                          const alt = handleRateStyle(m.styleUsed, false);
                          handleGuideSend(null, alt, 'Can you explain that again using a different style?');
                        }}
                      >
                        🔄 Explain a different way
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={(e) => handleGuideSend(e)} className="action-row">
              <input
                type="text"
                value={guideInput}
                onChange={(e) => setGuideInput(e.target.value)}
                placeholder="Ask a follow-up question or try answering the check-in..."
              />
              <button type="submit" className="btn primary" disabled={!guideInput.trim() || guideLoading}>
                Send
              </button>
            </form>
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
              <h2>🧠 Adaptive Learning Profile &amp; Weekly Mentor</h2>
              <p className="muted small">
                The agents learn which teaching style helps her most and log recurring misconceptions locally so future lessons adapt automatically.
              </p>
              <div className="grid-2">
                <div>
                  <strong>Teaching Style Effectiveness:</strong>
                  <ul>
                    {TEACHING_STYLES.map((st) => {
                      const stat = learnerModel.styleStats?.[st.id] || { helpful: 0, total: 0 };
                      return (
                        <li key={st.id}>
                          {st.icon} <strong>{st.label}</strong>: {stat.helpful}/{stat.total} helpful
                          {learnerModel.preferredStyle === st.id ? ' (Active Default)' : ''}
                        </li>
                      );
                    })}
                  </ul>
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={learnerModel.autoAdaptStyle !== false}
                      onChange={(e) => updateLearnerModel({ ...learnerModel, autoAdaptStyle: e.target.checked })}
                    />
                    Auto-adapt teaching style based on what clicks
                  </label>
                </div>
                <div className="stack">
                  <label>
                    Favorite Interests (comma-separated, used in analogies &amp; custom quests):
                    <input
                      type="text"
                      value={interestsDraft}
                      onChange={(e) => setInterestsDraft(e.target.value)}
                      placeholder="space, animals, books, drawing"
                    />
                  </label>
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={() => {
                      const list = interestsDraft
                        .split(',')
                        .map((s) => s.trim().toLowerCase())
                        .filter(Boolean)
                        .slice(0, 8);
                      updateLearnerModel({ ...learnerModel, interests: list.length ? list : ['space', 'animals'] });
                      setStatusBanner('Saved favorite interests for personalized analogies!');
                    }}
                  >
                    Save Interests
                  </button>
                  <button type="button" className="btn primary" disabled={mentorLoading} onClick={handleRunMentorBrief}>
                    {mentorLoading ? 'Generating Weekly Brief...' : '📊 Generate Weekly Mentor Brief'}
                  </button>
                </div>
              </div>
              {mentorBrief && (
                <div className="ai-box">
                  <strong>📊 Weekly Mentor ({mentorBrief.source}):</strong>
                  <pre className="chat-text">{mentorBrief.text}</pre>
                </div>
              )}
              {(learnerModel.misconceptions || []).length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <strong>Tracked Misconceptions ({learnerModel.misconceptions.length}):</strong>
                  <ul>
                    {learnerModel.misconceptions.slice(0, 6).map((m) => (
                      <li key={m.id}>
                        <strong>{SKILL_MAP[m.skillId]?.title || m.skillId}</strong> ({m.count}×): {m.note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="card">
              <h2>🤖 Live AI Engine (Free Local Ollama OR Cloud BYOK)</h2>
              <p className="muted small">
                Works 100% offline with built-in guides &amp; quests. For live conversational tutoring &amp; dynamic question generation,
                choose <strong>Ollama (Free &amp; 100% Local on this PC)</strong> or paste a Cloud API key (stored only in localStorage, never exported).
              </p>
              <div className="grid-3">
                <label>
                  AI Provider
                  <select value={aiSettings.provider} onChange={(e) => updateAiConfig({ provider: e.target.value })}>
                    <option value="ollama">Ollama (Free Local LLM on this PC)</option>
                    <option value="openai">OpenAI (Cloud BYOK)</option>
                    <option value="anthropic">Anthropic Claude (Cloud BYOK)</option>
                    <option value="gemini">Google Gemini (Cloud BYOK)</option>
                  </select>
                </label>
                {aiSettings.provider === 'ollama' ? (
                  <>
                    <label>
                      Local Ollama URL (localhost only)
                      <input
                        type="text"
                        value={aiSettings.ollamaUrl || OLLAMA_DEFAULT_URL}
                        onChange={(e) => updateAiConfig({ ollamaUrl: e.target.value })}
                        placeholder={OLLAMA_DEFAULT_URL}
                      />
                    </label>
                    <label>
                      Ollama Model
                      <input
                        type="text"
                        value={aiSettings.model}
                        onChange={(e) => updateAiConfig({ model: e.target.value })}
                        placeholder={OLLAMA_DEFAULT_MODEL}
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label>
                      API Key (localStorage only)
                      <input
                        type="password"
                        disabled={!aiSettings.consentAccepted}
                        value={aiSettings.apiKey}
                        onChange={(e) => updateAiConfig({ apiKey: e.target.value })}
                        placeholder="Accept consent below first..."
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
                  </>
                )}
              </div>

              {aiSettings.provider === 'ollama' ? (
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={Boolean(aiSettings.enabled)}
                    onChange={(e) => updateAiConfig({ enabled: e.target.checked })}
                  />
                  Enable Local Ollama Tutor (requires Ollama running locally on 127.0.0.1:11434)
                </label>
              ) : (
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={aiSettings.consentAccepted}
                    onChange={(e) => updateAiConfig({ consentAccepted: e.target.checked, enabled: e.target.checked })}
                  />
                  Parent consent: I understand the current question, student attempt, and chosen interest tags (never learner name or full history) will be sent from this browser to my chosen AI provider.
                </label>
              )}

              {(aiSettings.consentAccepted || aiSettings.apiKey) && (
                <div className="action-row">
                  <button
                    className="btn ghost"
                    onClick={() => {
                      forgetAiKey();
                      setAiSettings({ enabled: false, consentAccepted: false, provider: 'ollama', apiKey: '', model: '', ollamaUrl: OLLAMA_DEFAULT_URL });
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
