import { describe, it, expect } from 'vitest';
import {
  buildPairingUrl,
  decodePairingToken,
  encodePairingToken,
  extractPairingToken
} from '../src/storage/devicePairing.js';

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
});
