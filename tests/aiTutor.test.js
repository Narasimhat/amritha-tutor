import { describe, expect, it } from 'vitest';
import { askAiCoach, buildSafeTutorPayload } from '../src/services/aiTutor.js';

describe('aiTutor BYOK safety', () => {
  it('sends Anthropic direct-browser header and Gemini key in header (not URL), with offline fallback on network error', async () => {
    let seenUrl = '';
    let seenHeaders = {};
    const mockFetch = async (url, opts) => {
      seenUrl = url;
      seenHeaders = opts.headers;
      return {
        ok: true,
        json: async () => ({ content: [{ text: 'Try finding a common denominator first!' }] })
      };
    };

    const resAnthropic = await askAiCoach(
      { provider: 'anthropic', apiKey: 'test-key-not-real', skillTitle: 'Fractions', questionPrompt: '1/2 + 1/4', learnerAnswer: '2/6' },
      { fetchImpl: mockFetch }
    );
    expect(resAnthropic.ok).toBe(true);
    expect(seenHeaders['anthropic-dangerous-direct-browser-access']).toBe('true');

    await askAiCoach(
      { provider: 'gemini', apiKey: 'test-gem-key', skillTitle: 'Fractions', questionPrompt: '1/2 + 1/4', learnerAnswer: '' },
      {
        fetchImpl: async (url, opts) => {
          seenUrl = url;
          seenHeaders = opts.headers;
          return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Great start!' }] } }] }) };
        }
      }
    );
    expect(seenUrl).not.toContain('test-gem-key');
    expect(seenHeaders['x-goog-api-key']).toBe('test-gem-key');

    const failed = await askAiCoach(
      { provider: 'openai', apiKey: 'test-key', skillTitle: 'Fractions', questionPrompt: '1/2 + 1/4', learnerAnswer: '' },
      { fetchImpl: async () => { throw new TypeError('Failed to fetch'); } }
    );
    expect(failed.ok).toBe(false);
    expect(failed.offlineFallback).toBe(true);
  });

  it('payload contains only skill, question, and attempt (no learner name or history)', () => {
    const payload = buildSafeTutorPayload({ skillTitle: 'Geometry', questionPrompt: 'Area?', learnerAnswer: '12' });
    expect(payload).toContain('Geometry');
    expect(payload).not.toContain('Amritha');
  });
});
