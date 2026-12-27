import { tracks } from './library.js';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { ALL_SKILLS, SKILL_MAP } from '../curriculum/index.js';
import {
  resolveAgentConfig,
  callLlmProvider,
} from '../services/tutorAgents.js';
import { careers, projects, stages, workshops } from './library.js';
import { plan, foundations } from './planner.js';
import { snapshot, dateKey } from './store.js';
import { Backup, Portfolio } from './Portfolio.jsx';
import './studio.css';

export const Notebook = createContext(null);
export const useStudio = () => useContext(Notebook);
export function Field({
  id,
  label,
  short = false,
  choices,
  placeholder,
  type = 'text',
}) {
  const { book, save } = useStudio();
  const attrs = {
    value: book[id] || '',
    onChange: (e) => save({ [id]: e.target.value }),
    placeholder,
  };
  return (
    <label>
      {label}
      {choices ? (
        <select {...attrs}>
          <option value="">Choose…</option>
          {choices.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : short ? (
        <input type={type} maxLength={150} {...attrs} />
      ) : (
        <textarea rows="3" maxLength={6000} {...attrs} />
      )}
    </label>
  );
}
export function Check({ id, children, pin }) {
  const { book, save, today } = useStudio();
  return (
    <label className="tick">
      <input
        type="checkbox"
        checked={!!book[id]}
        onChange={(e) =>
          save({
            [id]: e.target.checked ? today : '',
            ...(e.target.checked && pin ? pin : {}),
          })
        }
      />
      {children}
    </label>
  );
}
function Skill({ id, fallback }) {
  const { book, save } = useStudio();
  return (
    <select
      aria-label={id}
      value={book[id] || fallback || ''}
      onChange={(e) => save({ [id]: e.target.value })}
    >
      <option value="">Adaptive choice</option>
      {ALL_SKILLS.map((s) => (
        <option key={s.id} value={s.id}>
          {s.title}
        </option>
      ))}
    </select>
  );
}
function Practice({ skill }) {
  const { startPractice, save, today } = useStudio();
  return (
    <button
      className="btn primary"
      onClick={() => {
        save({ ['plan/' + today]: skill });
        startPractice(skill);
      }}
    >
      Practice {SKILL_MAP[skill].title}
    </button>
  );
}
function Ask({ topic, prompt }) {
  const { aiSettings } = useStudio();
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const config = resolveAgentConfig(aiSettings, 'conceptGuide');
  async function ask() {
    setBusy(true);
    const result = await callLlmProvider({
      ...config,
      systemPrompt:
        'You are Mira, an AI learning mentor for age 11. Give a small concrete example, a hint and one question. Avoid solving the task. Encourage checking with a trusted adult. No personal questions. Keep under 90 words.',
      messages: [{ role: 'user', content: topic + ' • ' + prompt }],
    });
    setBusy(false);
    setReply(
      result.ok
        ? result.text
        : 'I could not connect. Try the offline prompt above.',
    );
  }
  return (
    <div className="coach">
      <strong>Ask Mira</strong>
      <p>{prompt}</p>
      {config?.enabled ? (
        <>
          <button className="btn ghost" disabled={busy} onClick={ask}>
            {busy ? 'Thinking…' : 'Get a hint via ' + config.provider}
          </button>
          <small>
            {' '}
            Sends only the activity title and prompt shown here. AI can make
            mistakes.
          </small>
        </>
      ) : (
        <small>
          Offline guide · Optional AI hints use Tutor Chat settings.
        </small>
      )}
      <div aria-live="polite">{reply}</div>
    </div>
  );
}
const tabs = [
  'My week',
  'Careers',
  'Projects',
  'Workshops',
  'Roadmap',
  'Future',
  'Portfolio',
  'Journal',
];
export default function Studio({
  notebook,
  profile,
  tab,
  setTab,
  startPractice,
  aiSettings,
}) {
  const { book, save, error } = notebook;
  const [page, setPage] = useState(tabs[0]);
  const [role, setRole] = useState(null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  const stamp = dateKey(now).slice(0, 7);
  const stats = book ? snapshot(profile, book) : '';
  useEffect(() => {
    if (stats && book['month/' + stamp] !== stats)
      save({ ['month/' + stamp]: stats });
  }, [stamp, stats, book?.['month/' + stamp]]);
  if (!['home', 'mentor', 'parent'].includes(tab)) return null;
  if (!book) return <p role="status">{error || 'Opening Mira’s notebook…'}</p>;
  const agenda = plan(profile, book, now);
  function go(name, career) {
    setPage(name);
    setTab('mentor');
    setRole(career || null);
    window.scrollTo(0, 0);
  }
  const ctx = {
    ...notebook,
    profile,
    startPractice,
    aiSettings,
    go,
    ...agenda,
  };
  const screens = [
    Week,
    Careers,
    Projects,
    Workshops,
    Roadmap,
    Future,
    Portfolio,
    Journal,
  ];
  const Screen = screens[tabs.indexOf(page)];
  return (
    <Notebook.Provider value={ctx}>
      <div className="studio stack">
        {error && <p role="alert">{error}</p>}
        {tab === 'parent' ? (
          <>
            <Report />
            <Backup />
          </>
        ) : tab === 'home' ? (
          <Welcome />
        ) : (
          <>
            <nav aria-label="Mira’s studio">
              {tabs.map((name) => (
                <button
                  key={name}
                  aria-current={page === name ? 'page' : undefined}
                  onClick={() => go(name)}
                >
                  {name}
                </button>
              ))}
            </nav>
            <Screen role={role} setRole={setRole} />
          </>
        )}
      </div>
    </Notebook.Provider>
  );
}
function Welcome() {
  const { profile, book, skill, go, career, project } = useStudio();
  return (
    <div className="sky">
      <div>
        <small>MIRA / YOUR LEARNING MENTOR</small>
        <h2>Welcome, {profile.learnerName || 'Explorer'}!</h2>
        <p>
          {book.goal && !book.goalDone
            ? 'Your goal is to ' + book.goal + '. '
            : 'Pick a small challenge for today. '}
          Try {SKILL_MAP[skill].title.toLowerCase()} or follow your curiosity.
        </p>
        <button className="btn" onClick={() => go('My week')}>
          Open my plan →
        </button>
      </div>
      <div className="shortcuts">
        {[
          ['Careers', career.title],
          ['Projects', project[0]],
          ['Journal', 'How did today go?'],
        ].map(([page, text]) => (
          <button
            key={page}
            onClick={() => go(page, page === 'Careers' ? career : null)}
          >
            <small>{page}</small>
            {text} ↗
          </button>
        ))}
      </div>
    </div>
  );
}
function Conversation() {
  const { aiSettings, career, skill, project, go, book } = useStudio();
  const config = resolveAgentConfig(aiSettings, 'conceptGuide');
  const [input, write] = useState('');
  const [history, remember] = useState([]);
  const [busy, wait] = useState(false);
  const [cloud, enable] = useState(false);
  async function send(e) {
    e.preventDefault();
    const q = input.trim();
    if (!q || busy) return;
    const path = /job|career|profession/i.test(q)
      ? 'Careers'
      : /project|make|build/i.test(q)
        ? 'Projects'
        : /feel|stuck|scared|sad|worry/i.test(q)
          ? 'Journal'
          : /source|research|evidence|money|speak/i.test(q)
            ? 'Workshops'
            : /college|intern|university|scholarship/i.test(q)
              ? 'Future'
              : /exam|school|goal/i.test(q)
                ? 'Roadmap'
                : 'My week';
    const responses = {
      'My week':
        'Try ' +
        SKILL_MAP[skill].title +
        '. ' +
        SKILL_MAP[skill].summary +
        '. What do you already know? Pick a practice question and try explaining your first step.',
      Careers:
        'Try a day as a ' + career.title.toLowerCase() + '. ' + career.task,
      Projects:
        'Try ' +
        project[0] +
        '. ' +
        (project.slice(2).find((_, i) => !book['step/' + project[0] + i]) ||
          'Ask someone to review your work.'),
      Journal:
        'It’s okay to take a break. Talk to a trusted adult about how you feel. What is one small thing they could help with?',
      Workshops:
        'Choose a workshop. For research, start by asking who made the claim and how they know. Can you find independent evidence?',
      Future:
        'Compare two opportunities. What do you need to apply? Verify each requirement with an adult using the official program page.',
      Roadmap:
        'Choose one topic from school. Write down what you want to explain by the end of the week and select a practice focus.',
    };
    let answer = responses[path],
      source = 'Offline guide';
    wait(true);
    if (config?.enabled && cloud) {
      const res = await callLlmProvider({
        ...config,
        systemPrompt:
          'You are Mira, an AI study and careers mentor for age 11. Encourage curiosity, safe projects and checking sources with trusted adults. Avoid collecting personal information, choosing careers for the child or giving professional advice. Give one short example and one question. Under 90 words.',
        messages: [
          ...history
            .filter((h) => h.source === config.provider)
            .slice(-3)
            .flatMap((h) => [
              { role: 'user', content: h.q },
              { role: 'assistant', content: h.answer },
            ]),
          { role: 'user', content: q },
        ],
      });
      if (res.ok) {
        answer = res.text;
        source = config.provider;
      }
    }
    remember([...history.slice(-7), { q, answer, source, path }]);
    write('');
    wait(false);
  }
  return (
    <details>
      <summary>Ask Mira a question</summary>
      <p>
        Offline, I match topics to activities. Try “Which career can I explore?”
        or “How do I research a claim?” This chat clears when you leave My week.
      </p>
      {config?.enabled && (
        <label className="tick">
          <input
            type="checkbox"
            checked={cloud}
            onChange={(e) => enable(e.target.checked)}
          />
          Use {config.provider} for AI answers. Sends your question and up to
          three earlier exchanges with this provider. Leave out personal
          details. AI can make mistakes.
        </label>
      )}
      <div aria-live="polite">
        {history.map(({ q, answer, source, path }, i) => (
          <div className="coach" key={i}>
            <strong>{q}</strong>
            <p>{answer}</p>
            <small>{source}</small>
            <button
              className="link-btn"
              onClick={() => go(path, path === 'Careers' ? career : null)}
            >
              Open {path} →
            </button>
          </div>
        ))}
      </div>
      <form onSubmit={send}>
        <label>
          My question
          <input
            type="text"
            disabled={busy}
            value={input}
            maxLength={500}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        <button className="btn primary" disabled={busy || !input.trim()}>
          {busy ? 'Thinking…' : 'Ask Mira'}
        </button>
        <button
          className="link-btn"
          type="button"
          disabled={busy}
          onClick={() => {
            remember([]);
            write('');
          }}
        >
          Clear chat
        </button>
      </form>
    </details>
  );
}
function Sequence() {
  const { book, profile, save } = useStudio();
  const track = tracks.find((t) => t[0] === book.track) || tracks[0];
  return (
    <>
      <label>
        Suggested foundation sequence
        <select
          value={track[0]}
          onChange={(e) => save({ track: e.target.value })}
        >
          {tracks.map(([name]) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <p>{track[1]} Select a topic to make it your focus.</p>
      <div className="chips">
        {track[2].map((id) => (
          <button
            key={id}
            aria-pressed={book.focus === id}
            onClick={() => save({ focus: id })}
          >
            {SKILL_MAP[id].title} · {profile.skills[id].mastery}%
          </button>
        ))}
      </div>
    </>
  );
}

function Week() {
  const { days, today, skill, book, profile, go, career, project, index } =
    useStudio();
  const s = profile.skills[skill];
  const step = project.slice(2).find((_, i) => !book['step/' + project[0] + i]);
  const [question, setQuestion] = useState(0);
  const suggestions = [
    [
      s.attempts
        ? 'You have tried this skill ' +
          s.attempts +
          ' times. Explain one example without looking at your notes.'
        : 'Try one question. Draw what you know before asking for a hint.',
      <Practice skill={skill} />,
    ],
    [
      'Try being a ' + career.title.toLowerCase() + '. ' + career.task,
      <button className="btn primary" onClick={() => go('Careers', career)}>
        Explore this career
      </button>,
    ],
    [
      step || 'Share your project and ask for one idea to improve it.',
      <button className="btn primary" onClick={() => go('Projects')}>
        Continue project
      </button>,
    ],
    [
      'Think about the last step that made sense. What changed after that? Try a diagram or ask a trusted adult to work through one example.',
      <button className="btn primary" onClick={() => go('Journal')}>
        Reflect on today
      </button>,
    ],
  ];
  return (
    <>
      <div className="card">
        <small>MIRA / TODAY · {today}</small>
        <h2>What would you like to do?</h2>
        <div className="chips">
          {[
            'Practice a skill',
            'Explore a job',
            'Make something',
            'I feel stuck',
          ].map((q, i) => (
            <button
              key={q}
              aria-pressed={i === question}
              onClick={() => setQuestion(i)}
            >
              {q}
            </button>
          ))}
        </div>
        <p>{suggestions[question][0]}</p>
        {suggestions[question][1]}
        <Conversation />
        {book.goal && (
          <p>
            My goal · {book.goal} {book.goalDone ? '✓' : ''}
          </p>
        )}
        {book.exam && (
          <p>
            Next assessment · {book.exam} {book.examDate}
          </p>
        )}
      </div>
      <div className="card">
        <h2>My week</h2>
        <details>
          <summary>This month · {project[0]}</summary>
          <p>
            {book['monthGoal/' + today.slice(0, 7)] ||
              'Choose your milestone in Roadmap.'}
          </p>
          {project.slice(2).map((text, i) => (
            <p key={text}>
              Week {i + 1} {book['step/' + project[0] + i] ? '✓' : '·'} {text}
            </p>
          ))}
          <button className="link-btn" onClick={() => go('Projects')}>
            Work on my project
          </button>
        </details>
        <p>
          Suggested lessons adapt as you practice. Choose a lesson to pin it.
          Take a rest day whenever you need one.
        </p>
        {days.map(({ day, skill }, i) => (
          <div className={'day ' + (index === i ? 'current' : '')} key={day}>
            <strong>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}{' '}
              {day.slice(5)}
            </strong>
            <Skill id={'plan/' + day} fallback={skill} />
            <button
              className="link-btn"
              onClick={() =>
                go(
                  [
                    'Workshops',
                    'Careers',
                    'Journal',
                    'Projects',
                    'Roadmap',
                    'Portfolio',
                    'Journal',
                  ][i],
                )
              }
            >
              {
                [
                  'Try a workshop',
                  'Explore a career',
                  'Write a reflection',
                  'Build a project',
                  'Check goals',
                  'Share work',
                  'Rest or reflect',
                ][i]
              }
            </button>
            <Check id={'day/' + day} pin={{ ['plan/' + day]: skill }}>
              Done
            </Check>
          </div>
        ))}
        <Field
          id={'week/' + days[0].day}
          label="One thing I want to try this week"
          short
        />
        <button className="btn secondary" onClick={() => go('Roadmap')}>
          Edit my goals and school plan
        </button>
      </div>
    </>
  );
}
function Careers({ role, setRole }) {
  const { book, save, today, career } = useStudio();
  const [group, filter] = useState('All');
  if (!role)
    return (
      <div className="card">
        <h2>Career discovery</h2>
        <p>
          Try a day on the job. Your favorites help Mira suggest ideas. You can
          change your mind anytime.
        </p>
        <button className="btn primary" onClick={() => setRole(career)}>
          Mira suggests · {career.title}
        </button>
        <div className="chips">
          {['All', 'Favorites', ...new Set(careers.map((c) => c.area))].map(
            (area) => (
              <button
                key={area}
                aria-pressed={group === area}
                onClick={() => filter(area)}
              >
                {area}
              </button>
            ),
          )}
        </div>
        <div className="tiles">
          {careers
            .filter(
              (c) =>
                group === 'All' ||
                group === c.area ||
                (group === 'Favorites' && book['again/' + c.title] === 'Yes'),
            )
            .map((c) => (
              <button key={c.title} onClick={() => setRole(c)}>
                <small>
                  {c.area} {book['tried/' + c.title] ? '· Tried ✓' : ''}
                </small>
                <strong>{c.title}</strong>
                {c.role}
              </button>
            ))}
        </div>
        {group === 'Favorites' &&
          !careers.some((c) => book['again/' + c.title] === 'Yes') && (
            <p>Choose Yes under “Explore again?” to save a favorite.</p>
          )}
      </div>
    );
  const { title, area, task, skill } = role;
  return (
    <div className="card">
      <button className="link-btn" onClick={() => setRole(null)}>
        ← All careers
      </button>
      <h2>{title}</h2>
      <p>
        {area} · {role.role}
      </p>
      <Ask key={title} topic={title} prompt={task} />
      <Practice skill={skill} />
      <Field id={'answer/' + title} label="My solution or experiment" />
      <Field
        id={'reflect/' + title}
        label="What did I enjoy? What was difficult? What would I change?"
      />
      <Field
        id={'again/' + title}
        label="Explore again?"
        choices={['Yes', 'Maybe', 'No']}
      />
      <Check id={'tried/' + title}>Add this experience to my portfolio</Check>
      <button
        className="link-btn"
        onClick={() => {
          if (confirm('Remove this experience, notes and favorite?'))
            save(
              Object.fromEntries(
                ['tried', 'answer', 'reflect', 'again'].map((k) => [
                  k + '/' + title,
                  '',
                ]),
              ),
            );
        }}
      >
        Clear experience
      </button>
    </div>
  );
}
function Projects() {
  const { project, book, save } = useStudio();
  const [name, skill, ...steps] = project;
  const done = steps.filter((_, i) => book['step/' + name + i]).length;
  return (
    <div className="card">
      <h2>Project studio</h2>
      <select
        aria-label="Project"
        value={name}
        onChange={(e) => save({ project: e.target.value })}
      >
        {projects.map(([n]) => (
          <option key={n}>{n}</option>
        ))}
      </select>
      <p>{done} of 4 milestones · Work at your own pace</p>
      <progress max="4" value={done} />
      <Practice skill={skill} />
      {steps.map((step, i) => (
        <div key={step} className="milestone">
          <Check id={'step/' + name + i}>
            Week {i + 1} · {step}
          </Check>
          <details>
            <summary>My work and coaching</summary>
            <Ask topic={name} prompt={step} />
            <Field
              id={'work/' + name + i}
              label="Evidence, draft or calculation"
            />
          </details>
        </div>
      ))}
      <Field
        id={'show/' + name}
        label="Presentation · What did I build, how did I test it and what changed?"
      />
      <Check id={'done/' + name}>Publish to my local portfolio</Check>
    </div>
  );
}
function Workshops() {
  const { book } = useStudio();
  return (
    <div className="card">
      <h2>Life skills lab</h2>
      {workshops.map(([title, task, hint, answer]) => (
        <details key={title}>
          <summary>
            {title} {book['learn/' + title] ? '✓' : ''}
          </summary>
          <p>{task}</p>
          <details>
            <summary>Hint</summary>
            {hint}
          </details>
          <Field id={'lab/' + title} label="My response" />
          <details>
            <summary>Check my thinking</summary>
            {answer}
          </details>
          <Check id={'learn/' + title}>Completed · Save to portfolio</Check>
        </details>
      ))}
    </div>
  );
}
function Roadmap() {
  const { book, profile, skill, today } = useStudio();
  const focus = Object.hasOwn(SKILL_MAP, book.focus) ? book.focus : skill;
  const base = foundations[focus];
  const remaining = Math.ceil(
    (Date.parse(book.examDate) - Date.parse(today)) / 86400000,
  );
  return (
    <>
      <div className="card">
        <h2>What Mira remembers</h2>
        <p>
          Saved on this browser. Edit or clear any field. These notes stay out
          of AI prompts.
        </p>
        <Field
          id="likes"
          label="I’m curious about"
          short
          placeholder="Space, drawing, animals…"
        />
        <Field id="dream" label="One day I would love to…" short />
        <Field
          id="habits"
          label="When do I focus best? What helps when I get stuck?"
        />
        <Field
          id="goal"
          label="My next goal"
          short
          placeholder="Explain fractions using a recipe"
        />
        <Field
          id={'monthGoal/' + today.slice(0, 7)}
          label="This month’s milestone"
          short
        />
        <Check id="goalDone">I reached my goal</Check>
        <Field
          id="stage"
          choices={stages.map((s) => s[0])}
          label="My current stage"
        />
        {stages.map(([title, text]) => (
          <details key={title} open={title === (book.stage || stages[0][0])}>
            <summary>{title}</summary>
            <p>{text}</p>
            <Field id={'stage/' + title} label="My plan" />
            <Check id={'reached/' + title}>Milestone reached</Check>
          </details>
        ))}
      </div>
      <div className="card">
        <h2>School and exam planner</h2>
        <Sequence />
        <Field
          id="grade"
          short
          label="Grade and curriculum"
          placeholder="Grade 6 · enter your syllabus"
        />
        <Field id="syllabus" label="Topics from my teacher, in order" />
        <label>
          Practice focus
          <Skill id="focus" />
        </label>
        {base && (
          <>
            <p>
              Foundation · {SKILL_MAP[base].title} (
              {profile.skills[base].mastery}% mastery)
            </p>
            <Check id="skipBase">Skip foundation review</Check>
          </>
        )}
        <Field id="exam" short label="Assessment or assignment" />
        <Field id="examDate" type="date" short label="Due date" />
        {Number.isFinite(remaining) && (
          <p>
            {remaining < 0
              ? 'Review your feedback and set the next date.'
              : remaining === 0
                ? 'Due today · Check your work and take a break.'
                : remaining +
                  ' days left · ' +
                  (remaining > 7
                    ? 'Map the topics and practice one example from each.'
                    : 'Try a timed practice and review mistakes.')}
          </p>
        )}
        <Practice skill={focus} />
        <Field
          id="mistakes"
          label="Errors I can explain and questions for my teacher"
        />
      </div>
    </>
  );
}
function Future() {
  const { book, save } = useStudio();
  const options = Object.keys(book).filter((k) => k.startsWith('option/'));
  const [draft, setDraft] = useState('');
  return (
    <div className="card">
      <h2>Future pathways</h2>
      <p>
        Explore with a trusted adult. Start with a dream or favorite career and
        compare real options using official sources.
      </p>
      <p>
        {book.dream}{' '}
        {careers
          .filter((c) => book['again/' + c.title] === 'Yes')
          .map((c) => c.title)
          .join(' · ')}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) {
            save({ ['option/' + crypto.randomUUID()]: draft.trim() });
            setDraft('');
          }
        }}
      >
        <label>
          Program or opportunity
          <input
            type="text"
            maxLength="100"
            value={draft}
            placeholder="Course, university, scholarship or internship"
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <button className="btn primary" disabled={!draft.trim()}>
          Add to comparison
        </button>
      </form>
      <div className="tiles">
        {options.map((key) => (
          <div key={key} className="box">
            <h3>{book[key]}</h3>
            <Field
              id={'kind/' + key}
              label="Type"
              choices={[
                'Course',
                'University',
                'Scholarship',
                'Internship',
                'Job',
                'Club',
              ]}
            />
            <Field
              id={'source/' + key}
              short
              label="Official source and date checked"
            />
            <Field id={'cost/' + key} short label="Cost and funding" />
            <Field id={'due/' + key} short type="date" label="Deadline" />
            <Field
              id={'need/' + key}
              label="Requirements, skills to build and next step"
            />
            <Check id={'applied/' + key}>Applied</Check>
            <button
              className="link-btn"
              onClick={() => {
                if (confirm('Remove this opportunity?'))
                  save(
                    Object.fromEntries(
                      [
                        '',
                        'kind/',
                        'source/',
                        'cost/',
                        'due/',
                        'need/',
                        'applied/',
                      ].map((p) => [p + key, '']),
                    ),
                  );
              }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <Field
        id="pitch"
        label="My introduction · What have I made? What do I want to learn?"
      />
      <Field id="network" label="Questions for a mentor or workplace visit" />
    </div>
  );
}
function Journal() {
  const { book, save, today } = useStudio();
  const [day, change] = useState(today);
  const dates = [
    ...new Set(
      Object.keys(book)
        .filter((k) => k.startsWith('journal/'))
        .map((k) => k.split('/')[1]),
    ),
  ]
    .sort()
    .reverse();
  return (
    <div className="card">
      <h2>Reflection journal</h2>
      <p>
        Only on this device and in encrypted full backups. Entries stay out of
        parent reports and AI requests. Anyone using this browser profile can
        open them.
      </p>
      <label>
        Entry date
        <input
          type="date"
          max={today}
          value={day}
          onChange={(e) => change(e.target.value || today)}
        />
      </label>
      <Field
        id={'journal/' + day + '/mood'}
        label="How confident did I feel?"
        choices={['I need support', 'Finding my way', 'Ready to help someone']}
      />
      <Field
        id={'journal/' + day + '/text'}
        label="What surprised me? Who helped? What shall I try next?"
      />
      <button
        className="link-btn"
        onClick={() => {
          if (confirm('Delete this entry?'))
            save({
              ['journal/' + day + '/text']: '',
              ['journal/' + day + '/mood']: '',
            });
        }}
      >
        Delete entry
      </button>
      <div className="chips">
        {dates.map((d) => (
          <button key={d} onClick={() => change(d)}>
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}
function Report() {
  const { profile, book, career, skill } = useStudio();
  const months = Object.keys(book)
    .filter((k) => k.startsWith('month/'))
    .sort()
    .reverse();
  const strongest = Object.values(profile.skills)
    .filter((s) => s.attempts)
    .sort((a, b) => b.mastery - a.mastery)[0];
  return (
    <div className="card">
      <h2>Family progress review</h2>
      <p>
        Monthly snapshots show cumulative totals at the last visit each month.
        Counts can decrease when work is removed or progress is restored.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              {[
                'Month',
                'Attempts',
                'Skills tried',
                'Careers',
                'Projects',
                'Workshops',
                'Days checked',
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {months.map((k) => (
              <tr key={k}>
                <th>{k.slice(6)}</th>
                {book[k].split(',').map((v, i) => (
                  <td key={i}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {strongest && (
        <p>
          Highest practiced mastery · {SKILL_MAP[strongest.skillId].title} (
          {strongest.mastery}%)
        </p>
      )}
      <h3>Ideas for this week</h3>
      <p>
        Ask Amritha to teach you one idea from {SKILL_MAP[skill].title}. Try the{' '}
        {career.title.toLowerCase()} challenge together.
      </p>
      <p>{career.task}</p>
      <p>Ask “What would you like to try differently next time?”</p>
    </div>
  );
}
