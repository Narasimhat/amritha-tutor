import { describe, expect, it } from 'vitest';
import {
  createInitialLearnerModel,
  getAlternativeStyle,
  recordMisconception,
  recordStyleFeedback,
  validateDynamicItem
} from '../src/engine/learnerModel.js';
import {
  callLlmProvider,
  resolveAgentConfig,
  runConceptGuide,
  runCurriculumBuilder,
  runMentorSummary,
  runSocraticCoach
} from '../src/services/tutorAgents.js';
import { createDefaultAiSettings } from '../src/storage/profileStore.js';
import { ALL_SKILL_IDS } from '../src/curriculum/index.js';
import { createInitialProfile } from '../src/engine/adaptiveEngine.js';

describe('v2 learnerModel & 4 interactive tutoring agents', () => {
  it('auto-adapts preferred teaching style based on effectiveness ratings and deduplicates misconceptions', () => {
    let model = createInitialLearnerModel();
    expect(model.preferredStyle).toBe('visual');

    model = recordStyleFeedback(model, 'visual', false);
    model = recordStyleFeedback(model, 'visual', false);
    model = recordStyleFeedback(model, 'story', true);
    model = recordStyleFeedback(model, 'story', true);
    expect(model.preferredStyle).toBe('story');
    expect(getAlternativeStyle('story')).toBe('stepwise');

    model = recordMisconception(model, { skillId: 'math.fractions', tag: 'add_denoms', note: 'Added denominators directly' }, '2026-12-26T00:00:00Z');
    model = recordMisconception(model, { skillId: 'math.fractions', tag: 'add_denoms', note: 'Added denominators directly' }, '2026-12-26T01:00:00Z');
    expect(model.misconceptions.length).toBe(1);
    expect(model.misconceptions[0].count).toBe(2);
  });

  it('strictly validates AI-generated dynamic questions and rejects malformed or unknown-skill items', () => {
    const valid = validateDynamicItem(
      {
        skillId: 'math.fractions',
        tier: 2,
        answerType: 'fraction',
        prompt: 'A space rover uses 1/3 of a battery in the morning and 1/6 in the afternoon. What fraction is used?',
        answer: '1/2',
        hints: ['Convert 1/3 to sixths first.', '2/6 + 1/6 = 3/6, then simplify.'],
        explanation: '1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2.'
      },
      ALL_SKILL_IDS
    );
    expect(valid).not.toBeNull();
    expect(valid.isCustomGenerated).toBe(true);

    // Reject unknown skill, missing hints, or choice answer not in choices
    expect(validateDynamicItem({ skillId: 'fake.skill', answerType: 'number', prompt: 'Long enough prompt', answer: '4', hints: ['a', 'b'], explanation: 'Long enough' }, ALL_SKILL_IDS)).toBeNull();
    expect(validateDynamicItem({ skillId: 'science.biology', answerType: 'choice', prompt: 'Long enough prompt', choices: ['A', 'B'], answer: 'C', hints: ['a', 'b'], explanation: 'Long enough' }, ALL_SKILL_IDS)).toBeNull();
  });

  it('enforces localhost-only URL for Ollama and runs all 4 agents with mock LLM & offline fallback', async () => {
    let seenUrl = '';
    const mockOllamaFetch = async (url) => {
      seenUrl = url;
      return { ok: true, json: async () => ({ message: { content: 'Here is a fun visual analogy!' } }) };
    };

    // Malicious non-localhost Ollama URL is forced back to 127.0.0.1:11434
    const ollamaRes = await callLlmProvider(
      { provider: 'ollama', ollamaUrl: 'https://evil.example.com', systemPrompt: 'hi', messages: [{ role: 'user', content: 'test' }] },
      { fetchImpl: mockOllamaFetch }
    );
    expect(ollamaRes.ok).toBe(true);
    expect(seenUrl).toBe('http://127.0.0.1:11434/api/chat');

    // Offline fallbacks work cleanly for Concept Guide, Socratic Coach, and Mentor
    const guide = await runConceptGuide({ aiConfig: { enabled: false }, skillId: 'math.fractions', tier: 2, styleId: 'story', interests: ['space'] });
    expect(guide.ok).toBe(true);
    expect(guide.source).toBe('offline');

    const coach = await runSocraticCoach({ aiConfig: { enabled: false }, skillId: 'math.fractions', questionPrompt: '1/2 + 1/4', learnerAnswer: '2/6', styleId: 'visual' });
    expect(coach.ok).toBe(true);
    expect(coach.misconceptionTag).toBe('step_check_needed');

    const profile = createInitialProfile(ALL_SKILL_IDS, 'Amritha');
    const mentor = await runMentorSummary({ aiConfig: { enabled: false }, profile, learnerModel: createInitialLearnerModel() });
    expect(mentor.ok).toBe(true);
    expect(mentor.text).toContain('Strengths to celebrate');

    // Curriculum Builder validates JSON from LLM
    const built = await runCurriculumBuilder(
      {
        aiConfig: { enabled: true, provider: 'ollama', model: 'llama3.2' },
        skillId: 'science.earth',
        tier: 2,
        styleId: 'story',
        interests: ['space'],
        misconceptions: [],
        validSkillIds: ALL_SKILL_IDS
      },
      {
        fetchImpl: async () => ({
          ok: true,
          json: async () => ({
            message: {
              content: JSON.stringify({
                answerType: 'choice',
                prompt: 'Which planet in our solar system has the largest ring system easily seen through a telescope?',
                choices: ['Saturn', 'Mars', 'Mercury', 'Venus'],
                answer: 'Saturn',
                hints: ['It is a gas giant beyond Jupiter.', 'Its rings are made mostly of ice and rock.'],
                explanation: 'Saturn is famous for its bright, wide icy ring system.'
              })
            }
          })
        })
      }
    );
    expect(built.ok).toBe(true);
    expect(built.item.answer).toBe('Saturn');
  });

  it('routes each of the 4 agents to its dedicated provider (Gemini, Claude, OpenAI, Grok) with smart fallback', async () => {
    const fullCfg = {
      ...createDefaultAiSettings(),
      consentAccepted: true,
      keys: { gemini: 'gem-k', anthropic: 'cla-k', openai: 'oai-k', grok: 'xai-k' }
    };
    expect(resolveAgentConfig(fullCfg, 'conceptGuide').provider).toBe('gemini');
    expect(resolveAgentConfig(fullCfg, 'socraticCoach').provider).toBe('anthropic');
    expect(resolveAgentConfig(fullCfg, 'curriculumBuilder').provider).toBe('openai');
    expect(resolveAgentConfig(fullCfg, 'mentorSummary').provider).toBe('grok');

    // Only 1 key entered -> other agents gracefully fall back to that key
    const oneKeyCfg = {
      ...createDefaultAiSettings(),
      consentAccepted: true,
      keys: { gemini: '', anthropic: 'cla-k', openai: '', grok: '' }
    };
    expect(resolveAgentConfig(oneKeyCfg, 'mentorSummary').provider).toBe('anthropic');

    // Grok provider hits api.x.ai
    let seenUrl = '';
    const grokRes = await callLlmProvider(
      { provider: 'grok', apiKey: 'xai-k', systemPrompt: 'hi', messages: [{ role: 'user', content: 'mentor' }] },
      {
        fetchImpl: async (url) => {
          seenUrl = url;
          return { ok: true, json: async () => ({ choices: [{ message: { content: 'Great week!' } }] }) };
        }
      }
    );
    expect(grokRes.ok).toBe(true);
    expect(seenUrl).toBe('https://api.x.ai/v1/chat/completions');
  });
});
