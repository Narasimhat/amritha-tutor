import { describe, it, expect } from 'vitest';
import {
  buildPairingUrl,
  buildProgressSyncUrl,
  decodePairingToken,
  decodeProgressToken,
  encodePairingToken,
  encodeProgressToken,
  extractPairingToken
} from '../src/storage/devicePairing.js';
import { createInitialProfile } from '../src/engine/adaptiveEngine.js';

describe('devicePairing', () => {
  it('round-trips API keys and routing via URL hash and setup code', () => {
    const sample = {
      consentAccepted: true,
      ollamaEnabled: true,
      keys: {
        gemini: 'test-gemini-placeholder',
        anthropic: 'test-anthropic-placeholder',
        openai: '',
        grok: 'test-grok-placeholder'
      },
      routing: {
        conceptGuide: 'gemini',
        socraticCoach: 'anthropic',
        curriculumBuilder: 'anthropic',
        mentorSummary: 'grok'
      }
    };

    const url = buildPairingUrl(sample, 'https://narasimhat.github.io/amritha-tutor/');
    expect(url).toMatch(/^https:\/\/narasimhat\.github\.io\/amritha-tutor\/#setup=/);

    const decoded = decodePairingToken(url);
    expect(decoded.ok).toBe(true);
    expect(decoded.keyCount).toBe(3);
    expect(decoded.aiPatch.consentAccepted).toBe(true);
    expect(decoded.aiPatch.keys.gemini).toBe('test-gemini-placeholder');
    expect(decoded.aiPatch.keys.anthropic).toBe('test-anthropic-placeholder');
    expect(decoded.aiPatch.keys.grok).toBe('test-grok-placeholder');
    expect(decoded.aiPatch.keys.openai).toBeUndefined();
    expect(decoded.aiPatch.routing.curriculumBuilder).toBe('anthropic');

    const code = `setup:${encodePairingToken(sample)}`;
    expect(decodePairingToken(code).ok).toBe(true);
    expect(extractPairingToken('invalid')).toBe('');
  });

  it('rejects empty or malformed pairing tokens', () => {
    expect(decodePairingToken('').ok).toBe(false);
    expect(decodePairingToken('setup:not_valid_base64!!!').ok).toBe(false);
  });

  it('round-trips progress sync QR URL and merges higher progress cleanly', () => {
    const src = createInitialProfile(['math.fractions', 'coding.conditionals'], 'Amritha');
    src.diagnosticCompleted = true;
    src.totalStars = 53;
    src.skills['coding.conditionals'] = {
      ...src.skills['coding.conditionals'],
      mastery: 100,
      tier: 3,
      streak: 11,
      attempts: 24,
      correct: 21
    };
    const url = buildProgressSyncUrl(src);
    expect(url).toMatch(/^https:\/\/narasimhat\.github\.io\/amritha-tutor\/#sync=/);

    const target = createInitialProfile(['math.fractions', 'coding.conditionals'], '');
    const res = decodeProgressToken(url, target);
    expect(res.ok).toBe(true);
    expect(res.profile.totalStars).toBe(53);
    expect(res.profile.skills['coding.conditionals'].mastery).toBe(100);
    expect(res.profile.skills['coding.conditionals'].tier).toBe(3);

    const codeRes = decodeProgressToken(`sync:${encodeProgressToken(src)}`, target);
    expect(codeRes.ok).toBe(true);
  });
});
